// Command referee plays visitors' moves on a real nine-node RaftKV cluster.
//
// Each node is its own OS process, and its disk is a folder in this repo
// (game/disks/n1 ... n9). A move is a real SIGKILL or a real restart. After every
// move the referee reads back every write the cluster has ever acknowledged.
//
// Moves arrive as GitHub issues, so titles, bodies and logins are untrusted:
// they are only ever matched against strict patterns.
package main

import (
	"context"
	"encoding/json"
	"flag"
	"fmt"
	"log"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"syscall"
	"time"

	"github.com/Madhavan20906/Madhavan20906/game/engine"
	"github.com/Madhavan20906/RaftKV/client"
)

const (
	N        = 9
	quorum   = N/2 + 1
	letters  = "MADHAVANP"
	basePort = 7100
	healAt   = time.Hour
	perRun   = 30
)

type State struct {
	Up        [N]bool   `json:"up"`
	Leader    int       `json:"leader"` // 1..9, 0 when dark
	Term      uint64    `json:"term"`
	Dark      bool      `json:"dark"`
	DarkSince time.Time `json:"darkSince"`
	Moves     int       `json:"moves"`
	Kept      []int     `json:"kept"` // every acknowledged write, by move number
	Lost      int       `json:"lost"`
	Kills     int       `json:"kills"`
	Blackouts int       `json:"blackouts"`
	Fastest   int       `json:"fastestMs"`
	Last      *Event    `json:"last"`
	Log       []Event   `json:"log"`
	Scores    []Score   `json:"scores"`
	NoSync    int       `json:"brokeWithoutFsync"`
	BrokenBy  []string  `json:"brokenBy"`
}

type Event struct {
	N            int     `json:"n"`
	Who          string  `json:"who"`
	Did          string  `json:"did"` // kill, revive
	Node         int     `json:"node"`
	Before       [N]bool `json:"before"`
	LeaderBefore int     `json:"leaderBefore"`
	LeaderAfter  int     `json:"leaderAfter"`
	DarkBefore   bool    `json:"darkBefore"`
	DarkAfter    bool    `json:"darkAfter"`
	Ms           int     `json:"ms"`
	Term         uint64  `json:"term"`
}

type Score struct {
	Who    string `json:"who"`
	DarkMs int    `json:"darkMs"`
	Kills  int    `json:"kills"`
	Acked  int    `json:"acked"`
}

type Issue struct {
	Number int    `json:"number"`
	Title  string `json:"title"`
	Body   string `json:"body"`
	Author struct {
		Login string `json:"login"`
	} `json:"author"`
}

type Reply struct {
	Number  int    `json:"number"`
	Comment string `json:"comment"`
}

var (
	moveRe  = regexp.MustCompile(`^(hit|help up|kill|revive) [A-Z] \(node ([1-9])\)$`)
	scoreRe = regexp.MustCompile(`(?m)^run: ([sx]\d{1,9}:[0-9kc.]{0,900})\s*$`)
	loginRe = regexp.MustCompile(`^[A-Za-z0-9-]{1,39}$`)
)

type referee struct {
	st     *State
	server string
	disks  string
	procs  [N + 1]*exec.Cmd
	pool   *client.Pool
	boost  int // last known leader gets a shorter timeout at boot, so it usually leads again
}

func addr(i int) string { return fmt.Sprintf("127.0.0.1:%d", basePort+i) }

// name is what a visitor would call a letter: "H", or "the second A".
func name(i int) string {
	if n, ok := map[int]string{2: "first", 5: "second", 7: "third"}[i]; ok {
		return "the " + n + " A"
	}
	return string(letters[i-1])
}

func (r *referee) start(i int) {
	var members []string
	for k := 1; k <= N; k++ {
		members = append(members, fmt.Sprintf("%d=%s", k, addr(k)))
	}
	ticks := 30
	if i == r.boost {
		ticks = 15
	}
	dir := filepath.Join(r.disks, "n"+strconv.Itoa(i))
	must(os.MkdirAll(dir, 0o755))
	c := exec.Command(r.server, "--id", strconv.Itoa(i), "--cluster", strings.Join(members, ","), "--data", dir,
		"--election-ticks", strconv.Itoa(ticks), "--snapshot-every", "200")
	c.Stderr = os.Stderr
	must(c.Start())
	r.procs[i] = c
}

