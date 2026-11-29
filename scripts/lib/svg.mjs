// Shared SVG toolkit: outlined text (fonts never load inside <img> SVGs), panels,
// and CSS-keyframe helpers. Every animated file gets a reduced-motion block, and
// every element's *base* style is its meaningful end state, so a static render
// (GitHub mobile app, reduced motion) still tells the story.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import opentype from 'opentype.js';

const require = createRequire(import.meta.url);
export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const tokens = JSON.parse(fs.readFileSync(path.join(root, 'scripts/tokens.json'), 'utf8'));
const load = (k) => opentype.parse(new Uint8Array(fs.readFileSync(require.resolve(tokens.type[k].file))).buffer);
const FONTS = { display: load('display'), text: load('text'), mono: load('mono') };
export const W = 840;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const n = (v) => +(+v).toFixed(1);

// Keep only characters the fonts can draw (API text may carry emoji etc.).
export const drawable = (s, kind = 'text') => [...s].filter((ch) => ch === ' ' || FONTS[kind].charToGlyphIndex(ch) > 0).join('').replace(/\s+/g, ' ').trim();

export class Doc {
  constructor(h, w = W) { this.h = h; this.w = w; this.glyphs = new Map(); this.body = []; this.css = []; }
  measure(kind, str, size) {
    const f = FONTS[kind], s = size / f.unitsPerEm, track = kind === 'mono' ? tokens.type.mono.track * size : 0;
    const gs = f.stringToGlyphs(str);
    return gs.reduce((x, g, i) => x + g.advanceWidth * s + (gs[i + 1] ? track + f.getKerningValue(g, gs[i + 1]) * s : 0), 0);
  }
  // Append a text run; `max` asserts it fits its box (the build fails otherwise).
  text(kind, str, x, y, size, fill, { anchor = 'start', max, cls, op } = {}) {
    const f = FONTS[kind], upm = f.unitsPerEm, s = size / upm, track = kind === 'mono' ? tokens.type.mono.track * upm : 0;
    const w = this.measure(kind, str, size);
    if (max && w > max + 0.5) throw new Error(`"${str}" is ${w.toFixed(0)}px, box is ${max}px`);
    if (drawable(str, kind) !== str.replace(/\s+/g, ' ').trim()) throw new Error(`"${str}" has characters the ${kind} font can't draw`);
    const x0 = anchor === 'end' ? x - w : anchor === 'middle' ? x - w / 2 : x;
    const gs = f.stringToGlyphs(str);
    let u = 0, uses = '';
    gs.forEach((g, i) => {
      const id = kind[0] + g.index;
      if (g.path.commands.length) {
        if (!this.glyphs.has(id)) this.glyphs.set(id, g.getPath(0, 0, upm).toPathData(0));
        uses += `<use href="#${id}" x="${Math.round(u)}"/>`;
      }
      u += g.advanceWidth + track + (gs[i + 1] ? f.getKerningValue(g, gs[i + 1]) : 0);
    });
    const o = op !== undefined ? ` opacity="${op}"` : '';
    const inner = `<g fill="${fill}" transform="translate(${n(x0)} ${n(y)}) scale(${+s.toFixed(5)})"${cls ? '' : o}>${uses}</g>`;
    this.body.push(cls ? `<g class="${cls}"${o}>${inner}</g>` : inner);
    return w;
  }
  // Greedy word wrap. With `clamp`, overflow is cut with an ellipsis instead of failing.
  wrap(kind, str, size, max, maxLines, clamp = false) {
    const lines = [];
    for (const word of str.split(' ')) {
      const cur = lines.at(-1);
      if (cur !== undefined && this.measure(kind, `${cur} ${word}`, size) <= max) lines[lines.length - 1] = `${cur} ${word}`;
      else lines.push(word);
    }
    if (lines.length <= maxLines) return lines;
    if (!clamp) throw new Error(`"${str}" wraps to ${lines.length} lines, max ${maxLines}`);
    const out = lines.slice(0, maxLines);
    let last = out[maxLines - 1];
    while (last && this.measure(kind, `${last}…`, size) > max) last = last.slice(0, -1);
    out[maxLines - 1] = `${last.replace(/[\s,.;:—-]+$/, '')}…`;
    return out;
  }
  para(kind, str, x, y, size, lh, fill, max, maxLines, clamp) {
    const lines = this.wrap(kind, str, size, max, maxLines, clamp);
    lines.forEach((l, i) => this.text(kind, l, x, y + i * lh, size, fill, { max }));
    return lines.length;
  }
  fit(kind, str, size, max) {
    if (this.measure(kind, str, size) <= max) return str;
    while (str && this.measure(kind, `${str}…`, size) > max) str = str.slice(0, -1);
    return `${str}…`;
  }
  add(s) { this.body.push(s); }
  // stops: [[pct, 'css decls'], ...]
  anim(cls, period, stops, { delay = 0, timing = 'linear', iter = 'infinite' } = {}) {
    this.css.push(`.${cls}{animation:${cls} ${period}s ${timing} ${delay}s ${iter} both}@keyframes ${cls}{${stops.map(([p, d]) => `${n(p)}%{${d}}`).join('')}}`);
  }
  render({ title, desc }) {
    const defs = [...this.glyphs].map(([id, d]) => `<path id="${id}" d="${d}"/>`).join('');
    const css = this.css.length ? `<style>${this.css.join('')}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>` : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${this.w} ${this.h}" width="${this.w}" height="${this.h}" role="img" aria-labelledby="t d"><title id="t">${esc(title)}</title><desc id="d">${esc(desc)}</desc>${css}<defs>${defs}</defs>${this.body.join('')}</svg>\n`;
  }
}

