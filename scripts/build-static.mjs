// Builds the hand-designed SVGs (header, nav, animated project cards, footer,
// lab-rules card) in light + dark. `--check` rebuilds in memory and fails if
// the committed files are stale.
import fs from 'node:fs';
import path from 'node:path';
import { Doc, panel, tokens, root, shows, draws, moves, tick } from './lib/svg.mjs';
import { header, footer, nav, rules, projects } from './content.mjs';

const P = (x, y) => `${x} ${y}`;
const circle = (x, y, r, c, { fill = c.bg, stroke = c.ink, cls, op } = {}) => `<circle${cls ? ` class="${cls}"` : ''} cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="1.5"${op !== undefined ? ` opacity="${op}"` : ''}/>`;
const square = (x, y, s, c, { fill = c.bg, stroke = c.ink, cls, op } = {}) => `<rect${cls ? ` class="${cls}"` : ''} x="${x - s / 2}" y="${y - s / 2}" width="${s}" height="${s}" fill="${fill}" stroke="${stroke}" stroke-width="1.5"${op !== undefined ? ` opacity="${op}"` : ''}/>`;
const line = (d, stroke, { w = 1.25, dash, cls, op, draw } = {}) => `<path${cls ? ` class="${cls}"` : ''}${draw ? ' pathLength="1" stroke-dasharray="1"' : ''} d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ''} stroke-linecap="round"${op !== undefined ? ` opacity="${op}"` : ''}/>`;
// A packet: hidden by default, moved by keyframes. Static renders don't show it.
function packet(d, cls, period, delay, pts, fill, shape = 'dot') {
  d.add(shape === 'dot' ? `<circle class="${cls}" r="3.5" fill="${fill}" opacity="0"/>` : `<rect class="${cls}" x="-4" y="-4" width="8" height="8" fill="none" stroke="${fill}" stroke-width="1.6" opacity="0"/>`);
  d.anim(cls, period, moves(pts), { delay });
}
// An event mark: visible in the static end state, flashes in sync when animated.
const flash = (d, cls, period, delay, wins) => d.anim(cls, period, shows(...wins), { delay });
const label = (d, c, t, x, y, color = c.muted, anchor = 'middle', size = 10) => d.text('mono', t, x, y, size, color, { anchor });