func (r *referee) up() (n int) {
	for _, u := range r.st.Up {
		if u {
			n++
		}
	}
	return
}

// leader polls the living nodes until one of them, other than skip, leads.
func (r *referee) leader(skip int, limit time.Duration) (int, uint64) {
	cl := client.New(r.pool, []string{addr(1)})
	cl.AttemptTimeout = 200 * time.Millisecond
	for end := time.Now().Add(limit); time.Now().Before(end); time.Sleep(3 * time.Millisecond) {
		best, term := 0, uint64(0)
		for i := 1; i <= N; i++ {
			if i == skip || !r.st.Up[i-1] {
				continue
			}
			if s, err := cl.Status(context.Background(), addr(i)); err == nil && s.Role == "leader" && s.Term > term {
				best, term = i, s.Term
			}
		}
		if best > 0 {
			return best, term
		}
	}
	return 0, 0
}

func (r *referee) client(limit time.Duration) *client.Client {
	var as []string
	for i := 1; i <= N; i++ {
		if r.st.Up[i-1] {
			as = append(as, addr(i))
		}
	}
	c := client.New(r.pool, as)
	c.Deadline, c.AttemptTimeout = limit, 400*time.Millisecond
	return c
}

// caughtUp waits until node i has applied everything the leader had committed.
func (r *referee) caughtUp(i int) {
	c := r.client(10 * time.Second)
	lead, err := c.Status(context.Background(), addr(r.st.Leader))
	must(err)
	for end := time.Now().Add(10 * time.Second); time.Now().Before(end); time.Sleep(3 * time.Millisecond) {
		if s, err := c.Status(context.Background(), addr(i)); err == nil && s.Applied >= lead.Commit {
			return
		}
	}
	log.Fatalf("node %d never caught up", i)
}

func key(n int) string { return "move/" + strconv.Itoa(n) }

// audit reads back every acknowledged write through the leader.
func (r *referee) audit() {
	c, lost := r.client(20*time.Second), 0
	for _, n := range r.st.Kept {
		_, ok, err := c.Get(context.Background(), key(n))
		must(err)
		if !ok {
			lost++
			log.Printf("LOST %s", key(n))
		}
	}
	r.st.Lost = lost
}

func (r *referee) play(who, did string, i int) string {
	s := r.st
	switch {
	case did == "kill" && s.Dark:
		return "The lights are already out. Try helping a letter up instead."
	case did == "kill" && !s.Up[i-1]:
		return fmt.Sprintf("Somebody already got %s. Pick another one.", name(i))
	case did == "revive" && s.Up[i-1]:
		return fmt.Sprintf("Somebody already helped %s up. Pick another one.", name(i))
	}
	s.Moves++
	ev := Event{N: s.Moves, Who: who, Did: did, Node: i, Before: s.Up, LeaderBefore: s.Leader, DarkBefore: s.Dark}
	text := fmt.Sprintf("%s %s %s", who, did, name(i))
	t0 := time.Now()
	if did == "kill" {
		s.Kills++
		must(r.procs[i].Process.Signal(syscall.SIGKILL))
		r.procs[i].Wait()
		r.procs[i], s.Up[i-1] = nil, false
	} else {
		s.Up[i-1] = true
		r.start(i)
	}
	if r.up() < quorum {
		// The remaining nodes must refuse this write, however long we ask.
		if err := r.client(2*time.Second).Put(context.Background(), key(s.Moves), text); err == nil {
			log.Fatal("a minority accepted a write: this must never happen")
		}
		if !s.Dark {
			s.Blackouts++
			s.DarkSince = time.Now().UTC()
		}
		s.Dark, s.Leader = true, 0
	} else {
		ch := make(chan [2]uint64, 1)
		skip := 0
		if did == "kill" {
			skip = i
		}
		go func() { l, t := r.leader(skip, 15*time.Second); ch <- [2]uint64{uint64(l), t} }()
		must(r.client(20*time.Second).Put(context.Background(), key(s.Moves), text))
		ev.Ms = int(time.Since(t0).Milliseconds())
		<-ch
		l, t := r.leader(skip, 15*time.Second)
		s.Leader, s.Term, s.Dark = l, t, false
		s.Kept = append(s.Kept, s.Moves)
		if did == "kill" && ev.LeaderBefore == i && (s.Fastest == 0 || ev.Ms < s.Fastest) {
			s.Fastest = ev.Ms
		}
		if did == "revive" {
			r.caughtUp(i)
		}
		r.audit()
	}
	ev.LeaderAfter, ev.DarkAfter, ev.Term = s.Leader, s.Dark, s.Term
	s.Last = &ev
	s.Log = append([]Event{ev}, s.Log...)
	if len(s.Log) > 8 {
		s.Log = s.Log[:8]
	}
	return r.story(ev)
}

