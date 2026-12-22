// Shared SVG toolkit. Text is outlined, because fonts never load inside <img> SVGs.
// Every element's base style is a readable frame, so a static render (GitHub's
// mobile app, reduced motion) still makes sense.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import opentype from 'opentype.js';

const require = createRequire(import.meta.url);
export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const tokens = JSON.parse(fs.readFileSync(path.join(root, 'scripts/tokens.json'), 'utf8'));
export const { off: OFF, pale: PALE, letters: LETTERS } = tokens;
// The lit colour of whatever is being drawn. Set it with paint() before each drawing.
export let ON = tokens.projects.blackout;
export const paint = (c) => { ON = tokens.projects[c] || c; };
const load = (k) => opentype.parse(new Uint8Array(fs.readFileSync(require.resolve(tokens.type[k]))).buffer);
export const FONTS = { poster: load('poster'), say: load('say') };
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const n = (v) => +(+v).toFixed(2);

export const drawable = (s, kind = 'say') => [...s].filter((ch) => ch === ' ' || FONTS[kind].charToGlyphIndex(ch) > 0).join('').replace(/\s+/g, ' ').trim();

export class Doc {
  constructor(w, h, T) { Object.assign(this, { w, h, T, body: [], css: [], defs: [], glyphs: new Map(), k: 0 }); }
  add(s) { this.body.push(s); }
  measure(kind, str, size) { return FONTS[kind].getAdvanceWidth(str, size); }
  // Outlined text run. `max` makes the build fail when copy stops fitting.
  text(kind, str, x, y, size, { fill = OFF, anchor = 'start', max, cls } = {}) {
    const f = FONTS[kind], upm = f.unitsPerEm, w = this.measure(kind, str, size);
    if (max && w > max) throw new Error(`"${str}" is ${w.toFixed(0)}px, box is ${max}px`);
    if (drawable(str, kind) !== str) throw new Error(`"${str}" has characters the ${kind} font can't draw`);
    const x0 = anchor === 'end' ? x - w : anchor === 'middle' ? x - w / 2 : x;
    const gs = f.stringToGlyphs(str);
    let u = 0, uses = '';
    gs.forEach((g, i) => {
      const id = kind[0] + g.index;
      if (g.path.commands.length) {
        if (!this.glyphs.has(id)) this.glyphs.set(id, g.getPath(0, 0, upm).toPathData(0));
        uses += `<use href="#${id}" x="${Math.round(u)}"/>`;
      }
      u += g.advanceWidth + (gs[i + 1] ? f.getKerningValue(g, gs[i + 1]) : 0);
    });
    this.add(`<g${cls ? ` class="${cls}"` : ''} fill="${fill}"><g transform="translate(${n(x0)} ${n(y)}) scale(${+(size / upm).toFixed(5)})">${uses}</g></g>`);
    return w;
  }
  // Timeline track in seconds: [[t, 'css', ease seconds], ...]. Each value holds
  // until the next cue, then moves to it over that cue's own ease time.
  track(cues, { ease = 'ease-out', T = this.T } = {}) {
    const cls = `k${this.k++}`, p = (t) => n((t / T) * 100), out = [`0%{${cues[0][1]}}`];
    cues.slice(1).forEach(([t, v, d = 0.05], i) => { out.push(`${p(t)}%{${cues[i][1]};animation-timing-function:${ease}}`, `${p(Math.min(T, t + d))}%{${v}}`); });
    out.push(`100%{${cues.at(-1)[1]}}`);
    this.css.push(`.${cls}{animation:${cls} ${T}s linear infinite}@keyframes ${cls}{${out.join('')}}`);
    return cls;
  }
  // Blackouts: [[from, to], ...] in seconds. Returns fill tracks for ink and ground.
  lights(outs) {
    const seq = (a, b, prop) => this.track([[0, `${prop}:${a}`], ...outs.flatMap(([x, y]) => [[x, `${prop}:${b}`, 0.04], [y, `${prop}:${a}`, 0.12]])]);
    return { ground: seq(ON, OFF, 'fill'), ink: seq(OFF, ON, 'fill'), line: seq(OFF, ON, 'stroke') };
  }
  // Captions: [[from, to, 'text'], ...]. The one marked `base` shows when nothing animates.
  captions(list, x, y, size, ink, base = list.length - 1) {
    list.forEach(([a, b, str], i) => {
      const cues = a === 0 ? [[0, 'opacity:1'], [b, 'opacity:0', 0.05]] : [[0, 'opacity:0'], [a, 'opacity:1', 0.05], ...(b < this.T ? [[b, 'opacity:0', 0.05]] : [])];
      this.add(`<g class="${this.track(cues)}" opacity="${i === base ? 1 : 0}">`);
      this.text('say', str, x, y, size, { cls: ink, max: this.w - x - 40 });
      this.add('</g>');
    });
  }
  render({ title, desc }) {
    const defs = [...this.glyphs].map(([id, d]) => `<path id="${id}" d="${d}"/>`).join('') + this.defs.join('');
    const css = this.css.length ? `<style>${this.css.join('')}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>` : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${this.w} ${this.h}" width="${this.w}" height="${this.h}" role="img" aria-labelledby="t d"><title id="t">${esc(title)}</title><desc id="d">${esc(desc)}</desc>${css}<defs>${defs}</defs>${this.body.join('')}</svg>\n`;
  }
}
