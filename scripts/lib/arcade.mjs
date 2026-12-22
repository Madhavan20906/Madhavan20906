// The README as an arcade: each drawing plays itself, and the pieces are real
// content (projects, commits, skills, pull requests).
import { Doc, FONTS, OFF, PALE, LETTERS, tokens, n } from './svg.mjs';

const P = tokens.projects;

// The hero of every game: the M from the name, with eyes and legs.
export function runner(d, size, color, { run = true, eye = PALE, T = 0.36 } = {}) {
  const f = FONTS.poster, w = f.getAdvanceWidth('M', size), cap = (f.charToGlyph('M').getMetrics().yMax / f.unitsPerEm) * size, leg = size * 0.2;
  const step = (a, b) => (run ? ` class="${d.track([[0, `transform:rotate(${a}deg)`], [T / 2, `transform:rotate(${b}deg)`, T / 2 - 0.01]], { T, ease: 'ease-in-out' })}"` : '');
  const legAt = (x, a, b) => `<g style="transform-origin:${n(x)}px ${n(-leg)}px"${step(a, b)}><path d="M${n(x)} ${n(-leg)}V0h${n(leg * 0.55)}" fill="none" stroke="${color}" stroke-width="${n(size * 0.085)}"/></g>`;
  return { w, h: cap + leg, svg: `${legAt(w * 0.27, -34, 34)}${legAt(w * 0.7, 34, -34)}<path d="${f.getPath('M', 0, -leg + 1, size).toPathData(1)}" fill="${color}"/>${[0.2, 0.72].map((k) => `<circle cx="${n(w * k)}" cy="${n(-leg - cap * 0.72)}" r="${n(size * 0.062)}" fill="${eye}"/>`).join('')}` };
}

// A problem: a jagged block with eyes that shuffles.
function pest(d, w, h, body, eye) {
  const spikes = Array.from({ length: 6 }, (_, i) => `l${n(w / 12)} ${-16}l${n(w / 12)} 16`).join('');
  const sh = d.track([[0, 'transform:translateY(0)'], [0.25, 'transform:translateY(-6px)', 0.2]], { T: 0.5 });
  return `<g class="${sh}"><path d="M0 ${-h}${spikes}V0H0z" fill="${body}"/><path d="M${n(w * 0.2)} ${n(-h * 0.7)}l${n(w * 0.2)} ${n(h * 0.14)}v${n(h * 0.14)}h${n(-w * 0.2)}zM${n(w * 0.8)} ${n(-h * 0.7)}l${n(-w * 0.2)} ${n(h * 0.14)}v${n(h * 0.14)}h${n(w * 0.2)}z" fill="${eye}"/><path d="M${n(w * 0.28)} ${n(-h * 0.2)}h${n(w * 0.44)}" stroke="${eye}" stroke-width="6"/></g>`;
}

