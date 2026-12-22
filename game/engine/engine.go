// Package engine is Blackout: a 60 second game played against the real Raft
// core from github.com/Madhavan20906/RaftKV. The browser runs it as WebAssembly;
// the referee runs the same code natively to replay and check submitted scores.
// Given a seed and a list of moves, a run always plays out the same way.
package engine

import (
	"fmt"
	"math/rand"
	"regexp"
	"strconv"
	"strings"

	"github.com/Madhavan20906/RaftKV/kv"
	"github.com/Madhavan20906/RaftKV/raft"
)

// Times are game milliseconds. Everything is slower than production so that a
// person can see it; the algorithm is untouched.
const (
	N         = 5
	StepMs    = 10
	RunMs     = 60_000
	tickMs    = 40
	hopMs     = 90 // message travel time, plus up to hopJitter
	hopJitter = 60
	DownMs    = 2600 // a killed node restarts after this
	CutMs     = 3000 // a cut cable is repaired after this
	DarkAfter = 500  // no acknowledged write for this long = lights out
	writeMs   = 120
	KillCost  = 3
	CutCost   = 1
	MaxEnergy = 6
	RegenMs   = 1000 // one unit of energy
	MaxDown   = 2
)

type disk struct {
	hs   raft.HardState
	ents []raft.Entry
}

func (d disk) clone() disk { return disk{d.hs, append([]raft.Entry(nil), d.ents...)} }

type node struct {
	up       bool
	backAt   int
	nextTick int
	period   int
	cur, dur disk
	core     *raft.Core
	store    *kv.Store
	applied  uint64
	waiting  map[uint64]wait // log index -> write
}

type wait struct {
	term uint64
	id   int
}

type packet struct {
	from, to, sent, due int
	msg                 raft.Message
}

type write struct {
	id, tried int
	acked     bool
}

type Engine struct {
	seed      int64
	noSync    bool
	rng       *rand.Rand
	now       int // since boot
	start     int // boot time at which the clock starts; -1 while warming up
	nodes     [N]*node
	cut       [N][N]int // repaired at
	net       []packet
	writes    []*write
	lastWrite int
	lastAck   int
	energyMs  int
	moves     []string
	dark      int
	kills     int
	leaders   map[uint64]raft.NodeID
	appliedAt map[uint64]string
	broken    string
	over      bool
	lost      int
	acked     int
	log       string
}

func New(seed int64, noSync bool) *Engine {
	e := &Engine{seed: seed, noSync: noSync, rng: rand.New(rand.NewSource(seed)), start: -1,
		energyMs: MaxEnergy * RegenMs, leaders: map[uint64]raft.NodeID{}, appliedAt: map[uint64]string{}}
	for i := range e.nodes {
		e.nodes[i] = &node{period: tickMs - StepMs + StepMs*e.rng.Intn(3)}
		e.boot(i)
	}
	for e.start < 0 && e.broken == "" { // play begins once the cluster has served a few writes
		e.step()
		if e.acked >= 3 {
			e.start = e.now
			e.lastAck = e.now
		}
	}
	return e
}

func (e *Engine) boot(i int) {
	n := e.nodes[i]
	n.cur = n.dur.clone()
	peers := make([]raft.NodeID, N)
	for p := range peers {
		peers[p] = raft.NodeID(p + 1)
	}
	d := n.dur.clone()
	n.core = raft.NewCore(raft.Config{ID: raft.NodeID(i + 1), Peers: peers, ElectionTick: 16, HeartbeatTick: 4,
		MaxInflight: 8, MaxEntriesPerMsg: 16, PreVote: true, CheckQuorum: true,
		Rand: rand.New(rand.NewSource(e.rng.Int63()))}, d.hs, nil, d.ents)
	n.store, n.applied, n.waiting, n.up = kv.NewStore(), 0, map[uint64]wait{}, true
	n.nextTick = e.now + n.period
}

func (e *Engine) severed(a, b int) bool { return e.cut[a][b] > e.now }

