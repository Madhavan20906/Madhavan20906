//go:build js && wasm

// Command wasm exposes the game engine to the page as window.blackout.
package main

import (
	"encoding/json"
	"syscall/js"

	"github.com/Madhavan20906/Madhavan20906/game/engine"
)

func main() {
	var e *engine.Engine
	out := func(v any) any { b, _ := json.Marshal(v); return string(b) }
	fn := func(f func(a []js.Value) any) js.Func {
		return js.FuncOf(func(_ js.Value, a []js.Value) any { return f(a) })
	}
	js.Global().Set("blackout", map[string]any{
		"start":  fn(func(a []js.Value) any { e = engine.New(int64(a[0].Int()), a[1].Bool()); return out(e.View()) }),
		"kill":   fn(func(a []js.Value) any { return e.Kill(a[0].Int()) }),
		"cut":    fn(func(a []js.Value) any { return e.Cut(a[0].Int(), a[1].Int()) }),
		"result": fn(func([]js.Value) any { return out(e.Result()) }),
		"frame": fn(func(a []js.Value) any {
			for i := a[0].Int(); i > 0; i-- {
				e.Step()
			}
			return out(e.View())
		}),
	})
	select {}
}