// ---------------------------------------------------------------- header
function buildHeader(c) {
  const d = new Doc(260);
  panel(d, c);
  d.text('mono', header.kicker, 40, 50, 12, c.muted, { max: 470 });
  const nameW = d.text('display', header.name, 37, 126, 66, c.ink, { max: 470 });
  d.add(line(`M40 146H${40 + Math.round(nameW)}`, c.accent, { w: 2, draw: true, cls: 'u' }));
  d.anim('u', 0.8, [[0, 'stroke-dashoffset:1'], [100, 'stroke-dashoffset:0']], { delay: 0.15, timing: 'cubic-bezier(.6,0,.2,1)', iter: 1 });
  const lead = header.line.slice(0, header.line.lastIndexOf(' ') + 1);
  const lw = d.text('text', lead, 40, 190, 27, c.ink, { max: 470 });
  d.text('text', header.line.slice(lead.length), 40 + lw, 190, 27, c.accent);
  d.text('mono', header.meta, 40, 228, 13, c.muted, { max: 760 });

  // LIVE light
  d.add(`<circle class="live" cx="766" cy="46" r="3.5" fill="${c.verified}"/>`);
  d.anim('live', 2.6, [[0, 'opacity:1'], [50, 'opacity:.35'], [100, 'opacity:1']], { timing: 'ease-in-out' });
  d.text('mono', 'LIVE', 776, 50, 11, c.verified);

  // DATA → MODEL → VERIFY → (pass) ship, or (held) → HUMAN → ship.
  const y = 104, X = { data: 556, model: 626, verify: 700, join: 768, out: 808 }, hy = 168;
  d.add(line(`M${X.data + 6} ${y}H${X.model - 6}M${X.model + 6} ${y}H${X.verify - 9}M${X.verify + 9} ${y}H${X.out}M${X.verify} ${y + 9}V${hy}H${X.join - 7}M${X.join} ${hy - 7}V${y}`, c.muted, { draw: true, cls: 'e' }));
  d.add(line(`M${X.out - 5} ${y - 4}l5 4-5 4`, c.muted, { cls: 'e2' }));
  d.anim('e', 1.2, [[0, 'stroke-dashoffset:1'], [100, 'stroke-dashoffset:0']], { delay: 0.3, timing: 'ease-out', iter: 1 });
  d.anim('e2', 0.3, [[0, 'opacity:0'], [100, 'opacity:1']], { delay: 1.4, iter: 1 });
  d.add(circle(X.data, y, 6, c, { cls: 'n1' }) + circle(X.model, y, 6, c, { cls: 'n2' }) + circle(X.verify, y, 9, c, { stroke: c.accent, cls: 'n3' }) + square(X.join, hy, 12, c, { cls: 'n4' }));
  ['n1', 'n2', 'n3', 'n4'].forEach((n, i) => d.anim(n, 0.3, [[0, 'opacity:0'], [100, 'opacity:1']], { delay: 0.5 + i * 0.25, iter: 1 }));
  [['DATA', X.data], ['MODEL', X.model], ['VERIFY', X.verify]].forEach(([t, x]) => label(d, c, t, x, y - 18, t === 'VERIFY' ? c.accent : c.muted, 'middle', 11));
  label(d, c, 'HUMAN', X.join, hy + 26, c.muted, 'middle', 11);

  // Flow: 8 s loop, one packet every 2 s; the 4th is held for human sign-off.
  const T = 8, start = 1.7, pass = [[0, X.data, y], [8, X.model, y], [16, X.verify, y], [22, X.verify, y], [36, X.out, y]];
  for (let k = 0; k < 3; k++) {
    packet(d, `p${k}`, T, start + 2 * k, pass, c.ink);
    d.add(tick(X.verify, y + 0.5, c.verified, 1, ` class="t${k}"`));
    flash(d, `t${k}`, T, start + 2 * k, [[16, 24]]);
  }
  const held = start + 6;
  packet(d, 'h0', T, held, pass.slice(0, 3).concat([[18, X.verify, y]]), c.ink);
  packet(d, 'h1', T, held, [[18, X.verify, y], [24, X.verify, y], [30, X.verify, hy], [38, X.join - 1, hy], [54, X.join - 1, hy], [62, X.join, y], [68, X.out, y]], c.accent);
  d.add(`<circle class="hv" cx="${X.verify}" cy="${y}" r="13" fill="none" stroke="${c.accent}" opacity="0"/><rect class="hr" x="${X.join - 11}" y="${hy - 11}" width="22" height="22" fill="none" stroke="${c.warn}" opacity="0"/>`);
  flash(d, 'hv', T, held, [[17, 26]]);
  flash(d, 'hr', T, held, [[38, 54]]);
  d.add(tick(X.join + 22, hy + 1, c.verified, 1, ' class="ok" opacity="0"'));
  flash(d, 'ok', T, held, [[48, 62]]);
  // Static end state: one packet resting at VERIFY with its tick (hidden while animating).
  d.add(`<circle class="rest" cx="${X.verify - 20}" cy="${y}" r="3.5" fill="${c.ink}"/>`);
  d.anim('rest', 1, [[0, 'opacity:0'], [100, 'opacity:0']], { iter: 1 });
  return d.render({ title: `${header.name} — ${header.line}`, desc: `${header.meta}. Animated diagram: data flows through a model to a verify step; most results pass with a check mark, and about one in four is held and sent to a human, who approves it before it ships.` });
}