func (r *referee) story(ev Event) string {
	var b strings.Builder
	left := r.up()
	switch {
	case ev.Did == "kill" && ev.DarkAfter:
		fmt.Fprintf(&b, "You knocked out **%s**, and that was the fifth. Only %d of 9 are standing, which is not a majority, so my database refused the next write.\n\n**The profile is now dark** until somebody helps a letter up.", name(ev.Node), left)
	case ev.Did == "kill" && ev.LeaderBefore == ev.Node:
		fmt.Fprintf(&b, "You took down the king. Your rock was a real `kill -9` on **%s**. The others elected **%s** (term %d) and saved your move **%d ms** later.", name(ev.Node), name(ev.LeaderAfter), ev.Term, ev.Ms)
	case ev.Did == "kill":
		fmt.Fprintf(&b, "You knocked out **%s** with a real `kill -9`. It was not the king, so the others saved your move %d ms later as if nothing had happened. %d of 9 are standing; the lights go out below 5.", name(ev.Node), ev.Ms, left)
	case ev.DarkBefore && !ev.DarkAfter:
		fmt.Fprintf(&b, "**The lights are back on.** %s made it five, and %s was elected. It took %d ms.", name(ev.Node), name(ev.LeaderAfter), ev.Ms)
	case ev.DarkAfter:
		fmt.Fprintf(&b, "You helped up **%s**. %d of 9 are standing, and it takes 5. %d more to go.", name(ev.Node), left, quorum-left)
	default:
		fmt.Fprintf(&b, "You helped up **%s**. It read its own disk and caught up on what it missed. %d of 9 are standing.", name(ev.Node), left)
	}
	if !ev.DarkAfter {
		fmt.Fprintf(&b, "\n\nThen I read back all %d moves anyone has ever made here. **%d lost.** Each letter is a process of [RaftKV](https://github.com/Madhavan20906/RaftKV), a database I wrote.", len(r.st.Kept), r.st.Lost)
	}
	b.WriteString("\n\n[Back to the board](https://github.com/Madhavan20906)")
	return b.String()
}

func (r *referee) score(who, body string) string {
	m := scoreRe.FindStringSubmatch(strings.ReplaceAll(body, "\r", ""))
	if m == nil {
		return "I could not find a run code in this issue, so there is nothing to replay."
	}
	res, err := engine.Replay(m[1])
	if err != nil {
		return "I replayed the run and it does not check out: " + err.Error() + "."
	}
	s := r.st
	broke := res.Lost > 0 || res.Broken != ""
	if res.NoSync {
		if broke {
			s.NoSync++
			return fmt.Sprintf("Replayed and confirmed: with fsync off, you broke it. That makes %d. Now try it with fsync on.", s.NoSync)
		}
		return "Replayed. fsync was off and it still survived you."
	}
	if broke {
		s.BrokenBy = append(s.BrokenBy, who)
		return "**You broke it, with fsync on.** The replay agrees. That is a real bug in RaftKV, and Madhavan will want to talk to you."
	}
	kept := s.Scores[:0:0]
	for _, x := range s.Scores {
		if x.Who == who {
			if x.DarkMs >= res.DarkMs {
				return fmt.Sprintf("Replayed and confirmed: %.1f seconds of darkness. Your best is still %.1f.", float64(res.DarkMs)/1000, float64(x.DarkMs)/1000)
			}
			continue
		}
		kept = append(kept, x)
	}
	kept = append(kept, Score{who, res.DarkMs, res.Kills, res.Acked})
	sort.SliceStable(kept, func(i, j int) bool { return kept[i].DarkMs > kept[j].DarkMs })
	place := 0
	for i, x := range kept {
		if x.Who == who {
			place = i + 1
		}
	}
	if len(kept) > 10 {
		kept = kept[:10]
	}
	s.Scores = kept
	return fmt.Sprintf("Replayed move by move and confirmed: **%.1f seconds of darkness**, nodes killed: %d, writes acknowledged: %d, writes lost: 0. You are number %d.", float64(res.DarkMs)/1000, res.Kills, res.Acked, place)
}