func (e *Engine) Clock() int {
	if e.start < 0 {
		return 0
	}
	return min(e.now-e.start, RunMs)
}
func (e *Engine) Over() bool   { return e.over }
func (e *Engine) IsDark() bool { return e.start >= 0 && e.now-e.lastAck > DarkAfter }

// Step advances the game by one 10 ms step.
func (e *Engine) Step() {
	if e.over {
		return
	}
	e.step()
	if e.IsDark() {
		e.dark += StepMs
	}
	if e.now-e.start >= RunMs || e.broken != "" {
		e.finish()
	}
}

func (e *Engine) fail(f string, a ...any) {
	if e.broken == "" {
		e.broken = fmt.Sprintf(f, a...)
	}
}

func (e *Engine) step() {
	defer func() { // an assertion inside Raft counts as breaking it
		if p := recover(); p != nil {
			e.fail("raft panicked: %v", p)
		}
	}()
	e.now += StepMs
	e.energyMs = min(e.energyMs+StepMs, MaxEnergy*RegenMs)
	for i, n := range e.nodes {
		if !n.up && e.now >= n.backAt {
			e.boot(i)
			e.log = fmt.Sprintf("%d is back, reading its disk", i+1)
		}
		if n.up && e.now >= n.nextTick {
			n.nextTick += n.period
			n.core.Tick()
			e.drain(i)
		}
	}
	keep := e.net[:0:0]
	due := []packet{}
	for _, p := range e.net {
		if p.due <= e.now {
			due = append(due, p)
		} else if !e.severed(p.from, p.to) { // a cut cable drops what was on it
			keep = append(keep, p)
		}
	}
	e.net = keep
	for _, p := range due {
		if n := e.nodes[p.to]; n.up && !e.severed(p.from, p.to) {
			n.core.Step(p.msg)
			e.drain(p.to)
		}
	}
	e.client()
}

// client writes one new key at a time interval and retries until acknowledged.
func (e *Engine) client() {
	if e.now-e.lastWrite >= writeMs {
		e.lastWrite = e.now
		e.writes = append(e.writes, &write{id: len(e.writes) + 1, tried: -1 << 30})
	}
	for _, w := range e.writes {
		if w.acked || e.now-w.tried < 900 {
			continue
		}
		best := -1
		for i, n := range e.nodes {
			if n.up && n.core.IsLeader() && (best < 0 || n.core.Term() > e.nodes[best].core.Term()) {
				best = i
			}
		}
		if best < 0 {
			return
		}
		n := e.nodes[best]
		c := kv.Command{Op: kv.OpPut, ClientID: uint64(w.id), Seq: 1, Key: "w" + strconv.Itoa(w.id), Value: "kept"}
		idx, term, err := n.core.Propose(c.Encode())
		if err != nil {
			return
		}
		w.tried = e.now
		n.waiting[idx] = wait{term, w.id}
		e.drain(best)
	}
}

// drain handles a Ready in the order package raft requires: save, send, apply.
func (e *Engine) drain(i int) {
	n := e.nodes[i]
	for n.up && n.core.HasReady() {
		rd := n.core.Ready()
		if rd.HardState != nil {
			n.cur.hs = *rd.HardState
		}
		if len(rd.Entries) > 0 {
			k := int(rd.Entries[0].Index) - 1
			n.cur.ents = append(n.cur.ents[:k:k], rd.Entries...)
		}
		if rd.MustSync && !e.noSync {
			n.dur = n.cur.clone()
		}
		for _, m := range rd.Messages {
			to := int(m.To) - 1
			if !e.severed(i, to) {
				e.net = append(e.net, packet{i, to, e.now, e.now + hopMs + e.rng.Intn(hopJitter/StepMs+1)*StepMs, m})
			}
		}
		if s := rd.SoftState; s != nil && s.Role == raft.Leader {
			if p, ok := e.leaders[s.Term]; ok && p != raft.NodeID(i+1) {
				e.fail("two leaders in term %d", s.Term)
			} else if !ok {
				e.log = fmt.Sprintf("%d is elected, term %d", i+1, s.Term)
			}
			e.leaders[s.Term] = raft.NodeID(i + 1)
		}
		for _, en := range rd.Committed {
			if en.Index <= n.applied {
				continue
			}
			sig := fmt.Sprintf("%d/%s", en.Term, en.Data)
			if p, ok := e.appliedAt[en.Index]; ok && p != sig {
				e.fail("two nodes disagree about entry %d", en.Index)
			}
			e.appliedAt[en.Index] = sig
			n.applied = en.Index
			if len(en.Data) == 0 {
				continue
			}
			c, err := kv.DecodeCommand(en.Data)
			if err != nil {
				e.fail("corrupt entry %d", en.Index)
				return
			}
			n.store.Apply(c)
			if w, ok := n.waiting[en.Index]; ok && w.term == en.Term && !e.writes[w.id-1].acked {
				e.writes[w.id-1].acked = true
				e.acked++
				e.lastAck = e.now
			}
			delete(n.waiting, en.Index)
		}
	}
}