// ---------------------------------------------------------------- stories
// Each draws into the right-hand region of a card (x 480–816) and loops calmly.
const STORIES = {
  tandem(d, c) {
    const T = 9, D = 0.4, R = [566, 118], dev = [676, 60], cl = [714, 176], g = [640, 176], J = [752, 118];
    d.add(line(`M506 118H558M572 112L670 63M682 63L${J[0]} 114M572 124L636 171M644 ${g[1]}H707M721 172L${J[0]} 122M${J[0]} 118H764`, c.muted));
    d.add(circle(500, 118, 6, c) + `<path d="M${R[0]} ${R[1] - 8}l8 8-8 8-8-8z" fill="${c.accent}"/>` + circle(...dev, 6, c) + circle(...cl, 6, c));
    d.add(line(`M${g[0]} ${g[1] - 12}V${g[1] + 12}`, c.warn, { w: 3 }));
    [770, 786, 802].forEach((x, i) => { d.add(square(x, 118, 10, c, { stroke: c.verified, cls: `r${i}` })); });
    d.add(line('M775 118H781M791 118H797', c.verified));
    label(d, c, 'DEVICE', dev[0], 42); label(d, c, 'CLOUD', cl[0], 204); label(d, c, 'GUARD', g[0], 204, c.warn); label(d, c, 'RECEIPTS', 786, 100); label(d, c, 'ROUTER', R[0], 146);
    packet(d, 'a', T, D, [[0, 500, 118], [8, ...R], [22, ...dev], [36, ...J], [40, 770, 118]], c.ink);
    packet(d, 'b', T, D, [[30, 500, 118], [38, ...R], [46, ...g], [50, ...g]], c.ink);
    packet(d, 'b2', T, D, [[50, ...g], [54, ...g], [62, ...cl], [69, ...J], [72, 786, 118]], c.warn, 'sq');
    packet(d, 'q', T, D, [[60, 500, 118], [68, ...R], [80, ...dev], [89, ...J], [92, 802, 118]], c.ink);
    flash(d, 'r0', T, D, [[40, 96]]); flash(d, 'r1', T, D, [[72, 96]]); flash(d, 'r2', T, D, [[92, 96]]);
    return 'Requests enter a router: some run on the device model, others are redacted by a guard before going to the cloud; each answer adds a linked receipt.';
  },
  verity(d, c) {
    const T = 10, D = 0.4, ys = [50, 78, 106, 134, 162, 190], status = ['ok', 'ok', 'nf', 'ok', 'pa', 'ok'];
    d.add(`<rect x="680" y="40" width="126" height="150" rx="3" fill="${c.surface}" stroke="${c.rule}"/>`);
    label(d, c, 'SOURCE', 692, 60, c.muted, 'start');
    [78, 92, 106, 120, 134, 148, 162, 176].forEach((y, i) => d.add(`<rect x="692" y="${y - 2}" width="${[96, 80, 102, 88, 70, 98, 84, 60][i]}" height="4" rx="2" fill="${c.rule}"/>`));
    d.add(`<rect class="hl" x="688" y="99" width="110" height="14" rx="2" fill="${c.verified}" opacity=".22"/><rect class="hl2" x="686" y="99" width="2.5" height="14" fill="${c.verified}"/>`);
    d.add(`<path class="sc" d="M490 0H536" stroke="${c.accent}" stroke-width="1.2" opacity="0"/>`);
    d.anim('sc', T, moves([[3, 0, ys[0] - 15], [60, 0, ys[5] + 6]]), { delay: D });
    ys.forEach((y, i) => {
      d.text('mono', `[${i + 1}]`, 498, y, 13, c.ink);
      const at = 3 + ((y - 4 - (ys[0] - 15)) / (ys[5] + 6 - (ys[0] - 15))) * 57, cls = `m${i}`;
      if (status[i] === 'ok') d.add(tick(552, y - 4, c.verified, 1, ` class="${cls}"`));
      if (status[i] === 'nf') { d.add(`<g class="${cls}">${line(`M495 ${y - 4.5}H529`, c.accent, { w: 1.6 })}</g>`); d.text('mono', 'NOT FOUND', 546, y, 10, c.accent, { cls: `${cls}b` }); flash(d, `${cls}b`, T, D, [[at, 96]]); }
      if (status[i] === 'pa') { d.add(`<g class="${cls}">${line(`M497 ${y + 5}q2.5-3 5 0t5 0t5 0t5 0t5 0t5 0`, c.warn, { w: 1.3 })}</g>`); d.text('mono', 'PARTIAL', 546, y, 10, c.warn, { cls: `${cls}b` }); flash(d, `${cls}b`, T, D, [[at, 96]]); }
      flash(d, cls, T, D, [[at, 96]]);
    });
    d.add(line('M566 74C624 74 636 106 682 106', c.verified, { draw: true, cls: 'th' }));
    d.anim('th', T, draws(64, 9), { delay: D });
    flash(d, 'hl', T, D, [[73, 96]]); flash(d, 'hl2', T, D, [[73, 96]]);
    label(d, c, 'QUOTE ATTACHED', 680, 210, c.verified, 'start');
    return 'Six citation markers are checked in turn: four pass, one is struck through as not found, one is marked partial, and a thread links a verified citation to the supporting passage in its source.';
  },
  'grant-guardian'(d, c) {
    const T = 10, D = 0.4, N = { r: [510, 118], a: [590, 70], b: [590, 166], c: [680, 42], d: [680, 118], e: [680, 194] };
    const E1 = [['r', 'a'], ['r', 'b']], E2 = [['a', 'c'], ['a', 'd'], ['b', 'd'], ['b', 'e']];
    const seg = ([p, q]) => `M${P(...N[p])}L${P(...N[q])}`;
    d.add(line([...E1, ...E2].map(seg).join(''), c.muted));
    d.add(line(E1.map(seg).join(''), c.accent, { w: 1.6, draw: true, cls: 'c1' }) + line(E2.map(seg).join(''), c.warn, { w: 1.6, draw: true, cls: 'c2' }));
    d.anim('c1', T, draws(12, 10), { delay: D }); d.anim('c2', T, draws(30, 14), { delay: D });
    Object.entries(N).forEach(([k, [x, y]]) => d.add(circle(x, y, k === 'r' ? 8 : 6, c)));
    d.add(`<g class="rx">${circle(...N.r, 8, c, { fill: c.accent, stroke: c.accent })}${line(`M506 114l8 8m0-8l-8 8`, c.bg, { w: 1.6 })}</g>`);
    flash(d, 'rx', T, D, [[5, 96]]);
    ['a', 'b'].forEach((k) => { d.add(circle(...N[k], 10, c, { fill: 'none', stroke: c.warn, cls: `w${k}` })); flash(d, `w${k}`, T, D, [[22, 96]]); });
    ['c', 'd', 'e'].forEach((k) => { d.add(circle(...N[k], 10, c, { fill: 'none', stroke: c.warn, cls: `w${k}` })); flash(d, `w${k}`, T, D, [[44, 96]]); });
    d.add(line('M688 118H748', c.warn, { dash: '3 3', cls: 'lk' }));
    flash(d, 'lk', T, D, [[50, 96]]);
    d.add(line('M752 92h30l12 12v40h-42z M782 92v12h12', c.ink, { w: 1.4, draw: true, cls: 'doc' }));
    d.add(line('M760 116h26M760 126h26M760 136h18', c.muted, { cls: 'dl' }));
    d.anim('doc', T, draws(54, 10), { delay: D }); flash(d, 'dl', T, D, [[64, 96]]);
    label(d, c, 'RETRACTED', 510, 150, c.accent); label(d, c, 'CASCADE', 680, 24, c.warn); label(d, c, 'PI REVIEW', 773, 166);
    return 'A citation graph: one paper is marked retracted, the contamination spreads along citation edges to the papers that depend on it, which are flagged, and a review document is drawn for the principal investigator.';
  },
  proofpilot(d, c) {
    const T = 9, D = 0.4, dec = [592, 118], gx = 682, ex = [782, 118];
    d.add(line(`M506 62L586 113M506 118H585M506 174L586 123M599 118H${gx - 4}M${gx + 4} 118H775`, c.muted));
    [62, 118, 174].forEach((y) => d.add(circle(500, y, 6, c)));
    d.add(square(...dec, 13, c) + line(`M${gx} 100V136`, c.warn, { w: 3 }) + circle(...ex, 7, c));
    d.add(`<rect class="gw" x="${gx - 7}" y="96" width="14" height="44" rx="7" fill="${c.warn}" opacity="0"/>`);
    d.anim('gw', T, [[0, 'opacity:0'], [40, 'opacity:0'], [44, 'opacity:.25'], [52, 'opacity:.1'], [58, 'opacity:.25'], [64, 'opacity:0'], [100, 'opacity:0']], { delay: D });
    packet(d, 'e1', T, D, [[3, 500, 62], [18, ...dec]], c.ink);
    packet(d, 'e2', T, D, [[9, 500, 118], [22, ...dec]], c.ink);
    packet(d, 'e3', T, D, [[15, 500, 174], [27, ...dec]], c.ink);
    packet(d, 'pr', T, D, [[31, ...dec], [40, gx - 8, 118], [64, gx - 8, 118], [76, ...ex]], c.accent, 'sq');
    d.add(`<g class="ap">${tick(gx, 82, c.verified)}</g>`); d.text('mono', 'APPROVED', gx, 70, 10, c.verified, { anchor: 'middle', cls: 'ap2' });
    flash(d, 'ap', T, D, [[56, 96]]); flash(d, 'ap2', T, D, [[56, 96]]);
    d.add(circle(...ex, 7, c, { fill: c.verified, stroke: c.verified, cls: 'x' })); flash(d, 'x', T, D, [[76, 96]]);
    label(d, c, 'AGENTS', 500, 204); label(d, c, 'PROPOSAL', dec[0], 152); label(d, c, 'HUMAN', gx, 160, c.warn); label(d, c, 'EXECUTE', ex[0], 150);
    return 'Three agents send evidence into a decision; the resulting proposal stops at a human gate, gets an approval mark, and only then executes.';
  },
  sentinelmesh(d, c) {
    const T = 9, D = 0.4, ring = [626, 112], tools = [772, 76], q = [766, 164];
    d.add(line(`M506 56L604 104M506 112H596M506 168L604 122M654 106L765 79`, c.muted));
    d.add(line(`M652 124L730 158`, c.accent, { dash: '3 3', op: 0.6 }));
    [56, 112, 168].forEach((y) => d.add(circle(500, y, 6, c)));
    d.add(circle(...ring, 28, c, { fill: 'none', stroke: c.ink }) + `<circle cx="${ring[0]}" cy="${ring[1]}" r="22" fill="none" stroke="${c.muted}" stroke-dasharray="2 4"/>` + square(...tools, 13, c));
    d.add(`<rect x="728" y="148" width="78" height="32" rx="3" fill="none" stroke="${c.accent}" stroke-dasharray="4 3"/>`);
    label(d, c, 'POLICY', ring[0], 70); label(d, c, 'TOOLS', tools[0], 58); label(d, c, 'QUARANTINE', 767, 198, c.accent);
    packet(d, 'a1', T, D, [[3, 500, 56], [16, ...ring], [20, ...ring], [32, ...tools]], c.ink);
    packet(d, 'a2', T, D, [[30, 500, 112], [42, ...ring], [46, ...ring], [58, ...tools]], c.ink);
    packet(d, 'a3', T, D, [[56, 500, 168], [68, ...ring], [71, ...ring]], c.ink);
    packet(d, 'a4', T, D, [[71, ...ring], [75, ...ring], [86, ...q]], c.accent);
    d.add(`<circle class="rg" cx="${ring[0]}" cy="${ring[1]}" r="28" fill="none" stroke="${c.accent}" stroke-width="2" opacity="0"/>`);
    flash(d, 'rg', T, D, [[69, 77]]);
    label(d, c, 'AUDIT', 500, 222, c.muted, 'start', 9);
    d.add(tick(548, 218, c.verified, 0.9, ' class="l1"') + tick(566, 218, c.verified, 0.9, ' class="l2"') + `<g class="l3">${line('M580 214l7 7m0-7l-7 7', c.accent, { w: 1.6 })}</g>`);
    flash(d, 'l1', T, D, [[32, 96]]); flash(d, 'l2', T, D, [[58, 96]]); flash(d, 'l3', T, D, [[86, 96]]);
    return 'Packets from three agents pass through a policy ring to their tools; one violating packet turns orange and is diverted to quarantine, and each decision adds an entry to the audit log.';
  },
  aimlp(d, c) {
    const T = 10, D = 0.4;
    d.add(line('M500 188H806', c.rule) + line('M500 124H806', c.warn, { dash: '4 4' }));
    label(d, c, 'THRESHOLD', 806, 116, c.warn, 'end', 9); label(d, c, 'SCORE', 500, 36, c.muted, 'start', 9);
    d.add(line('M500 70L530 64L560 72L590 66L614 80L634 104L652 138', c.ink, { w: 1.6, draw: true, cls: 'l1' }));
    d.anim('l1', T, draws(3, 34), { delay: D });
    d.add(circle(643, 124, 5, c, { fill: c.warn, stroke: c.warn, cls: 'x' })); flash(d, 'x', T, D, [[34, 96]]);
    d.add(line('M572 162a12 12 0 1 1-6-10.4', c.accent, { w: 1.6, draw: true, cls: 'rt' }) + line('M563 147l3.5 4.8-5.7 1', c.accent, { w: 1.6, cls: 'rh' }));
    d.anim('rt', T, draws(40, 12), { delay: D }); flash(d, 'rh', T, D, [[52, 96]]);
    label(d, c, 'RETRAIN', 592, 166, c.accent, 'start');
    d.add(line('M652 138L672 118L696 96L726 80L762 72L806 68', c.verified, { w: 1.6, draw: true, cls: 'l2' }));
    d.anim('l2', T, draws(58, 26), { delay: D });
    d.text('mono', 'ACTIVE · MODEL A', 806, 180, 10, c.muted, { anchor: 'end', cls: 'va', op: 0 });
    d.text('mono', 'ACTIVE · MODEL B', 806, 180, 10, c.verified, { anchor: 'end', cls: 'vb' });
    flash(d, 'va', T, D, [[2, 54]]); flash(d, 'vb', T, D, [[58, 96]]);
    return 'A model score line drifts down past a threshold, a retrain loop runs, a new model swaps in, and the score line recovers.';
  },
};

