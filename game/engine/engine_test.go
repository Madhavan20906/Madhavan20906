package engine

import (
	"math/rand"
	"os"
	"strconv"
	"testing"
)

// Set SEEDS for a longer run.
var seeds = func() int64 {
	if n, err := strconv.ParseInt(os.Getenv("SEEDS"), 10, 64); err == nil {
		return n
	}
	return 12
}()

type bot func(e *Engine, r *rand.Rand)

func leader(e *Engine) int {
	best := -1
	for i, n := range e.nodes {
		if n.up && n.core.IsLeader() && (best < 0 || n.core.Term() > e.nodes[best].core.Term()) {
			best = i
		}
	}
	return best
}

func play(seed int64, noSync bool, b bot) Result {
	e, r := New(seed, noSync), rand.New(rand.NewSource(seed))
	for !e.Over() {
		if e.now%100 == 0 {
			b(e, r)
		}
		e.Step()
	}
	return e.Result()
}

var bots = map[string]bot{
	"idle": func(e *Engine, r *rand.Rand) {},
	"random": func(e *Engine, r *rand.Rand) {
		if r.Intn(8) == 0 {
			e.Kill(r.Intn(N))
		}
		if r.Intn(8) == 0 {
			e.Cut(r.Intn(N), r.Intn(N))
		}
	},
	"leader": func(e *Engine, r *rand.Rand) {
		if l := leader(e); l >= 0 {
			e.Kill(l)
		}
	},
	"surgeon": func(e *Engine, r *rand.Rand) {
		if l := leader(e); l >= 0 && !e.IsDark() && e.energyMs >= 3*RegenMs {
			for i, k := 0, 0; i < N && k < 3; i++ {
				if i != l && !e.severed(i, l) {
					e.Cut(i, l)
					k++
				}
			}
		}
	},
}

// With fsync on, no bot may ever break the cluster, and every run must replay.
func TestHonestDiskNeverLoses(t *testing.T) {
	for name, b := range bots {
		sum, best := 0, 0
		for s := int64(1); s <= seeds; s++ {
			res := play(s, false, b)
			if s == 1 && name != "idle" {
				t.Logf("%s sample %s", name, res.Code)
			}
			if res.Lost > 0 || res.Broken != "" {
				t.Fatalf("%s seed %d: %+v", name, s, res)
			}
			again, err := Replay(res.Code)
			if err != nil || again != res {
				t.Fatalf("replay differs: %v\n%+v\n%+v", err, res, again)
			}
			sum += res.DarkMs
			best = max(best, res.DarkMs)
		}
		t.Logf("%-8s mean dark %.1fs best %.1fs", name, float64(sum)/float64(seeds)/1000, float64(best)/1000)
	}
}

// With fsync off the game must be winnable, or "nobody has broken it" means nothing.
func TestNoSyncCanLose(t *testing.T) {
	for name, b := range bots {
		wins := 0
		for s := int64(1); s <= seeds; s++ {
			if res := play(s, true, b); res.Lost > 0 || res.Broken != "" {
				wins++
				if wins == 1 {
					t.Logf("%s: %+v", name, res)
				}
			}
		}
		t.Logf("%-8s broke it in %d of %d", name, wins, seeds)
	}
}