func (e *Engine) spend(units int) bool {
	if e.energyMs < units*RegenMs {
		return false
	}
	e.energyMs -= units * RegenMs
	return true
}

func (e *Engine) note(m string) {
	e.moves = append(e.moves, strconv.Itoa((e.now-e.start)/StepMs)+m)
}

// Kill is kill -9: memory is gone, only what reached the disk survives.
func (e *Engine) Kill(i int) string {
	if e.over || i < 0 || i >= N || !e.nodes[i].up {
		return ""
	}
	down := 0
	for _, n := range e.nodes {
		if !n.up {
			down++
		}
	}
	if down >= MaxDown {
		return "Two at a time. Killing a majority is not a trick."
	}
	if !e.spend(KillCost) {
		return "Not enough energy."
	}
	e.note("k" + strconv.Itoa(i))
	n := e.nodes[i]
	n.up, n.backAt, n.core, n.store, n.waiting = false, e.now+DownMs, nil, nil, nil
	e.kills++
	e.log = fmt.Sprintf("kill -9 %d", i+1)
	return ""
}

// Cut severs one cable for a while.
func (e *Engine) Cut(a, b int) string {
	if a > b {
		a, b = b, a
	}
	if e.over || a < 0 || b >= N || a == b || e.severed(a, b) {
		return ""
	}
	if !e.spend(CutCost) {
		return "Not enough energy."
	}
	e.note("c" + strconv.Itoa(a) + strconv.Itoa(b))
	e.cut[a][b], e.cut[b][a] = e.now+CutMs, e.now+CutMs
	e.log = fmt.Sprintf("cut %d to %d", a+1, b+1)
	return ""
}

// finish repairs everything, lets the cluster settle, then looks for every
// write it ever acknowledged on every node.
func (e *Engine) finish() {
	e.over = true
	e.cut = [N][N]int{}
	for i, n := range e.nodes {
		if !n.up {
			e.boot(i)
		}
	}
	owed := append([]*write(nil), e.writes...)
	// Wait for a write made after the repairs to be acknowledged. Until then the
	// nodes may simply not have elected anyone, which is slow, not lossy.
	ended, fresh := e.now, func() bool {
		for _, w := range e.writes[len(owed):] {
			if w.acked {
				return true
			}
		}
		return false
	}
	for e.broken == "" && !fresh() {
		if e.now-ended > 60_000 {
			e.fail("the cluster never recovered")
		}
		e.step()
	}
	met := func() bool {
		for _, n := range e.nodes {
			if n.applied != e.nodes[0].applied || n.applied < uint64(len(e.appliedAt)) {
				return false
			}
		}
		return true
	}
	for t := 0; e.broken == "" && !met(); t += StepMs {
		if t > 60_000 {
			e.fail("the replicas never agreed again")
		}
		e.lastWrite = e.now // no new writes, so the replicas can meet
		e.step()
	}
	for _, w := range owed {
		if !w.acked {
			continue
		}
		for _, n := range e.nodes {
			if e.broken != "" && !n.up {
				continue
			}
			if _, ok := n.store.Get("w" + strconv.Itoa(w.id)); !ok {
				e.lost++
				break
			}
		}
	}
}