// ------------------------------------------------ the project run
export const LEVEL = [
  { slug: 'raftkv', name: 'RAFTKV', foe: 'CRASHES', win: 'Survived 30,000 simulated disasters', stack: 'Go' },
  { slug: 'lsmdb', name: 'LSMDB', foe: 'POWER CUTS', win: '91 power cuts, 0 saves lost', stack: 'Rust' },
  { slug: 'tinyserve', name: 'TINYSERVE', foe: 'WASTED MEMORY', win: 'LLM memory waste: 62% down to 0.94%', stack: 'PyTorch, Triton' },
  { slug: 'verity', name: 'VERITY', foe: 'FAKE PAPERS', win: 'Catches citations that AI made up', stack: 'Python, Next.js' },
  { slug: 'tandem', name: 'TANDEM', foe: 'DATA LEAKS', win: '263 leak attacks, 261 stopped', stack: 'TypeScript' },
];
export function projectRun() {
  const W = 1200, H = 600, V = 240, Z = 1200, K = LEVEL.length, T = (K * Z) / V, G = 505, X = 150, d = new Doc(W, H, T);
  const hit = (k) => k * 5 + 1.7, size = 150;
  // The world scrolls; zone k+1 is a copy of zone 1 so the loop has no seam.
  d.add(`<g class="${d.track([[0, 'transform:translateX(0)'], [0.001, `transform:translateX(${-K * Z}px)`, T - 0.002]], { ease: 'linear' })}">`);
  for (let k = 0; k <= K; k++) {
    const p = LEVEL[k % K], c = P[p.slug], x = k * Z;
    d.add(`<rect x="${x}" width="${Z + 1}" height="${H}" fill="${c}"/>`);
    // Hills and steps, so the ground reads as moving.
    d.add(`<path d="M${x} ${G}l120-70h90l110 70zM${x + 640} ${G}l90-46h210l90 46z" fill="${OFF}" opacity=".13"/>`);
    d.add(`<path d="${Array.from({ length: 10 }, (_, i) => `M${x + i * 120 + 14} ${G + 34}h56M${x + i * 120 + 74} ${G + 66}h34`).join('')}" stroke="${c}" stroke-width="7"/>`);
  }
  d.add('</g>');
  // Ground sits in front of the hills but moves with the marks above it.
  d.body.splice(1, 0, '');
  d.add(`<rect y="${G}" width="${W}" height="${H - G}" fill="${OFF}"/><g class="${d.track([[0, 'transform:translateX(0)'], [0.001, 'transform:translateX(-120px)', 0.498]], { T: 0.5, ease: 'linear' })}"><path d="${Array.from({ length: 12 }, (_, i) => `M${i * 120 + 14} ${G + 34}h56M${i * 120 + 74} ${G + 66}h34`).join('')}" stroke="${PALE}" stroke-width="7"/></g>`);

  // Problems walk in from the right, labelled, and get flattened.
  LEVEL.forEach((p, k) => {
    const at = hit(k), ew = 132, eh = 104, land = X + 10, x0 = land + (W + 260 - land), t0 = at - (x0 - land) / V;
    const start = ((t0 % T) + T) % T, wrap = t0 < 0;
    const pos = (t) => `transform:translateX(${n(land + (at - t) * V)}px);opacity:1`, off = `transform:translateX(${W + 400}px);opacity:0`;
    const cues = wrap
      ? [[0, pos(0)], [0.001, pos(at), at - 0.002], [at + 0.001, pos(at + 0.6), 0.6], [at + 0.62, off, 0.01], [start, pos(t0), 0.01], [start + 0.011, pos(0), T - start - 0.013]]
      : [[0, off], [t0, pos(t0), 0.01], [t0 + 0.011, pos(at), at - t0 - 0.012], [at + 0.001, pos(at + 0.6), 0.6], [at + 0.62, off, 0.01]];
    d.add(`<g opacity="0" class="${d.track(cues, { ease: 'linear' })}"><g style="transform-origin:${ew / 2}px 0px" transform="translate(0 0)" class="${d.track([[0, `transform:translateY(${G}px)`], [at, `transform:translateY(${G}px) scale(1.25,.16)`, 0.07], [at + 0.7, `transform:translateY(${G}px)`, 0.01]])}">`);
    d.add(pest(d, ew, eh, OFF, P[p.slug]));
    d.add('</g>');
    d.add(`<g class="${d.track([[0, 'opacity:1'], [at, 'opacity:0', 0.05], [at + 0.7, 'opacity:1', 0.01]])}">`);
    d.text('say', p.foe.toLowerCase(), ew / 2, G - eh - 34, 40, { anchor: 'middle' });
    d.add('</g></g>');
  });

  // The runner jumps in time to land on each one.
  const y = [[0, 'transform:translateY(0)']];
  LEVEL.forEach((_, k) => { const a = hit(k); y.push([a - 0.62, 'transform:translateY(-190px)', 0.34], [a - 0.27, 'transform:translateY(-86px)', 0.26], [a + 0.01, 'transform:translateY(-150px)', 0.2], [a + 0.22, 'transform:translateY(0)', 0.24]); });
  const m = runner(d, size, OFF);
  d.add(`<g transform="translate(${X} ${G})"><g class="${d.track(y, { ease: 'cubic-bezier(.3,.1,.6,1)' })}">${m.svg}</g></g>`);

  // What each win unlocked.
  LEVEL.forEach((p, k) => {
    const a = hit(k), z = a + 3.1, base = k === K - 1;
    d.add(`<g opacity="${base ? 1 : 0}" class="${d.track([[0, 'opacity:0'], [a, 'opacity:1', 0.03], [Math.min(z, T - 0.1), 'opacity:0', 0.06]])}"><g style="transform-origin:334px 236px" class="${d.track([[0, 'transform:scale(.6)'], [a, 'transform:scale(1.06)', 0.1], [a + 0.12, 'transform:scale(1)', 0.1], [Math.min(z, T - 0.1) + 0.07, 'transform:scale(.6)', 0.02]])}">`);
    d.text('poster', p.name, 330, 236, 190, { max: 840 });
    d.add('</g>');
    d.text('say', p.win, 334, 298, 46, { max: 840 });
    d.add('</g>');
  });
  // Progress, top right.
  LEVEL.forEach((p, k) => {
    const x = 940 + k * 46;
    d.add(`<rect x="${x}" y="28" width="32" height="32" fill="none" stroke="${OFF}" stroke-width="5"/><rect x="${x}" y="28" width="32" height="32" fill="${OFF}" class="${d.track([[0, 'opacity:0'], [hit(k), 'opacity:1', 0.03]])}"/>`);
  });
  return d.render({ title: 'The project run', desc: `The M from Madhavan runs through five levels and lands on a problem in each: ${LEVEL.map((p) => `${p.foe.toLowerCase()}, unlocking ${p.name} (${p.win})`).join('; ')}.` });
}

export function slot(p) {
  const c = P[p.slug], d = new Doc(240, 170, 1);
  d.add(`<rect width="240" height="170" fill="${c}"/><path d="M0 0h240v14H0z" fill="${OFF}"/>`);
  let size = 78; while (d.measure('poster', p.name, size) > 208) size -= 2;
  d.text('poster', p.name, 16, 98, size);
  d.text('say', p.stack, 16, 142, 30, { max: 214 });
  return d.render({ title: p.name, desc: `${p.name}, written in ${p.stack}. Opens the repository.` });
}