function buildCard(p, i, c) {
  const d = new Doc(236);
  panel(d, c);
  const fig = `FIG. ${String(i + 1).padStart(2, '0')}`;
  const fw = d.text('mono', fig, 40, 46, 13, c.accent);
  d.text('mono', ` · ${p.kicker}`, 40 + fw, 46, 13, c.muted, { max: 420 - fw });
  d.text('display', p.name, 38, 94, 42, c.ink, { max: 420 });
  d.para('text', p.line, 40, 130, 20, 26, c.ink, 412, 2);
  // Proof points: greedy rows inside the left column.
  let x = 40, y = 194;
  p.proof.forEach((t) => {
    const w = 18 + d.measure('mono', t, 12);
    if (x + w > 452) { x = 40; y += 22; }
    if (y > 216) throw new Error(`${p.name}: proof points overflow`);
    d.add(tick(x + 4, y - 4, c.verified, 0.85));
    d.text('mono', t, x + 16, y, 12, c.ink);
    x += w + 16;
  });
  d.add(line('M466 28V208', c.rule, { w: 1 }));
  const story = STORIES[p.slug](d, c);
  return d.render({ title: `${fig} — ${p.name}`, desc: `${p.line} Proof: ${p.proof.join('; ')}. Animation: ${story}` });
}