// Result is what a finished run was worth.
type Result struct {
	DarkMs int    `json:"darkMs"`
	Kills  int    `json:"kills"`
	Acked  int    `json:"acked"`
	Lost   int    `json:"lost"`
	Broken string `json:"broken"`
	NoSync bool   `json:"noSync"`
	Code   string `json:"code"`
}

func (e *Engine) Result() Result {
	mode := "s"
	if e.noSync {
		mode = "x"
	}
	return Result{e.dark, e.kills, e.acked, e.lost, e.broken, e.noSync, fmt.Sprintf("%s%d:%s", mode, e.seed, strings.Join(e.moves, "."))}
}

var codeRe = regexp.MustCompile(`^([sx])(\d{1,9}):((?:\d{1,4}(?:k[0-4]|c[0-4][0-4])(?:\.|$)){0,120})$`)

// Replay plays a run code again from scratch and returns what really happened.
func Replay(code string) (Result, error) {
	m := codeRe.FindStringSubmatch(code)
	if m == nil {
		return Result{}, fmt.Errorf("not a run code")
	}
	seed, _ := strconv.ParseInt(m[2], 10, 64)
	e := New(seed, m[1] == "x")
	for _, mv := range strings.Split(m[3], ".") {
		if mv == "" {
			continue
		}
		p := strings.IndexAny(mv, "kc")
		at, _ := strconv.Atoi(mv[:p])
		for !e.over && (e.now-e.start)/StepMs < at {
			e.Step()
		}
		if mv[p] == 'k' {
			e.Kill(int(mv[p+1] - '0'))
		} else {
			e.Cut(int(mv[p+1]-'0'), int(mv[p+2]-'0'))
		}
	}
	for !e.over {
		e.Step()
	}
	r := e.Result()
	if r.Code != code { // a move that was not legal is not recorded
		return r, fmt.Errorf("the run contains moves that were not possible")
	}
	return r, nil
}

// View is one frame for the screen.
type View struct {
	T      int      `json:"t"`
	Dark   bool     `json:"dark"`
	DarkMs int      `json:"darkMs"`
	Energy float64  `json:"energy"`
	Acked  int      `json:"acked"`
	Log    string   `json:"log"`
	Over   bool     `json:"over"`
	Nodes  []NodeV  `json:"nodes"`
	Cuts   [][3]int `json:"cuts"`
	Net    [][4]int `json:"net"` // from, to, progress 0..1000, kind (0 beat, 1 data, 2 vote)
}
type NodeV struct {
	Up   bool   `json:"up"`
	Role int    `json:"role"`
	Term uint64 `json:"term"`
	Have int    `json:"have"`
	Back int    `json:"back"`
}

func (e *Engine) View() View {
	v := View{T: e.Clock(), Dark: e.IsDark(), DarkMs: e.dark, Energy: float64(e.energyMs) / RegenMs, Acked: e.acked, Log: e.log, Over: e.over, Cuts: [][3]int{}, Net: [][4]int{}}
	for _, n := range e.nodes {
		if n.up {
			v.Nodes = append(v.Nodes, NodeV{true, int(n.core.Status().Role), n.core.Term(), len(n.cur.ents), 0})
		} else {
			v.Nodes = append(v.Nodes, NodeV{Have: len(n.dur.ents), Back: n.backAt - e.now})
		}
	}
	for a := 0; a < N; a++ {
		for b := a + 1; b < N; b++ {
			if e.severed(a, b) {
				v.Cuts = append(v.Cuts, [3]int{a, b, e.cut[a][b] - e.now})
			}
		}
	}
	for _, p := range e.net {
		k := 0
		switch p.msg.Type {
		case raft.MsgApp, raft.MsgSnap:
			k = 1
		case raft.MsgVote, raft.MsgVoteResp, raft.MsgPreVote, raft.MsgPreVoteResp:
			k = 2
		}
		v.Net = append(v.Net, [4]int{p.from, p.to, (e.now - p.sent) * 1000 / (p.due - p.sent), k})
	}
	return v
}