// ------------------------------------------------ commits as bricks
// days: [[date, count], ...] oldest first. The ball's path is simulated here, so
// every brick breaks at the moment the ball really reaches it.
export function brickBreaker(days, total) {
  const W = 1200, H = 700, weeks = [];
  days.forEach(([date, k]) => { const dow = new Date(`${date}T00:00:00Z`).getUTCDay(); if (dow === 0 || !weeks.length) weeks.push([]); weeks.at(-1)[dow] = k; });
  const wk = weeks.slice(-24), M = 40, gap = 6, cw = (W - 2 * M + gap) / wk.length, bw = cw - gap, bh = 34, top = 116, max = Math.max(1, ...wk.flat().map((v) => v || 0));
  const bricks = [];
  wk.forEach((w, i) => { for (let r = 0; r < 7; r++) if (w[r]) bricks.push({ x: M + i * cw, y: top + r * (bh + gap), k: w[r], c: LETTERS[i % 9], t: 0 }); });
  // Simulation: three balls, a paddle that always aims at the nearest brick left.
  const dt = 1 / 240, R = 10, py = 622, pw = 190;
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const balls = [0, 1, 2].map((i) => ({ x: 600, y: py - R, vx: 0, vy: 0, on: 0.6 + i * 0.7, path: [] }));
  let left = bricks.length, t = 0, padX = 600; const pad = [[0, 600]], sp = 900;
  const aim = (b) => { const alive = bricks.filter((q) => !q.t); if (!alive.length) return; const q = alive[Math.floor(rnd() * Math.min(alive.length, 12))], dx = q.x + bw / 2 - b.x, dy = q.y + bh / 2 - b.y, l = Math.hypot(dx, dy); b.vx = (dx / l) * sp; b.vy = (dy / l) * sp; };
  const mark = (b) => b.path.push([t, b.x, b.y]);
  while (left && t < 60) {
    t += dt;
    for (const b of balls) {
      if (t < b.on) { continue; }
      if (!b.path.length) { b.x = padX; mark(b); aim(b); }
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.x < R + 4 || b.x > W - R - 4) { b.vx = Math.abs(b.vx) * (b.x < 600 ? 1 : -1); mark(b); }
      if (b.y < 96) { b.vy = Math.abs(b.vy); mark(b); }
      if (b.y > py - R && b.vy > 0) { b.y = py - R; mark(b); pad.push([t, b.x]); padX = b.x; aim(b); if (b.vy > -120) b.vy = -300; }
      for (const q of bricks) {
        if (q.t || b.x < q.x - R || b.x > q.x + bw + R || b.y < q.y - R || b.y > q.y + bh + R) continue;
        q.t = t; left--; mark(b);
        const ox = Math.min(b.x - q.x + R, q.x + bw + R - b.x), oy = Math.min(b.y - q.y + R, q.y + bh + R - b.y);
        if (ox < oy) b.vx = Math.abs(b.vx) * (b.x < q.x + bw / 2 ? -1 : 1); else b.vy = Math.abs(b.vy) * (b.y < q.y + bh / 2 ? -1 : 1);
        break;
      }
    }
  }
  const done = t, T = done + 4.5, d = new Doc(W, H, T);
  d.add(`<rect width="${W}" height="${H}" fill="${OFF}"/>`);
  bricks.forEach((q) => { // brighter brick = busier day
    const o = n(0.62 + 0.38 * Math.sqrt(q.k / max));
    d.add(`<rect x="${n(q.x)}" y="${n(q.y)}" width="${n(bw)}" height="${bh}" fill="${q.c}" opacity="${o}" class="${d.track([[0, `opacity:${o}`], [q.t, 'opacity:0', 0.05], [T - 0.7, `opacity:${o}`, 0.5]])}"/>`);
  });
  const shown = bricks.reduce((a, q) => a + q.k, 0);
  // Score: running total of commits in the bricks broken so far.
  const order = [...bricks].sort((a, b) => a.t - b.t), steps = 24, marks = [[0, 0]];
  let sum = 0; order.forEach((q, i) => { sum += q.k; if ((i + 1) % Math.ceil(order.length / steps) === 0 || i === order.length - 1) marks.push([q.t, sum]); });
  marks.forEach(([at, v], i) => {
    const end = marks[i + 1]?.[0], last = i === marks.length - 1;
    d.add(`<g opacity="${last ? 1 : 0}" class="${d.track([[0, i ? 'opacity:0' : 'opacity:1'], ...(i ? [[at, 'opacity:1', 0.01]] : []), [end ?? T - 0.7, 'opacity:0', 0.01]])}">`);
    d.text('poster', v.toLocaleString('en'), W - M, 86, 84, { anchor: 'end', fill: PALE });
    d.add('</g>');
  });
  d.text('say', 'My commit graph. Each brick is a day.', M, 74, 42, { fill: PALE });
  // Paddle: the M carries it.
  const follow = pad.reduce((a, [at, x], i) => { if (!i) return a; const prev = pad[i - 1][0]; if (at - prev < 0.02) return a; const go = Math.min(at - prev - 0.01, 0.5); a.push([at - go, `transform:translateX(${n(x)}px)`, go]); return a; }, [[0, 'transform:translateX(600px)']]);
  for (let i = 1; i < follow.length; i++) if (follow[i][0] < follow[i - 1][0] + (follow[i - 1][2] || 0)) follow[i][0] = follow[i - 1][0] + (follow[i - 1][2] || 0) + 0.001;
  follow.push([Math.max(done + 0.6, follow.at(-1)[0] + 0.6), 'transform:translateX(600px)', 0.6]);
  const m = runner(d, 62, PALE, { eye: OFF });
  d.add(`<g transform="translate(600 0)" class="${d.track(follow)}"><rect x="${-pw / 2}" y="${py}" width="${pw}" height="16" fill="${PALE}"/><g transform="translate(${n(-m.w / 2)} ${py + 70})">${m.svg}</g></g>`);
  balls.forEach((b, i) => {
    const cues = [[0, `transform:translate(600px,${py - R}px);opacity:0`]];
    b.path.forEach(([at, x, y], j) => { const next = b.path[j + 1]; if (!j) cues.push([at, `transform:translate(${n(x)}px,${n(y)}px);opacity:1`, 0.001]); if (next) cues.push([at + 0.0012, `transform:translate(${n(next[1])}px,${n(next[2])}px);opacity:1`, Math.max(0.0005, next[0] - at - 0.0014)]); });
    cues.push([Math.max(done, b.path.at(-1)[0]) + 0.05, `transform:translate(${n(b.path.at(-1)[1])}px,${n(b.path.at(-1)[2])}px);opacity:0`, 0.1]);
    d.add(`<circle r="${R}" fill="${[PALE, LETTERS[5], LETTERS[4]][i]}" opacity="0" class="${d.track(cues, { ease: 'linear' })}"/>`);
  });
  // Clear screen.
  d.add(`<g opacity="0" class="${d.track([[0, 'opacity:0'], [done + 0.4, 'opacity:1', 0.05], [T - 0.7, 'opacity:0', 0.05]])}">`);
  d.text('poster', 'CLEARED', 600, 300, 210, { anchor: 'middle', fill: PALE });
  d.text('say', `${bricks.length} days, ${shown.toLocaleString('en')} contributions, ${wk.length} weeks`, 600, 376, 48, { anchor: 'middle', fill: PALE });
  d.add('</g>');
  return d.render({ title: 'Commit breaker', desc: `Brick-breaker made from the contribution graph of the last ${wk.length} weeks: ${bricks.length} active days as bricks, ${shown} contributions. The balls clear all of them.${total ? ` ${total} contributions in the last year.` : ''}` });
}