// ---------------------------------------------------------------- nav, footer, rules
function buildNav(n, i, c) {
  const d = new Doc(64, 270);
  panel(d, c, { marks: false });
  d.add(`<rect x="14" y="14" width="36" height="36" rx="6" fill="${c.surface}" stroke="${c.ink}" stroke-width="1.25"/><rect x="14" y="44" width="36" height="6" rx="3" fill="${c.rule}"/>`);
  d.add(`<rect class="g" x="11" y="11" width="42" height="42" rx="8" fill="none" stroke="${c.accent}" stroke-width="1.5" opacity=".45"/>`);
  d.anim('g', 2.1, [[0, 'opacity:.12'], [50, 'opacity:.7'], [100, 'opacity:.12']], { delay: i * 0.7, timing: 'ease-in-out' });
  d.text('display', n.key, 32, 39, 18, c.ink, { anchor: 'middle' });
  d.text('mono', n.label, 64, 30, 12, c.ink, { max: 196 });
  d.text('mono', n.sub, 64, 48, 10, c.muted, { max: 196 });
  return d.render({ title: `${n.key}: ${n.label}`, desc: n.sub.toLowerCase() });
}

function buildFooter(c) {
  const d = new Doc(56);
  d.add(line(`M0 14H${828}`, c.rule, { w: 1 }));
  packet(d, 'fp', 12, 0.5, [[0, 0, 14], [88, 822, 14]], c.accent);
  d.add(tick(832, 14.5, c.verified, 1, ' class="ft"')); flash(d, 'ft', 12, 0.5, [[88, 98]]);
  d.text('mono', footer.left, 0, 42, 12, c.muted);
  d.text('mono', footer.right, 840, 42, 12, c.muted, { anchor: 'end' });
  return d.render({ title: footer.left, desc: `${footer.right}. A packet travels the rule and gets a check mark at the end.` });
}

