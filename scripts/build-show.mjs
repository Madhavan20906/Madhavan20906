// Draws the hero and the five attack panels. Lit = the system is up.
// Black = it was just broken. Every number is from the named project's repo.
import fs from 'node:fs';
import path from 'node:path';
import { Doc, FONTS, ON, OFF, root, n } from './lib/svg.mjs';

const W = 1200;
const files = {};
const stage = (d, L) => d.add(`<rect width="${d.w}" height="${d.h}" fill="${ON}" class="${L.ground}"/>`);

// ---------------------------------------------------------------- hero
{
  const T = 26, d = new Doc(W, 446, T), M = 48;
  const outs = [[3.5, 9], [16, 18.9]], L = d.lights(outs);
  stage(d, L);
  const f = FONTS.poster, word = [...'MADHAVANP'], sp = 0.13, gap = 0.018;
  const adv = word.map((ch) => f.getAdvanceWidth(ch, 1));
  const size = (W - 2 * M) / (adv.reduce((a, b) => a + b, 0) + gap * 8 + sp), capH = (f.charToGlyph('H').getMetrics().yMax / f.unitsPerEm) * size;
  const top = 52, base = top + capH;
  let x = M;
  const nodes = word.map((ch, i) => {
    if (i === 8) x += sp * size;
    const o = { ch, x, w: adv[i] * size, d: f.getPath(ch, x, base, size).toPathData(1) };
    x += o.w + gap * size;
    return o;
  });
  // Round 1 kills H and elects V; round 2 kills V and elects H, so the loop closes.
  const votes = [{ 5: 7, 4: 7.5, 6: 7.8, 7: 8.1, 2: 8.4 }, { 3: 17.3, 4: 17.6, 2: 17.8, 1: 18.0, 6: 18.2 }];
  const dead = { 3: [3.5, 10.2, 12.6], 5: [16, 19.6, 21.2] };
  const leads = { 3: [[0, 3.5], [18.9, T]], 5: [[9, 16]] };
  // Heartbeat wire: pulses leave the leader and stop the moment it dies.
  const wy = base + 40;
  d.add(`<path d="M${M} ${wy}H${W - M}" stroke-width="3" stroke="${OFF}" class="${L.line}"/>`);
  const beat = (from, starts) => [M, W - M].forEach((to) => {
    const cx = nodes[from].x + nodes[from].w / 2, cues = [[0, 'transform:translateX(0);opacity:0']];
    starts.forEach((s) => cues.push([s, 'transform:translateX(0);opacity:1', 0.01], [s + 0.02, `transform:translateX(${n(to - cx)}px);opacity:1`, 0.75], [s + 0.79, `transform:translateX(${n(to - cx)}px);opacity:0`, 0.01], [s + 0.82, 'transform:translateX(0);opacity:0', 0.01]));
    d.add(`<rect x="${n(cx - 13)}" y="${wy - 9}" width="26" height="18" fill="${OFF}" opacity="0" class="${d.track(cues, { ease: 'linear' })}"/>`);
  });
  beat(3, [0.2, 1.3, 2.4, 19.2, 20.3, 21.4, 22.5, 23.6, 24.7]);
  beat(5, [9.3, 10.4, 11.5, 12.6, 13.7, 14.8]);
  nodes.forEach((o, i) => {
    const cues = [[0, OFF, OFF]];  // t, fill, stroke
    outs.forEach(([a, b], r) => {
      cues.push([a, OFF, ON]);
      if (votes[r][i]) cues.push([votes[r][i], ON, ON]);
      cues.push([b, OFF, OFF]);
    });
    const dd = dead[i], lead = leads[i];
    const blk = [[0, 'opacity:0']];
    if (lead) {
      const isOn = lead[0][0] === 0;
      if (isOn) blk[0][1] = 'opacity:1';
      lead.forEach(([a, b]) => { if (a) blk.push([a, 'opacity:1', 0.05]); if (b < T) blk.push([b, 'opacity:0', 0.05]); });
      d.add(`<rect x="${n(o.x - 5)}" y="${top - 20}" width="${n(o.w + 10)}" height="${n(capH + 40)}" fill="${OFF}" opacity="${isOn ? 1 : 0}" class="${d.track(blk)}"/>`);
      // A leader is drawn in the lit colour on its black block.
      lead.forEach(([a, b]) => { if (!a) cues[0] = [0, ON, ON]; else cues.push([a + 0.001, ON, ON]); if (b < T) cues.push([b + 0.001, OFF, ON]); });
      cues.push([dd[0] + 0.7, 'transparent', 'transparent']);   // gone
      cues.push([dd[1], ON, OFF]);                              // back, empty
      cues.push([dd[2], OFF, OFF]);                             // caught up
    }
    cues.sort((a, b) => a[0] - b[0]);
    // While a node is gone nothing else may repaint it.
    // Two cues at one moment: the later (leader) one wins.
    const keep = cues.filter(([t], q) => (!dd || t <= dd[0] + 0.71 || t >= dd[1]) && !(q && cues[q + 1] && cues[q + 1][0] - t < 0.01));
    const c = d.track(keep.map(([t, fl, st]) => [t, `fill:${fl};stroke:${st}`, 0.06]));
    const baseFill = i === 3 ? ON : OFF;
    let open = '', close = '';
    if (dd) {
      const fall = d.track([[0, 'transform:none'], [dd[0] + 0.12, `transform:translate(${i === 3 ? -26 : 34}px,620px) rotate(${i === 3 ? -24 : 28}deg)`, 0.55], [dd[1] - 0.3, 'transform:translate(0,620px)', 0.01], [dd[1], 'transform:none', 0.45]], { ease: 'cubic-bezier(.6,0,.9,.5)' });
      open = `<g class="${fall}" style="transform-origin:${n(o.x + o.w / 2)}px ${n(base)}px">`; close = '</g>';
    }
    d.add(`${open}<path d="${o.d}" fill="${baseFill}" stroke="${baseFill}" stroke-width="3" stroke-linejoin="round" class="${c}"/>${close}`);
    if (dd) {  // log replay: the empty letter fills from the bottom
      d.defs.push(`<clipPath id="c${i}"><path d="${o.d}"/></clipPath>`);
      const up = d.track([[0, `transform:translateY(${n(capH + 4)}px);opacity:0`], [dd[1] + 0.45, `transform:translateY(${n(capH + 4)}px);opacity:1`, 0.01], [dd[1] + 0.5, 'transform:none;opacity:1', dd[2] - dd[1] - 0.5], [dd[2] + 0.2, `transform:none;opacity:0`, 0.05]], { ease: 'steps(9,end)' });
      d.add(`<g clip-path="url(#c${i})"><rect x="${n(o.x - 4)}" y="${n(top - 2)}" width="${n(o.w + 8)}" height="${n(capH + 4)}" fill="${OFF}" opacity="0" class="${up}"/></g>`);
    }
  });
  d.captions([
    [0, 3.5, 'My name is running on nine nodes. H is the leader.'],
    [3.5, 5, 'kill -9 H'],
    [5, 7, 'No leader. Nothing can be written.'],
    [7, 9, 'V stands for election. It needs five votes of nine.'],
    [9, 10.2, 'V leads.'],
    [10.2, 12.9, 'H comes back and replays what it missed.'],
    [12.9, 16, 'Nothing was lost.'],
    [16, 18.9, 'Again.'],
    [18.9, 21.6, 'Still here.'],
    [21.6, T, 'I build systems, then I try to kill them.'],
  ], M, 398, 56, L.ink);
  files['hero.svg'] = d.render({ title: 'Madhavan P', desc: 'The letters of the name MADHAVAN P act as a nine-node cluster. The leader, H, is killed and the panel goes black. V collects five votes and becomes leader, the lights return, and H comes back and replays what it missed. Then V is killed and the same thing happens again. Closing line: I build systems, then I try to kill them.' });
}