// ------------------------------------------------ skills that lock together
export function skillStack() {
  const rows = [['TYPESCRIPT', 'REACT'], ['FASTAPI', 'DOCKER', 'KOTLIN'], ['PYTORCH', 'TRITON'], ['PYTHON', 'RUST', 'GO']]; // bottom row first
  const W = 1200, rh = 138, H = 640, each = 0.62, count = rows.flat().length, full = 0.8 + count * each, T = full + 4.6, d = new Doc(W, H, T), g = 8, M = 24;
  d.add(`<rect width="${W}" height="${H}" fill="${OFF}"/>`);
  let k = 0;
  rows.forEach((row, r) => {
    const y = H - 28 - (r + 1) * rh, natural = row.map((s) => d.measure('poster', s, 118) + 56), extra = (W - 2 * M - g * (row.length - 1) - natural.reduce((a, b) => a + b, 0)) / row.length;
    let x = M;
    const rowEnd = 0.4 + (k + row.length) * each;
    row.forEach((s, i) => {
      const w = natural[i] + extra, c = LETTERS[[5, 1, 0, 4, 2, 6, 3, 1, 5, 4][k]], at = 0.4 + k * each, side = (i - (row.length - 1) / 2) * -90;
      // Drops in steps like a falling block, slides into place, thuds.
      const drop = [[0, `transform:translate(${n(side)}px,-${H}px);opacity:1`]], hops = 5;
      for (let q = 1; q <= hops; q++) drop.push([at + (q - 1) * (each * 0.8 / hops), `transform:translate(${n(q >= 3 ? 0 : side)}px,${n(-(y + rh) * (1 - q / hops))}px);opacity:1`, 0.035]);
      drop.push([full + 3 + (3 - r) * 0.22, 'transform:none;opacity:0', 0.12], [T - 0.1, `transform:translate(${n(side)}px,-${H}px);opacity:0`, 0.01]);
      d.add(`<g class="${d.track(drop)}"><rect x="${n(x)}" y="${y}" width="${n(w)}" height="${rh - g}" fill="${c}"/><path d="M${n(x)} ${y + rh - g - 9}h${n(w)}v9h${n(-w)}z" fill="${OFF}" opacity=".22"/>`);
      d.text('poster', s, x + w / 2, y + 112, 118, { anchor: 'middle' });
      d.add('</g>');
      x += w + g; k++;
    });
    d.add(`<rect x="${M}" y="${y}" width="${W - 2 * M}" height="${rh - g}" fill="${PALE}" opacity="0" class="${d.track([[0, 'opacity:0'], [rowEnd - 0.08, 'opacity:.85', 0.05], [rowEnd + 0.02, 'opacity:0', 0.25], [full + 2.86 + (3 - r) * 0.22, 'opacity:1', 0.06], [full + 3.02 + (3 - r) * 0.22, 'opacity:0', 0.14]])}"/>`);
  });
  return d.render({ title: 'Skills', desc: `Blocks labelled with skills fall and lock into full rows: ${rows.flat().join(', ')}.` });
}

