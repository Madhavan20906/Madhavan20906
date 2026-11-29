// Builds every README visual in light + dark from one generator per asset.
// Text is outlined to glyph paths (fonts don't load inside <img> SVGs); each
// glyph is defined once per file and reused with <use> to keep files small.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import opentype from 'opentype.js';
import { projects, header, footer } from './content.mjs';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const tokens = JSON.parse(fs.readFileSync(path.join(root, 'scripts/tokens.json'), 'utf8'));
const load = (k) => opentype.parse(new Uint8Array(fs.readFileSync(require.resolve(tokens.type[k].file))).buffer);
const FONTS = { display: load('display'), text: load('text'), mono: load('mono') };
const W = 840;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

class Doc {
  constructor(h) { this.h = h; this.glyphs = new Map(); this.body = []; }
  // Measure a run in px. Mono runs are uppercase-tracked by convention.
  measure(kind, str, size) {
    const f = FONTS[kind], s = size / f.unitsPerEm, track = kind === 'mono' ? tokens.type.mono.track * size : 0;
    const gs = f.stringToGlyphs(str);
    let x = 0;
    gs.forEach((g, i) => { x += g.advanceWidth * s + (i < gs.length - 1 ? track + (gs[i + 1] ? f.getKerningValue(g, gs[i + 1]) * s : 0) : 0); });
    return x;
  }
  // Append a text run; `max` asserts it fits its box (the build fails otherwise).
  text(kind, str, x, y, size, fill, { anchor = 'start', max, cls } = {}) {
    const f = FONTS[kind], upm = f.unitsPerEm, s = size / upm, track = kind === 'mono' ? tokens.type.mono.track * upm : 0;
    const w = this.measure(kind, str, size);
    if (max && w > max + 0.5) throw new Error(`"${str}" is ${w.toFixed(0)}px, box is ${max}px`);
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
    this.body.push(`<g${cls ? ` class="${cls}"` : ''} fill="${fill}" transform="translate(${+x0.toFixed(1)} ${y}) scale(${+s.toFixed(5)})">${uses}</g>`);
    return w;
  }
  // Greedy word wrap; returns number of lines used.
  para(kind, str, x, y, size, lh, fill, max, maxLines) {
    const lines = [];
    for (const word of str.split(' ')) {
      const cur = lines.at(-1);
      if (cur !== undefined && this.measure(kind, `${cur} ${word}`, size) <= max) lines[lines.length - 1] = `${cur} ${word}`;
      else lines.push(word);
    }
    if (lines.length > maxLines) throw new Error(`"${str}" wraps to ${lines.length} lines, max ${maxLines}`);
    lines.forEach((l, i) => this.text(kind, l, x, y + i * lh, size, fill, { max }));
    return lines.length;
  }
  add(s) { this.body.push(s); }
  render({ title, desc, style = '' }) {
    const defs = [...this.glyphs].map(([id, d]) => `<path id="${id}" d="${d}"/>`).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${this.h}" width="${W}" height="${this.h}" role="img" aria-labelledby="t d"><title id="t">${esc(title)}</title><desc id="d">${esc(desc)}</desc>${style ? `<style>${style}</style>` : ''}<defs>${defs}</defs>${this.body.join('')}</svg>\n`;
  }
}

// Paper panel: hairline border, faint dot grid, corner registration marks.
function panel(doc, c) {
  const h = doc.h;
  doc.add(`<defs><pattern id="g" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="12" cy="12" r="1" fill="${c.ink}" opacity=".09"/></pattern></defs>`);
  doc.add(`<rect x=".5" y=".5" width="${W - 1}" height="${h - 1}" rx="8" fill="${c.bg}" stroke="${c.rule}"/>`);
  doc.add(`<rect x="1" y="1" width="${W - 2}" height="${h - 2}" rx="8" fill="url(#g)"/>`);
  const m = 14, l = 9, marks = [[m, m, 1, 1], [W - m, m, -1, 1], [m, h - m, 1, -1], [W - m, h - m, -1, -1]]
    .map(([x, y, dx, dy]) => `M${x} ${y + dy * l}V${y}H${x + dx * l}`).join('');
  doc.add(`<path d="${marks}" fill="none" stroke="${c.muted}" stroke-width="1" opacity=".7"/>`);
}

// Tiny line-drawn architecture glyphs. Nodes are [x, y, kind]; kind 'a' = accent, 'v' = verified tick.
const node = (c, x, y, k) => k === 'v'
  ? `<circle cx="${x}" cy="${y}" r="9" fill="${c.verified}"/><path d="M${x - 4} ${y}l3 3 5-6" fill="none" stroke="${c.bg}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`
  : k === 'a' ? `<circle cx="${x}" cy="${y}" r="6" fill="${c.accent}"/>`
  : k === 's' ? `<rect x="${x - 6}" y="${y - 6}" width="12" height="12" fill="${c.bg}" stroke="${c.ink}" stroke-width="1.5"/>`
  : k === 'g' ? `<path d="M${x} ${y - 14}V${y + 14}" stroke="${c.accent}" stroke-width="3" stroke-linecap="round"/>`
  : k === 'x' ? `<circle cx="${x}" cy="${y}" r="6" fill="${c.bg}" stroke="${c.accent}" stroke-width="1.5"/><path d="M${x - 3} ${y - 3}l6 6m0-6l-6 6" stroke="${c.accent}" stroke-width="1.5"/>`
  : `<circle cx="${x}" cy="${y}" r="6" fill="${c.bg}" stroke="${c.ink}" stroke-width="1.5"/>`;
