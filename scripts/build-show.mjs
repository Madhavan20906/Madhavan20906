// Draws the demo screen, the self-playing games and the attack panels. Colour = the system is up.
// Black = it was just broken. Every number is from the named project's repo.
import fs from 'node:fs';
import path from 'node:path';
import { Doc, ON, OFF, paint, root, n } from './lib/svg.mjs';
import { LEVEL, projectRun, slot, skillStack, climb, climbTile, climbBlock, CLIMB, demo } from './lib/arcade.mjs';

const W = 1200;
const files = {};
const stage = (d, L) => d.add(`<rect width="${d.w}" height="${d.h}" fill="${ON}" class="${L.ground}"/>`);

files['hero.svg'] = demo();

const M = 48, H = 440;
const name = (d, s, ink) => d.text('poster', s, M, 138, 130, { cls: ink });
const CAP = 396;

// ---------------------------------------------------------------- RaftKV: network split
{
  paint('raftkv');
  const T = 13, d = new Doc(W, H, T), a = 2.6, b = 8.6, cut = 474;
  d.add(`<rect width="${W}" height="${H}" fill="${ON}"/>`);
  const dark = d.track([[0, `transform:translateX(-${cut}px)`], [a, 'transform:none', 0.12], [b, `transform:translateX(-${cut}px)`, 0.5]]);
  const left = d.track([[0, `fill:${OFF}`], [a, `fill:${ON}`, 0.05], [b, `fill:${OFF}`, 0.1]]);
  d.add(`<rect width="${cut}" height="${H}" fill="${OFF}" transform="translate(-${cut} 0)" class="${dark}"/>`);
  d.text('poster', 'RAFTKV', M, 138, 130, { cls: left });
  const s = 128, gap = 92, xs = [0, 1, 2, 3, 4].map((i) => M + 32 + i * (s + gap));
  const y = 186;
  // Links between neighbours; the one across the cut disappears.
  xs.slice(0, 4).forEach((x, i) => {
    const cls = i === 1 ? d.track([[0, 'opacity:1'], [a, 'opacity:0', 0.05], [b + 0.4, 'opacity:1', 0.2]]) : i === 0 ? left : '';
    d.add(`<rect x="${x + s}" y="${y + s / 2 - 3}" width="${gap}" height="6" fill="${OFF}" class="${cls}"/>`);
  });
  xs.forEach((x, i) => {
    // Node 2 leads at first; node 4 is elected by the majority side.
    const box = (fillTrack, inkTrack, f0, i0) => {
      d.add(`<rect x="${x}" y="${y}" width="${s}" height="${s}" stroke-width="6" stroke="${OFF}" fill="${f0}" class="${fillTrack}"/>`);
      d.text('poster', String(i + 1), x + s / 2, y + 101, 104, { anchor: 'middle', fill: i0, cls: inkTrack });
    };
    const st = (cues) => [d.track(cues.map(([t, f, k]) => [t, `fill:${f};stroke:${k}`, 0.08])), (v) => d.track(cues.map(([t], q) => [t, `fill:${v[q]}`, 0.08]))];
    if (i === 0) { const [f, k] = st([[0, ON, OFF], [a, OFF, ON], [b, ON, OFF]]); box(f, k([OFF, ON, OFF]), ON, OFF); }
    else if (i === 1) { const [f, k] = st([[0, OFF, OFF], [a, ON, ON], [a + 1.5, OFF, ON], [b, ON, OFF]]); box(f, k([ON, OFF, ON, OFF]), ON, OFF); }
    else if (i === 3) { const [f, k] = st([[0, ON, OFF], [a + 1.9, OFF, OFF]]); box(f, k([OFF, ON]), OFF, ON); }
    else box('', '', ON, OFF);
  });
  // During the split, each side carries its own caption.
  d.captions([[0, a, 'Five nodes. The filled one leads.']], M, CAP, 42, '', -1);
  d.captions([[a, a + 1.5, 'Network cut.'], [a + 1.5, b, 'Two refuse to write.']], M, CAP, 42, left, -1);
  d.captions([[a, a + 1.9, 'Three can still agree.'], [a + 1.9, b, 'Three elect a leader and go on.']], cut + 28, CAP, 42, '', -1);
  d.captions([[b + 0.5, T, '649,134 operations under attack. 0 consistency violations.']], M, CAP, 42, '');
  files['raftkv.svg'] = d.render({ title: 'RaftKV: cut the network', desc: 'Five database nodes in a row. The network is cut between node 2 and node 3. The side with two goes black and refuses writes; the side with three elects a new leader and carries on. Result: 649,134 operations under attack, 0 consistency violations.' });
}