// ------------------------------------------------ pull requests as fights
export function bossFight(p, i) {
  const merged = p.state === 'MERGED', W = 600, H = 470, T = 7, d = new Doc(W, H, T), c = merged ? P.tinyserve : [P.vllm, P.pulse, P.verity, P.tandem][i % 4], G = 360;
  d.add(`<rect width="${W}" height="${H}" fill="${c}"/><rect y="${G}" width="${W}" height="${H - G}" fill="${OFF}"/>`);
  let size = 112; const name = p.repo.toUpperCase(); while (d.measure('poster', name, size) > 532) size -= 4;
  d.text('poster', name, 32, 112, size);
  // Health: an open pull request has landed its hits and is waiting for the judge.
  const shots = [0.5, 1.4, 2.3, 3.2], hp = (k) => 1 - k * (merged ? 0.25 : 0.215);
  d.add(`<rect x="32" y="136" width="536" height="34" fill="none" stroke="${OFF}" stroke-width="6"/><rect x="38" y="142" width="524" height="22" fill="${OFF}" style="transform-origin:38px 0" transform="translate(38 0) scale(${merged ? 0 : hp(4)} 1) translate(-38 0)" class="${d.track([[0, 'transform:scaleX(1)'], ...shots.map((t, k) => [t + 0.32, `transform:scaleX(${n(hp(k + 1))})`, 0.12])])}"/>`);
  const m = runner(d, 118, OFF, { run: false });
  d.add(`<g transform="translate(40 ${G})"><g class="${d.track([[0, 'transform:none'], ...shots.flatMap((t) => [[t - 0.06, 'transform:translateX(24px)', 0.06], [t + 0.06, 'transform:none', 0.12]]), [4.4, 'transform:translateY(-26px)', 0.14], [4.56, 'transform:none', 0.14], [4.9, 'transform:translateY(-26px)', 0.14], [5.06, 'transform:none', 0.14]])}">${m.svg}</g></g>`);
  shots.forEach((t) => d.add(`<path d="M0 0h34v18H0z" fill="${OFF}" opacity="0" class="${d.track([[0, `transform:translate(150px,${G - 86}px);opacity:0`], [t, `transform:translate(150px,${G - 86}px);opacity:1`, 0.01], [t + 0.02, `transform:translate(410px,${G - 86}px);opacity:1`, 0.28], [t + 0.31, `transform:translate(410px,${G - 86}px);opacity:0`, 0.01]], { ease: 'linear' })}"/>`));
  d.add(`<g transform="translate(420 ${G})"><g style="transform-origin:70px 0" class="${d.track([[0, 'transform:none'], ...shots.flatMap((t) => [[t + 0.31, 'transform:translateX(16px)', 0.04], [t + 0.37, 'transform:none', 0.1]]), ...(merged ? [[3.7, 'transform:scale(1.3,.12)', 0.2]] : [])])}"><g${merged ? ' transform="scale(1.3 .12)"' : ''}>${pest(d, 140, 120, OFF, c)}</g></g></g>`);
  const fit = (t, s, max) => { if (d.measure('say', t, s) <= max) return t; while (d.measure('say', `${t}…`, s) > max) t = t.slice(0, -1); return `${t.trim()}…`; };
  d.text('say', fit(p.title.replace(/^(\[[^\]]*\]\s*)+/, ''), 33, 536), 32, 402, 33, { fill: c });
  d.text('say', `#${p.number} ${merged ? 'merged. Knockout.' : 'in review'}`, 32, 446, 36, { fill: PALE });
  return d.render({ title: `${p.full} #${p.number}`, desc: `A fight against a bug in ${p.full}: ${p.title}. ${merged ? 'Merged' : 'Open, in review'}.` });
}