const H = 440, M = 48;
const name = (d, s, ink) => d.text('poster', s, M, 138, 130, { cls: ink });
const CAP = 396;

// ---------------------------------------------------------------- RaftKV: network split
{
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

// ---------------------------------------------------------------- Blackout: the door to the game
{
  const T = 9, d = new Doc(W, H, T), a = 3, b = 5.4, L = d.lights([[a, b]]);
  stage(d, L);
  d.text('poster', 'BLACKOUT', M, 188, 180, { cls: L.ink });
  d.text('say', '60 seconds. 5 nodes. Break my database.', M, 268, 42, { cls: L.ink });
  d.add(`<rect x="${M}" y="312" width="190" height="84" fill="${OFF}" class="${L.ink}"/>`);
  d.text('poster', 'PLAY', M + 95, 380, 70, { anchor: 'middle', fill: ON, cls: L.ground });
  const cx = 965, cy = 232, r = 150, s = 42;
  const pts = [0, 1, 2, 3, 4].map((i) => [cx + Math.cos(-Math.PI / 2 + (i * 2 * Math.PI) / 5) * r, cy + Math.sin(-Math.PI / 2 + (i * 2 * Math.PI) / 5) * r]);
  let web = '';
  pts.forEach(([x, y], i) => pts.slice(i + 1).forEach(([X, Y]) => { web += `M${n(x)} ${n(y)}L${n(X)} ${n(Y)}`; }));
  d.add(`<path d="${web}" fill="none" stroke="${OFF}" stroke-width="4" class="${L.line}"/>`);
  // 1 leads, is killed, 3 takes over, 1 returns.
  const cue = {
    0: [[[0, OFF, OFF], [a, OFF, ON], [b, ON, OFF], [T - 0.3, OFF, OFF]], [[0, ON], [a, OFF], [b, OFF], [T - 0.3, ON]]],
    2: [[[0, ON, OFF], [a, OFF, ON], [a + 1.6, ON, ON], [b, OFF, OFF], [T - 0.3, ON, OFF]], [[0, OFF], [a, ON], [a + 1.6, OFF], [b, ON], [T - 0.3, OFF]]],
    x: [[[0, ON, OFF], [a, OFF, ON], [b, ON, OFF]], [[0, OFF], [a, ON], [b, OFF]]],
  };
  pts.forEach(([x, y], i) => {
    const [box, ink] = cue[i] || cue.x;
    d.add(`<rect x="${n(x - s)}" y="${n(y - s)}" width="${2 * s}" height="${2 * s}" fill="${i === 0 ? OFF : ON}" stroke="${OFF}" stroke-width="5" class="${d.track(box.map(([t, f, k]) => [t, `fill:${f};stroke:${k}`]))}"/>`);
    d.text('poster', String(i + 1), x, y + 24, 66, { anchor: 'middle', fill: i === 0 ? ON : OFF, cls: d.track(ink.map(([t, f]) => [t, `fill:${f}`])) });
  });
  files['blackout.svg'] = d.render({ title: 'Play Blackout', desc: 'Blackout: 60 seconds, 5 nodes, break my database. The leader of five connected nodes is killed, the panel goes dark, another node is elected and the lights return. Press to play.' });
}

const out = path.join(root, 'assets/show');
if (process.argv.includes('--check')) {
  const stale = Object.entries(files).filter(([f, s]) => !fs.existsSync(path.join(out, f)) || fs.readFileSync(path.join(out, f), 'utf8') !== s).map(([f]) => f);
  if (stale.length) { console.error(`stale: ${stale.join(', ')}. Run npm run build.`); process.exit(1); }
} else {
  fs.mkdirSync(out, { recursive: true });
  for (const [f, s] of Object.entries(files)) { fs.writeFileSync(path.join(out, f), s); console.log(f, (s.length / 1024).toFixed(0), 'KB'); }
}