// ---------------------------------------------------------------- LSMDB: power cut
{
  paint('lsmdb');
  const T = 13, d = new Doc(W, H, T), a = 5.6, b = 7.8, L = d.lights([[a, b]]);
  stage(d, L); name(d, 'LSMDB', L.ink);
  const N = 9, s = 104, g = 21, y = 196;
  for (let i = 0; i < N; i++) {
    const x = M + i * (s + g), t = 0.5 + i * 0.5, inflight = i === 8;
    const vis = inflight ? d.track([[0, 'opacity:0'], [t, 'opacity:1'], [a, 'opacity:0', 0.02]]) : d.track([[0, 'opacity:0'], [t, 'opacity:1'], [a, 'opacity:0', 0.02], [b + 0.05 + i * 0.14, 'opacity:1', 0.05], [T - 0.4, 'opacity:0', 0.3]]);
    const solid = d.track([[0, 'opacity:0'], [t + 0.3, 'opacity:1', 0.04]]);
    d.add(`<g class="${vis}" opacity="${inflight ? 0 : 1}"><rect x="${x}" y="${y}" width="${s}" height="${s}" fill="none" stroke="${OFF}" stroke-width="6"/>${inflight ? '' : `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="${OFF}" class="${solid}"/>`}`);
    d.text('poster', String(i + 1), x + s / 2, y + 85, 92, { anchor: 'middle', fill: inflight ? OFF : ON, cls: '' });
    d.add('</g>');
  }
  d.captions([[0, a, 'Solid means “saved”. That is a promise.'], [a, b, 'Power cut, halfway through write 9.'], [b, 10.2, 'Every write it promised is still there.'], [10.2, T, 'I deleted each of its 7 fsyncs in turn. Tests caught all 7.']], M, CAP, 42, L.ink);
  files['lsmdb.svg'] = d.render({ title: 'LSMDB: pull the power', desc: 'Writes 1 to 8 are saved and drawn solid; write 9 is half done when the power is cut and the panel goes black. When the lights return, writes 1 to 8 are all there. Seven fsync calls were deleted one at a time and the tests caught all seven.' });
}