// ------------------------------------------------ the crowd at the top
// Nine letters with eyes and legs. One wears the crown (the leader). A rock knocks
// a letter flat; if it was the king, the rest vote and the crown moves on.
// spec: { T, once, up:[bool x9], crown:[[t, i|-1]], life:[[t, i, bool]], dark:[[t, bool]],
//         rocks:[[t, i]], hops:[t], caps:[[from, to, text]], title, desc }
const NAME = [...'MADHAVANP'];
export function crowd(spec) {
  const { T } = spec, W = 1200, H = 560, G = 424, M = 44, d = new Doc(W, H, T), f = FONTS.poster;
  const sp = 0.1, gap = 0.035, adv = NAME.map((c) => f.getAdvanceWidth(c, 1)), size = (W - 2 * M) / (adv.reduce((a, b) => a + b, 0) + gap * 8 + sp);
  const cap = (f.charToGlyph('H').getMetrics().yMax / f.unitsPerEm) * size, leg = 34, top = G - leg - cap;
  let x = M; const L = NAME.map((c, i) => { if (i === 8) x += sp * size; const o = { c, x, w: adv[i] * size, p: f.getPath(c, 0, -leg, size).toPathData(1) }; x += o.w + gap * size; return o; });
  const at = (list, t) => list.filter(([q]) => q <= t).at(-1);
  const kingAt = (t) => { const k = spec.crown.filter(([q, i]) => q <= t && i >= 0).at(-1); return k ? k[1] : spec.crown.find(([, i]) => i >= 0)?.[1] ?? 3; };
  const darkAt = (t) => at(spec.dark, t)[1];
  const skyAt = (t) => (darkAt(t) ? OFF : LETTERS[kingAt(t)]);
  const uniq = (a) => [...new Set(a)].sort((p, q) => p - q);
  const skyT = uniq([0, ...spec.dark.map((q) => q[0]), ...spec.crown.map((q) => q[0])]);
  d.add(`<rect width="${W}" height="${H}" fill="${skyAt(T)}" class="${d.track(skyT.map((t) => [t, `fill:${skyAt(t)}`]))}"/><rect y="${G}" width="${W}" height="${H - G}" fill="${OFF}"/><path d="M0 ${G}H${W}" stroke="${PALE}" stroke-width="5"/>`);

  L.forEach((o, i) => {
    const life = [[0, spec.up[i]], ...spec.life.filter((q) => q[1] === i).map(([t, , v]) => [t, v])], end = life.at(-1)[1];
    // A ghost outline keeps the name readable while a letter is flat.
    d.add(`<g transform="translate(${n(o.x)} ${G})" opacity="${end ? 0 : 1}" class="${d.track(life.map(([t, v]) => [t, `opacity:${v ? 0 : 1}`, 0.2]))}"><path d="${o.p}" fill="none" stroke-width="3" stroke="${darkAt(T) ? LETTERS[i] : OFF}" class="${d.track(spec.dark.map(([t, k]) => [t, `stroke:${k ? LETTERS[i] : OFF}`]))}"/></g>`);
    const squash = life.map(([t, v], j) => [t, v ? 'transform:none' : 'transform:scale(1.18,.09)', j && !v ? 0.07 : 0.3]);
    // Stretch past full height on the way back up.
    const pop = squash.flatMap((q, j) => (j && life[j][1] ? [[q[0], 'transform:scale(.88,1.14)', 0.22], [q[0] + 0.23, 'transform:none', 0.14]] : [q]));
    const hop = [[0, 'transform:none']];
    spec.hops.forEach((h) => { if (at(life, h)[1]) { const t = h + ((i * 5) % 9) * 0.09; hop.push([t, 'transform:translateY(-34px)', 0.14], [t + 0.15, 'transform:none', 0.14], [t + 0.42, 'transform:translateY(-18px)', 0.1], [t + 0.53, 'transform:none', 0.1]); } });
    const ink = d.track(spec.dark.map(([t, k]) => [t, `fill:${k ? LETTERS[i] : OFF};stroke:${k ? LETTERS[i] : OFF}`]));
    const base = darkAt(T) ? LETTERS[i] : OFF, ey = -leg - cap * 0.62, r = Math.min(15, o.w * 0.15), e1 = o.w * 0.5 - r * 1.25, e2 = o.w * 0.5 + r * 1.25;
    const look = [[0, 'transform:none']]; spec.rocks.forEach(([t]) => look.push([t - 0.75, `transform:translateY(${n(-r * 0.4)}px)`, 0.1], [t + 0.5, 'transform:none', 0.1]));
    d.add(`<g transform="translate(${n(o.x)} ${G})"><g style="transform-origin:${n(o.w / 2)}px 0"${end ? '' : ' transform="translate(0 0) scale(1 .09)"'} class="${d.track(pop, { ease: 'ease-in' })}">${hop.length > 1 ? `<g class="${d.track(hop)}">` : '<g>'}<g fill="${base}" stroke="${base}" class="${ink}"><path d="${o.p}" stroke="none"/><path d="M${n(o.w * 0.3)} ${-leg - 3}V-4h12M${n(o.w * 0.66)} ${-leg - 3}V-4h12" fill="none" stroke-width="9"/></g><g stroke="${OFF}" stroke-width="3" fill="${PALE}"><circle cx="${n(e1)}" cy="${n(ey)}" r="${n(r)}"/><circle cx="${n(e2)}" cy="${n(ey)}" r="${n(r)}"/></g><g fill="${OFF}" class="${d.track(look)}"><circle cx="${n(e1 + 2)}" cy="${n(ey)}" r="${n(r * 0.48)}"/><circle cx="${n(e2 + 2)}" cy="${n(ey)}" r="${n(r * 0.48)}"/></g></g></g></g>`);
  });

  // The crown: sits on the king, floats while there is none.
  const seat = (i) => `transform:translate(${n(L[i].x + L[i].w / 2)}px,${n(top - 3)}px) rotate(0deg)`, loose = (i) => `transform:translate(${n(L[i].x + L[i].w / 2)}px,${n(top - 62)}px) rotate(18deg)`;
  const cr = spec.crown.map(([t, i], j) => { const from = kingAt(t); return i >= 0 ? [t, seat(i), j ? 0.42 : 0] : [t, loose(from), 0.16]; });
  const fin = spec.crown.at(-1), endC = fin[1] >= 0 ? [L[fin[1]].x + L[fin[1]].w / 2, top - 3, 0] : [L[kingAt(T)].x + L[kingAt(T)].w / 2, top - 62, 18];
  d.add(`<g transform="translate(${n(endC[0])} ${n(endC[1])}) rotate(${endC[2]})" class="${d.track(cr, { ease: 'cubic-bezier(.3,-.3,.4,1)' })}"><path d="M-46 0V-50L-23-26 0-60 23-26 46-50V0z" fill="${PALE}" stroke="${OFF}" stroke-width="6" stroke-linejoin="round"/><path d="M-30-11h60" stroke="${OFF}" stroke-width="6"/></g>`);

  // Rocks.
  spec.rocks.forEach(([t, i]) => {
    const cx = L[i].x + L[i].w / 2, rx = i > 4 ? -1 : 1;
    d.add(`<g opacity="0" class="${d.track([[0, `transform:translate(${n(cx)}px,-90px) rotate(0deg);opacity:0`], [t - 0.62, `transform:translate(${n(cx)}px,-90px) rotate(0deg);opacity:1`, 0.01], [t - 0.6, `transform:translate(${n(cx)}px,${G - 66}px) rotate(${rx * 60}deg);opacity:1`, 0.6], [t + 0.05, `transform:translate(${n(cx + rx * 60)}px,${G - 150}px) rotate(${rx * 120}deg);opacity:1`, 0.22], [t + 0.28, `transform:translate(${n(cx + rx * 130)}px,${G + 170}px) rotate(${rx * 260}deg);opacity:1`, 0.42], [t + 0.72, `transform:translate(${n(cx)}px,-90px);opacity:0`, 0.01]], { ease: 'cubic-bezier(.5,.05,.8,.6)' })}"><path d="M-58-18L-30-56 22-60 58-24 52 26 14 56-36 48-62 14z" fill="#8C8A94" stroke="${OFF}" stroke-width="6" stroke-linejoin="round"/><path d="M-28-22L-6-8-14 18M22-30l10 20" fill="none" stroke="${OFF}" stroke-width="5"/></g>`);
  });
  spec.caps.forEach(([a, b, str], j) => {
    const last = j === spec.caps.length - 1, cues = a === 0 ? [[0, 'opacity:1'], [b, 'opacity:0', 0.05]] : [[0, 'opacity:0'], [a, 'opacity:1', 0.05], ...(b < T ? [[b, 'opacity:0', 0.05]] : [])];
    d.add(`<g opacity="${last ? 1 : 0}" class="${d.track(cues)}">`);
    let s = 60; while (d.measure('say', str, s) > W - 2 * M) s -= 2;
    d.text('say', str, M, 512, s, { fill: PALE });
    d.add('</g>');
  });
  const svg = d.render({ title: 'Madhavan P', desc: spec.desc });
  return spec.once ? svg.replace(new RegExp(` ${T}s linear infinite`, 'g'), ` ${T}s linear forwards`) : svg;
}