// --- keyframe stop builders (percentages of one loop) ---
// Visible only inside [on, off]; short fades either side.
export const shows = (...wins) => [[0, 'opacity:0'], ...wins.flatMap(([on, off]) => [[Math.max(0, on - 2), 'opacity:0'], [on, 'opacity:1'], [off, 'opacity:1'], [Math.min(100, off + 2), 'opacity:0']]), [100, 'opacity:0']];
// Path (pathLength=1, dasharray 1) draws over [on, on+dur], holds, fades at `off`.
export const draws = (on, dur, off = 94) => [[0, 'stroke-dashoffset:1;opacity:1'], [on, 'stroke-dashoffset:1;opacity:1'], [on + dur, 'stroke-dashoffset:0;opacity:1'], [off, 'stroke-dashoffset:0;opacity:1'], [Math.min(100, off + 4), 'stroke-dashoffset:0;opacity:0'], [100, 'stroke-dashoffset:1;opacity:0']];
// Packet moves through timed waypoints [[pct, x, y], ...]; hidden outside them.
export const moves = (pts) => {
  const t = (x, y, o) => `transform:translate(${n(x)}px,${n(y)}px);opacity:${o}`;
  const [f, l] = [pts[0], pts.at(-1)];
  return [[0, t(f[1], f[2], 0)], [Math.max(0, f[0] - 0.5), t(f[1], f[2], 0)], ...pts.map(([p, x, y]) => [p, t(x, y, 1)]), [Math.min(100, l[0] + 1.5), t(l[1], l[2], 0)], [100, t(l[1], l[2], 0)]];
};

// Paper panel: hairline border, faint 24px grid, corner registration marks.
export function panel(doc, c, { marks = true } = {}) {
  const { w, h } = doc;
  doc.add(`<defs><pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="${c.ink}" stroke-width=".5" opacity=".06"/></pattern></defs>`);
  doc.add(`<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="8" fill="${c.bg}" stroke="${c.rule}"/><rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="8" fill="url(#grid)"/>`);
  if (!marks) return;
  const m = 12, l = 8, d = [[m, m, 1, 1], [w - m, m, -1, 1], [m, h - m, 1, -1], [w - m, h - m, -1, -1]].map(([x, y, dx, dy]) => `M${x} ${y + dy * l}V${y}H${x + dx * l}`).join('');
  doc.add(`<path d="${d}" fill="none" stroke="${c.muted}" opacity=".6"/>`);
}

export const tick = (x, y, color, s = 1, extra = '') => `<path${extra} d="M${n(x - 4 * s)} ${n(y)}l${n(3 * s)} ${n(3.2 * s)} ${n(6 * s)}-${n(7 * s)}" fill="none" stroke="${color}" stroke-width="${n(1.8 * Math.sqrt(s))}" stroke-linecap="round" stroke-linejoin="round"/>`;
export const fmtDate = (iso) => iso.slice(0, 10);