// ---------------------------------------------------------------- tinyserve: memory
{
  paint('tinyserve');
  const T = 13, d = new Doc(W, H, T), a = 4, b = 6, L = d.lights([[a, b]]);
  stage(d, L); name(d, 'TINYSERVE', L.ink);
  const cols = 24, rows = 4, s = 34, g = 12, y = 164, used = [11, 6, 14, 6]; // 37 of 96 cells ≈ 38.5% used, as measured
  let k = 0, hollow = '';
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = M + c * (s + g), yy = y + r * (s + 8);
    if (c < used[r]) {
      const to = [M + Math.floor(k / rows) * (s + g), y + (k % rows) * (s + 8)]; k++;
      const mv = d.track([[0, `transform:none;fill:${OFF}`], [a, `transform:none;fill:${ON}`, 0.04], [a + 0.5, `transform:translate(${to[0] - x}px,${to[1] - yy}px);fill:${ON}`, 1.1], [b, `transform:translate(${to[0] - x}px,${to[1] - yy}px);fill:${OFF}`, 0.12], [T - 0.4, `transform:none;fill:${OFF}`, 0.4]], { ease: 'cubic-bezier(.7,0,.2,1)' });
      d.add(`<rect x="${x}" y="${yy}" width="${s}" height="${s}" fill="${OFF}" transform="translate(${to[0] - x} ${to[1] - yy})" class="${mv}"/>`);
    } else {
      hollow += `M${x + 2} ${yy + 2}h${s - 4}v${s - 4}h-${s - 4}z`;
    }
  }
  const go = d.track([[0, `opacity:1;stroke:${OFF}`], [a, `opacity:1;stroke:${ON}`, 0.04], [a + 0.5, `opacity:0;stroke:${ON}`, 0.3], [T - 0.4, `opacity:1;stroke:${OFF}`, 0.3]]);
  d.add(`<path d="${hollow}" fill="none" stroke="${OFF}" stroke-width="3" opacity="0" class="${go}"/>`);
  d.captions([[0, a, 'Four chats reserve memory. The hollow part is never used.'], [a, b, 'Take the hollow part away.'], [b, T, 'Same requests, 2.58 times less memory reserved.']], M, CAP, 42, L.ink);
  files['tinyserve.svg'] = d.render({ title: 'tinyserve: take away its memory', desc: 'Four rows of memory cells, about 38% used and the rest reserved but empty. The empty cells are taken away and the used cells pack together on the left. Result: 2.58 times less memory reserved for the same request trace.' });
}

// ---------------------------------------------------------------- Verity: fake citation
{
  paint('verity');
  const T = 13, d = new Doc(W, H, T), t = [3, 4.1, 5.2], b = 8.6, third = W / 3;
  d.add(`<rect width="${W}" height="${H}" fill="${ON}"/>`);
  const ix = ['Crossref', 'OpenAlex', 'Semantic Scholar'];
  ix.forEach((_, i) => d.add(`<rect x="${i * third}" width="${third + 3}" height="${H}" fill="${OFF}" opacity="0" class="${d.track([[0, 'opacity:0'], [t[i], 'opacity:1', 0.04], [b, 'opacity:0', 0.12]])}"/>`));
  // Type that crosses the thirds is drawn per third, clipped, so it inverts with the ground.
  ix.forEach((s, i) => {
    d.defs.push(`<clipPath id="q${i}"><rect x="${i * third}" width="${third}" height="${H}"/></clipPath>`);
    const ink = d.track([[0, `fill:${OFF}`], [t[i], `fill:${ON}`, 0.04], [b, `fill:${OFF}`, 0.12]]);
    d.add(`<g clip-path="url(#q${i})">`);
    d.text('poster', 'VERITY', M, 138, 130, { cls: ink });
    d.text('say', 'Nobody, A. (2031). This paper does not exist.', M, 226, 52, { cls: ink, max: W - 2 * M });
    d.add('</g>');
    d.add(`<g class="${d.track([[0, 'opacity:1'], [b, 'opacity:0', 0.05]])}" opacity="0">`);
    d.text('say', s, i * third + M, 306, 40, { cls: ink });
    d.add('</g>');
    d.add(`<g class="${d.track([[0, 'opacity:0'], [t[i] + 0.25, 'opacity:1'], [b, 'opacity:0']])}" opacity="0">`);
    d.text('say', 'no record', i * third + M, CAP, 42, { fill: ON });
    d.add('</g>');
  });
  const strike = d.track([[0, 'transform:scaleX(0)'], [b + 0.3, 'transform:none', 0.35]]);
  const sw = d.measure('say', 'Nobody, A. (2031). This paper does not exist.', 52);
  d.add(`<rect x="${M - 8}" y="205" width="${n(sw + 16)}" height="9" fill="${OFF}" style="transform-origin:${M - 8}px 0" class="${strike}"/>`);
  d.captions([[0, t[0], 'Someone cites this. Ask three indexes.'], [b, T, 'No record in any index. Flagged: not found.']], M, CAP, 42, '');
  files['verity.svg'] = d.render({ title: 'Verity: feed it a fake citation', desc: 'A made-up citation reads: Nobody, A. (2031). This paper does not exist. Crossref, OpenAlex and Semantic Scholar each return no record and a third of the panel goes black each time. The lights return and the citation is struck out and flagged as not found.' });
}