// Shown until a visitor makes the first throw: H is hit, V takes over, then the reverse.
export const demo = () => crowd({
  T: 25, up: Array(9).fill(true),
  crown: [[0, 3], [3, -1], [7, 5], [14.5, -1], [17.5, 3]],
  life: [[3, 3, false], [9, 3, true], [14.5, 5, false], [19.5, 5, true]],
  dark: [[0, false], [3.05, true], [7.1, false], [14.55, true], [17.6, false]],
  rocks: [[3, 3], [14.5, 5]], hops: [5.4, 16.2, 21.4],
  caps: [[0, 2.4, 'Hi, we are Madhavan. H wears the crown.'], [2.4, 3.8, 'Uh oh.'], [3.8, 5.3, 'No king! Lights out.'], [5.3, 7, 'Quick, everybody vote.'], [7, 9, 'V is the new king.'], [9, 11.4, 'And H gets back up.'], [11.4, 14, 'My database survives crashes just like this.'], [14, 17.5, 'Again!'], [17.5, 19.8, 'Ha. Still here.'], [19.8, 25, 'Your turn. Pick a letter below.']],
  desc: 'The nine letters of MADHAVAN P are characters with eyes and legs. H wears a crown. A rock flattens H and the lights go out. The other letters vote, V gets the crown and the lights come back. H gets up again. Then it happens to V. This is how the RaftKV database survives a crash.',
});