func must(err error) {
	if err != nil {
		log.Fatal(err)
	}
}

func main() {
	statePath := flag.String("state", "state.json", "")
	disks := flag.String("disks", "disks", "")
	server := flag.String("server", "raftkv-server", "")
	moves := flag.String("moves", "", "JSON from gh issue list")
	out := flag.String("replies", "replies.json", "")
	flag.Parse()

	st := &State{}
	if b, err := os.ReadFile(*statePath); err == nil {
		must(json.Unmarshal(b, st))
	} else {
		for i := range st.Up {
			st.Up[i] = true
		}
		st.Leader = 4
	}
	if st.Kept == nil {
		st.Kept = []int{}
	}
	var issues []Issue
	if *moves != "" {
		b, err := os.ReadFile(*moves)
		must(err)
		must(json.Unmarshal(b, &issues))
	}
	sort.Slice(issues, func(i, j int) bool { return issues[i].Number < issues[j].Number })
	fresh := st.Term == 0
	heal := st.Dark && time.Since(st.DarkSince) > healAt
	r := &referee{st: st, server: *server, disks: *disks, pool: client.NewPool(), boost: st.Leader}
	type job struct {
		is  Issue
		did string
		i   int
	}
	var jobs []job
	needCluster := fresh || heal
	for _, is := range issues {
		t := strings.TrimSpace(is.Title)
		if m := moveRe.FindStringSubmatch(t); m != nil {
			i, _ := strconv.Atoi(m[2])
			did := "kill"
			if m[1] == "help up" || m[1] == "revive" {
				did = "revive"
			}
			jobs = append(jobs, job{is, did, i})
			needCluster = true
		} else if t == "blackout score" {
			jobs = append(jobs, job{is: is})
		}
		if len(jobs) == perRun {
			break
		}
	}
	replies := []Reply{}
	if needCluster {
		for i := 1; i <= N; i++ {
			if st.Up[i-1] {
				r.start(i)
			}
		}
		if r.up() >= quorum {
			if st.Leader, st.Term = r.leader(0, 20*time.Second); st.Leader == 0 {
				log.Fatal("no leader after boot")
			}
		}
	}
	if heal {
		for i := 1; i <= N; i++ {
			if !st.Up[i-1] {
				r.play("nobody", "revive", i)
			}
		}
	}
	for _, j := range jobs {
		var c string
		switch {
		case !loginRe.MatchString(j.is.Author.Login):
			c = "I could not read who this came from, so I skipped it."
		case j.did == "":
			c = r.score(j.is.Author.Login, j.is.Body)
		default:
			c = r.play(j.is.Author.Login, j.did, j.i)
		}
		log.Printf("#%d %s: %s", j.is.Number, j.is.Author.Login, strings.SplitN(c, "\n", 2)[0])
		replies = append(replies, Reply{j.is.Number, c})
	}
	for _, p := range r.procs {
		if p != nil {
			p.Process.Signal(syscall.SIGTERM)
			p.Wait()
		}
	}
	b, _ := json.MarshalIndent(st, "", " ")
	must(os.WriteFile(*statePath, append(b, '\n'), 0o644))
	b, _ = json.MarshalIndent(replies, "", " ")
	must(os.WriteFile(*out, b, 0o644))
}