// ---------------------------------------------------------------- Tandem: leak
{
  paint('tandem');
  const T = 13, d = new Doc(W, H, T), a = 3.4, b = 6, L = d.lights([[a, b]]);
  stage(d, L); name(d, 'TANDEM', L.ink);
  const y = 262, size = 74, lead = 'My Aadhaar is ';
  const x1 = M + d.measure('say', `${lead}|`, size) - d.measure('say', '|', size);
  d.text('say', lead.trim(), M, y, size, { cls: L.ink });
  const gone = d.track([[0, 'opacity:1'], [b, 'opacity:0', 0.02], [T - 0.3, 'opacity:0', 0.1]]);
  let x = x1 + 4;
  ['0000', '1111', '2222'].forEach((q, i) => {
    const w = d.measure('say', q, size);
    d.add(`<g class="${gone}" opacity="0">`); d.text('say', q, x, y, size, { cls: L.ink }); d.add('</g>');
    const slam = d.track([[0, `transform:translateY(-330px);fill:${OFF}`], [a + 0.1, `transform:translateY(-330px);fill:${ON}`, 0.01], [a + 0.5 + i * 0.45, `transform:none;fill:${ON}`, 0.14], [b, `transform:none;fill:${OFF}`, 0.12]], { ease: 'ease-in' });
    d.add(`<rect x="${n(x - 5)}" y="${y - 62}" width="${n(w + 10)}" height="76" fill="${OFF}" class="${slam}"/>`);
    x += w + 26;
  });
  d.captions([[0, a, 'About to be sent to a cloud model.'], [a, b, 'Stop.'], [b, 8.8, 'The cloud sees this instead.'], [8.8, T, '263 disguised leaks tried. 2 still get through.']], M, CAP, 42, L.ink);
  files['tandem.svg'] = d.render({ title: 'Tandem: leak an ID number', desc: 'A message containing a made-up Aadhaar number is about to go to a cloud model. The panel goes black and three bars slam down over the digits. Of 263 disguised leaks tried, 2 still get through.' });
}

// ---------------------------------------------------------------- the arcade (see lib/arcade.mjs)
files['run.svg'] = projectRun();
LEVEL.forEach((p) => { files[`slot-${p.slug}.svg`] = slot(p); });
files['skills.svg'] = skillStack();
files['climb.svg'] = climb();
CLIMB.forEach((_, j) => { files[`climb-${j + 1}.svg`] = climbTile(j); });

const out = path.join(root, 'assets/show');
const readme = path.join(root, 'README.md'), md = fs.readFileSync(readme, 'utf8');
const mdNew = md.replace(/(<!-- CLIMB:START[^>]*-->\n)[\s\S]*?(\n<!-- CLIMB:END -->)/, (_, a, b) => a + climbBlock() + b);
if (process.argv.includes('--check')) {
  const stale = Object.entries(files).filter(([f, s]) => !fs.existsSync(path.join(out, f)) || fs.readFileSync(path.join(out, f), 'utf8') !== s).map(([f]) => f);
  if (md !== mdNew) stale.push('README.md climb block');
  if (stale.length) { console.error(`stale: ${stale.join(', ')}. Run npm run build.`); process.exit(1); }
} else {
  fs.mkdirSync(out, { recursive: true });
  if (md !== mdNew) fs.writeFileSync(readme, mdNew);
  for (const [f, s] of Object.entries(files)) { fs.writeFileSync(path.join(out, f), s); console.log(f, (s.length / 1024).toFixed(0), 'KB'); }
}