function buildRules(c) {
  const d = new Doc(196);
  panel(d, c);
  d.text('mono', 'LAB RULES', 40, 46, 12, c.accent);
  d.text('mono', 'NO. 00 · YOU FOUND THE DRAWER', 800, 46, 10, c.muted, { anchor: 'end' });
  rules.forEach((r, i) => {
    d.text('mono', `0${i + 1}`, 40, 92 + i * 40, 13, c.accent);
    d.text('display', r, 80, 94 + i * 40, 28, c.ink, { max: 680 });
  });
  d.add(tick(784, 160, c.verified, 1.6));
  return d.render({ title: 'Lab rules', desc: rules.map((r, i) => `${i + 1}. ${r}`).join(' ') });
}

// ---------------------------------------------------------------- write
const out = path.join(root, 'assets/build');
const files = {};
for (const theme of ['light', 'dark']) {
  const c = tokens[theme];
  files[`header-${theme}.svg`] = buildHeader(c);
  files[`footer-${theme}.svg`] = buildFooter(c);
  files[`rules-${theme}.svg`] = buildRules(c);
  nav.forEach((n, i) => { files[`nav/${n.slug}-${theme}.svg`] = buildNav(n, i, c); });
  projects.forEach((p, i) => { files[`cards/${p.slug}-${theme}.svg`] = buildCard(p, i, c); });
}
if (process.argv.includes('--check')) {
  const stale = Object.entries(files).filter(([f, s]) => !fs.existsSync(path.join(out, f)) || fs.readFileSync(path.join(out, f), 'utf8').replace(/\r/g, '') !== s);
  if (stale.length) { console.error(`stale build output (run npm run build):\n${stale.map(([f]) => f).join('\n')}`); process.exit(1); }
  console.log(`static assets up to date (${Object.keys(files).length} files)`);
} else {
  for (const dir of ['cards', 'nav']) fs.rmSync(path.join(out, dir), { recursive: true, force: true });
  for (const [f, s] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(out, f)), { recursive: true }); fs.writeFileSync(path.join(out, f), s); }
  console.log(`built ${Object.keys(files).length} static SVGs, ${(Object.values(files).reduce((a, s) => a + s.length, 0) / 1024).toFixed(1)} KB`);
}