function glyph(doc, c, g, ox, oy) {
  doc.add(`<g transform="translate(${ox} ${oy})"><path d="${g.edges}" fill="none" stroke="${c.muted}" stroke-width="1.25"${g.dash ? ` stroke-dasharray="3 3"` : ''}/>${g.edges2 ? `<path d="${g.edges2}" fill="none" stroke="${c.muted}" stroke-width="1.25" stroke-dasharray="3 3"/>` : ''}${g.nodes.map(([x, y, k]) => node(c, x, y, k)).join('')}</g>`);
  (g.labels || []).forEach(([t, x, y, a]) => doc.text('mono', t, ox + x, oy + y, 12, c.muted, { anchor: a || 'middle' }));
}

function buildHeader(c) {
  const d = new Doc(240);
  panel(d, c);
  d.text('mono', header.kicker, 40, 54, 13, c.muted, { max: 480 });
  const nameW = d.text('display', header.name, 38, 124, 68, c.ink, { max: 480 });
  d.add(`<path class="u" pathLength="1" d="M40 146H${40 + Math.round(nameW)}" stroke="${c.accent}" stroke-width="2" stroke-linecap="round"/>`);
  const lead = header.line.slice(0, header.line.lastIndexOf(' ') + 1), last = header.line.slice(lead.length);
  const lw = d.text('text', lead, 40, 186, 28, c.ink, { max: 500 });
  d.text('text', last, 40 + lw, 186, 28, c.accent, { max: 500 - lw });
  d.text('mono', header.meta, 40, 214, 14, c.muted, { max: 760 });
  // data -> model -> verify -> human; connectors draw in, then the tick inks in.
  const xs = [592, 660, 728, 796], y = 92;
  d.add(`<path class="c" pathLength="1" d="M${xs[0] + 7} ${y}H${xs[1] - 7}M${xs[1] + 7} ${y}H${xs[2] - 10}M${xs[2] + 10} ${y}H${xs[3] - 7}" stroke="${c.muted}" stroke-width="1.25"/>`);
  [0, 1, 3].forEach((i) => d.add(node(c, xs[i], y, i === 3 ? 's' : '')));
  d.add(`<circle cx="${xs[2]}" cy="${y}" r="10" fill="${c.bg}" stroke="${c.accent}" stroke-width="1.5"/><path class="k" pathLength="1" d="M${xs[2] - 4.5} ${y}l3.2 3.4 6-7" fill="none" stroke="${c.accent}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`);
  header.nodes.forEach((t, i) => d.text('mono', t, xs[i], y + 32, 11, i === 2 ? c.accent : c.muted, { anchor: 'middle' }));
  d.text('mono', 'FIG. 00', 796, 54, 11, c.muted, { anchor: 'end' });
  const style = '.u,.c,.k{stroke-dasharray:1;stroke-dashoffset:0}.u{animation:d .8s cubic-bezier(.6,0,.2,1) .15s both}.c{animation:d .5s ease-out .75s both}.k{animation:d .35s ease-out 1.25s both}@keyframes d{from{stroke-dashoffset:1}}@media (prefers-reduced-motion:reduce){.u,.c,.k{animation:none}}';
  return d.render({ title: `${header.name} — ${header.line}`, desc: `${header.meta}. Diagram: ${header.nodes.join(' to ')}, with a check mark on verify.`, style });
}

function buildCard(p, i, c) {
  const d = new Doc(252);
  panel(d, c);
  const fig = `FIG. ${String(i + 1).padStart(2, '0')}`;
  const fw = d.text('mono', fig, 40, 56, 15, c.accent);
  d.text('mono', ` · ${p.kicker}`, 40 + fw, 56, 15, c.muted, { max: 520 - fw });
  d.text('display', p.name, 38, 106, 44, c.ink, { max: 520 });
  d.para('text', p.line, 40, 144, 22, 29, c.ink, 540, 2);
  glyph(d, c, p.glyph, 600, 46);
  d.add(`<path d="M40 196H800" stroke="${c.rule}"/>`);
  // Proof points spread across the bottom band, each with a small verified tick.
  let x = 40;
  const gap = (760 - p.proof.reduce((a, t) => a + 20 + d.measure('mono', t, 15), 0)) / Math.max(1, p.proof.length - 1);
  if (gap < 18) throw new Error(`${p.name}: proof points too long for one row`);
  p.proof.forEach((t) => {
    d.add(`<path d="M${x} 224l4 4 7-8" fill="none" stroke="${c.verified}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`);
    x += 20 + d.text('mono', t, x + 20, 229, 15, c.ink) + gap;
  });
  return d.render({ title: `${fig} — ${p.name}`, desc: `${p.line} Proof: ${p.proof.join('; ')}.` });
}

function buildFooter(c) {
  const d = new Doc(64);
  d.add(`<path d="M0 20H${W}" stroke="${c.rule}"/>`);
  d.add(`<path d="M4 46l4 4 7-8" fill="none" stroke="${c.accent}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`);
  d.text('mono', footer.left, 24, 52, 13, c.muted);
  d.text('mono', footer.right, W - 4, 52, 13, c.muted, { anchor: 'end' });
  return d.render({ title: footer.left, desc: footer.right });
}

const out = path.join(root, 'assets/build');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'cards'), { recursive: true });
let total = 0;
const write = (rel, svg) => { fs.writeFileSync(path.join(out, rel), svg); total += svg.length; };
for (const theme of ['light', 'dark']) {
  const c = tokens[theme];
  write(`header-${theme}.svg`, buildHeader(c));
  write(`footer-${theme}.svg`, buildFooter(c));
  projects.forEach((p, i) => write(`cards/${p.slug}-${theme}.svg`, buildCard(p, i, c)));
}
console.log(`built ${2 * (2 + projects.length)} SVGs, ${(total / 1024).toFixed(1)} KB total`);