// ------------------------------------------------ the climb, up to the website
export const SITE = 'https://madhavan20906.github.io/Portfolio/';
export const CLIMB = [ // big text, small text, link, tile label, tile colour
  ['200+', 'solved on HackerRank', `${SITE}#recognition`, 'HackerRank', 6], ['500+', 'solved on SkillRack', `${SITE}#recognition`, 'SkillRack', 2], ['900+', 'solved on LeetCode', 'https://leetcode.com/Madhavan2006', 'LeetCode', 1], ['2,500+', 'solved on CodeChef', `${SITE}#recognition`, 'CodeChef', 0],
  ['KNIGHT', 'on LeetCode, peak rating 1914', 'https://leetcode.com/Madhavan2006', 'LeetCode', 3], ['AWARD', 'OneAquaHealth IEEE hackathon', 'https://devpost.com/software/aquasentinel-one-health-water-intelligence', 'Devpost', 4],
];
export function climb() {
  const W = 1200, H = 680, step = 262, K = CLIMB.length, each = 1.75, T = 1.2 + (K + 1) * each + 4.2, d = new Doc(W, H, T), size = 150, baseY = 560;
  const topOf = (k) => baseY - k * step, bands = [6, 1, 3, 0]; // sky colours on the way up, then space
  const jump = (k) => 0.9 + (k - 1) * each; // when the jump to platform k starts
  const cam = (k) => (k ? k * step - (k === K + 1 ? -40 : 40) : 0), side = (k) => (k === 0 ? 552 : k === K + 1 ? 640 : k % 2 ? 400 : 700);
  const camCues = [[0, 'transform:translateY(0)']]; for (let k = 1; k <= K + 1; k++) camCues.push([jump(k) + 0.1, `transform:translateY(${cam(k)}px)`, 0.7]);
  camCues.push([T - 0.35, 'transform:translateY(0)', 0.3]);
  d.add(`<rect width="${W}" height="${H}" fill="${OFF}"/><g transform="translate(0 ${cam(K + 1)})" class="${d.track(camCues, { ease: 'cubic-bezier(.4,0,.3,1)' })}">`);
  const bh = (K * step + 60) / bands.length;
  bands.forEach((c, i) => d.add(`<rect y="${n(H - (i + 1) * bh)}" width="${W}" height="${n(bh + 1)}" fill="${LETTERS[c]}"/>`));
  const space = H - bands.length * bh;
  let seed = 5, stars = ''; for (let i = 0; i < 70; i++) { seed = (seed * 16807) % 2147483647; const sx = seed % W; seed = (seed * 16807) % 2147483647; const sy = seed % 760; const q = 3 + (seed % 4); stars += `M${sx} ${n(space - 760 + sy)}h${q}v${q}h-${q}z`; }
  d.add(`<path d="${stars}" fill="${PALE}"/><rect y="${baseY}" width="${W}" height="140" fill="${OFF}"/>`);
  d.text('say', 'Climbing…', 44, baseY + 74, 50, { fill: PALE });
  CLIMB.forEach(([big, small], j) => {
    const k = j + 1, y = topOf(k), left = k % 2 === 1, w = 520, x = left ? 0 : W - w, dark = y < space + 40, c = dark ? LETTERS[[5, 4, 2][j % 3]] : OFF, ink = dark ? OFF : LETTERS[bands[Math.min(3, Math.floor((H - y) / bh))]];
    d.add(`<g class="${d.track([[0, 'transform:none'], [jump(k) + 0.62, 'transform:translateY(12px)', 0.06], [jump(k) + 0.7, 'transform:none', 0.2]])}"><rect x="${x}" y="${y}" width="${w}" height="150" fill="${c}"/>`);
    d.text('poster', big, x + 26, y + 86, 92, { fill: ink });
    d.text('say', small, x + 28, y + 130, 38, { fill: ink, max: w - 34 });
    d.add('</g>');
  });
  // The roof and the door.
  const ry = topOf(K + 1), dx = 800, enter = jump(K + 1) + 1.1;
  d.add(`<rect x="0" y="${ry}" width="${W}" height="16" fill="${PALE}"/>`);
  d.text('poster', 'MY WEBSITE', 44, ry - 206, 150, { fill: PALE, max: 720 });
  d.text('say', 'madhavan20906.github.io/Portfolio', 48, ry - 142, 46, { fill: PALE });
  const glow = d.track(LETTERS.map((c, i) => [i * 0.4, `fill:${c}`, i ? 0.08 : 0]), { T: 3.6 });
  d.add(`<rect x="${dx - 14}" y="${ry - 294}" width="228" height="294" fill="${PALE}"/><rect x="${dx}" y="${ry - 280}" width="200" height="280" fill="${LETTERS[4]}" class="${glow}"/>`);
  const m = runner(d, size, OFF), mw = runner(d, size, PALE, { eye: OFF });
  // One runner for the bright sky, one for space, so it never disappears.
  const pos = [[0, `transform:translate(${side(0)}px,${topOf(0)}px)`]];
  for (let k = 1; k <= K + 1; k++) { const t = jump(k), b = side(k), mid = 552; pos.push([t, `transform:translate(${mid}px,${topOf(k) - 96}px)`, 0.36], [t + 0.37, `transform:translate(${b}px,${topOf(k)}px)`, 0.26]); }
  pos.push([enter, `transform:translate(${dx + 58}px,${ry}px)`, 0.9], [T - 0.34, `transform:translate(${side(0)}px,${topOf(0)}px)`, 0.01]);
  const swap = CLIMB.findIndex((_, j) => topOf(j + 1) < space + 40) + 1 || K + 1, st = jump(swap) + 0.2;
  const fade = (on) => d.track([[0, `opacity:${on ? 1 : 0}`], [st, `opacity:${on ? 0 : 1}`, 0.1], ...(on ? [] : [[enter + 0.95, 'opacity:0', 0.25]]), [T - 0.3, `opacity:${on ? 1 : 0}`, 0.02]]);
  d.add(`<g class="${d.track(pos, { ease: 'ease-in-out' })}" transform="translate(${side(K + 1)} ${ry})"><g opacity="0" class="${fade(true)}">${m.svg}</g><g class="${fade(false)}">${mw.svg}</g></g>`);
  d.add(`<g opacity="1" class="${d.track([[0, 'opacity:0'], [enter + 1.2, 'opacity:1', 0.05], [T - 0.36, 'opacity:0', 0.03]])}">`);
  d.text('say', 'Come in', dx + 100, ry - 120, 54, { anchor: 'middle' });
  d.add('</g></g>');
  return d.render({ title: 'The climb', desc: `The M climbs platforms made of achievements: ${CLIMB.map((q) => q.slice(0, 2).join(' ')).join(', ')}. At the top, in space, it walks through a glowing door marked My website, madhavan20906.github.io/Portfolio.` });
}
// GitHub gives one link per image, so each milestone also gets its own linked tile under the climb.
// It runs on the climb's clock and lights up when the M lands on that platform.
export function climbTile(j) {
  const [big, , , label, tone] = CLIMB[j], W = 360, H = 270, K = CLIMB.length, each = 1.75, T = 1.2 + (K + 1) * each + 4.2, land = 0.9 + j * each + 0.62, end = T - 0.35;
  const d = new Doc(W, H, T), c = LETTERS[tone], flip = (prop, on, off) => d.track([[0, `${prop}:${off}`], [land, `${prop}:${on}`, 0.08], [end, `${prop}:${off}`, 0.1]]), ink = flip('fill', OFF, c);
  d.add(`<rect width="${W}" height="${H}" fill="${c}" class="${flip('fill', c, OFF)}"/>`);
  d.text('poster', big, 24, 128, 104, { fill: OFF, cls: ink, max: W - 40 });
  d.text('say', label, 26, 222, 48, { fill: OFF, cls: ink, max: 236 });
  d.add(`<path d="M288 178h42v42M330 178l-48 48" fill="none" stroke-width="11" stroke="${OFF}" class="${flip('stroke', OFF, c)}"/>`);
  return d.render({ title: `${big}, ${label}`, desc: `A milestone tile that lights up when the climbing M lands on it. ${CLIMB[j].slice(0, 2).join(' ')}.` });
}
/** The README block: the climb, then one linked tile per milestone. */
export const climbBlock = () => `<p align="center"><a href="${SITE}"><img src="assets/show/climb.svg" width="100%" alt="The M climbs my achievements: 200+ problems on HackerRank, 500+ on SkillRack, 900+ on LeetCode, 2,500+ on CodeChef, LeetCode Knight with a peak rating of 1914, and an award at the OneAquaHealth IEEE hackathon. At the top is a door to my website."></a></p>\n\n<p align="center">${CLIMB.map(([big, small, url], j) => `<a href="${url}"><img src="assets/show/climb-${j + 1}.svg" width="16.3%" align="top" alt="${big} ${small}"></a>`).join('')}</p>`;
