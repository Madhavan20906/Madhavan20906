// Draws the live board from game/state.json: the screen, the nine letter keys and
// the GAME section of README.md. Run by .github/workflows/game.yml after each move.
// The state is written only by the referee; names in it match [A-Za-z0-9-].
import fs from 'node:fs';
import path from 'node:path';
import { Doc, FONTS, OFF, PALE, LETTERS, root, n } from './lib/svg.mjs';

const REPO = 'https://github.com/Madhavan20906/Madhavan20906';
const PLAY = 'https://madhavan20906.github.io/Madhavan20906/blackout/';
const s = JSON.parse(fs.readFileSync(path.join(root, 'game/state.json'), 'utf8'));
s.log ??= []; s.scores ??= [];
const out = path.join(root, 'assets/live');
const L = [...'MADHAVANP'], W = 1200, M = 48, last = s.last;
const short = (w) => (w.length > 16 ? `${w.slice(0, 15)}…` : w);

function screen() {
  // Until somebody has played, the screen runs the demo.
  if (!last) return fs.readFileSync(path.join(root, 'assets/show/hero.svg'), 'utf8');
  const T = 13, hit = 2.6, d = new Doc(W, 446, T), i0 = last.node - 1, kill = last.did === 'kill';
  const led = kill && last.leaderBefore === last.node && !last.darkAfter;
  const lit = led ? hit + 3 : hit + 1.4;           // when the lights come back
  const g0 = last.darkBefore, g1 = last.darkAfter;
  // Ground colour over time: [t, dark?]
  const g = [[0, g0]];
  if (g1 !== g0) g.push([g1 ? hit : lit, g1]);
  else if (led) g.push([hit, true], [lit, false]);
  // The leader's colour fills the panel. In the dark every letter glows in its own.
  const before = LETTERS[(last.leaderBefore || last.leaderAfter || 4) - 1], after = LETTERS[(last.leaderAfter || last.leaderBefore || 4) - 1];
  if (!led && g0 === g1 && before !== after) g.push([lit, g1]); // a quiet change of leader
  const litAt = (t) => (t < (led || g0 !== g1 || before !== after ? lit : hit) ? before : after);
  const ik = (k) => (k ? PALE : OFF), ground = d.track(g.map(([t, k]) => [t, `fill:${k ? OFF : litAt(t)}`])), ink = d.track(g.map(([t, k]) => [t, `fill:${ik(k)}`])), line = d.track(g.map(([t, k]) => [t, `stroke:${ik(k)}`]));
  const darkAt = (t) => g.filter(([x]) => x <= t).at(-1)[1];
  d.add(`<rect width="${W}" height="446" fill="${g1 ? OFF : after}" class="${ground}"/>`);
  const f = FONTS.poster, sp = 0.13, gap = 0.018, adv = L.map((ch) => f.getAdvanceWidth(ch, 1));
  const size = (W - 2 * M) / (adv.reduce((a, b) => a + b, 0) + gap * 8 + sp), capH = (f.charToGlyph('H').getMetrics().yMax / f.unitsPerEm) * size, top = 52, base = top + capH;
  d.add(`<path d="M${M} ${n(base + 40)}H${W - M}" stroke-width="3" stroke="${ik(g1)}" class="${line}"/>`);
  let x = M;
  L.forEach((ch, i) => {
    if (i === 8) x += sp * size;
    const w = adv[i] * size, p = f.getPath(ch, x, base, size).toPathData(1), me = i === i0;
    const alive0 = last.before[i], alive1 = me ? !kill : alive0;
    const at = (t) => (me && t >= (kill ? hit : hit + 0.5) ? alive1 : alive0);
    const leads = (t) => i + 1 === (t < hit ? last.leaderBefore : led || g0 !== g1 ? (t >= lit ? last.leaderAfter : 0) : last.leaderAfter);
    const times = [...new Set([0, hit, ...(kill ? [] : [hit + 0.5]), ...g.map(([t]) => t), lit])].sort((a, b) => a - b);
    const look = (t) => { const dk = darkAt(t), k = dk ? LETTERS[i] : OFF; return leads(t) && at(t) ? [litAt(t), litAt(t)] : at(t) ? [k, k] : ['transparent', k]; };
    const end = look(T);
    const blk = times.map((t) => [t, `fill:${ik(darkAt(t))};opacity:${leads(t) && at(t) ? 1 : 0}`]);
    d.add(`<rect x="${n(x - 5)}" y="${top - 20}" width="${n(w + 10)}" height="${n(capH + 40)}" fill="${ik(g1)}" opacity="${leads(T) && at(T) ? 1 : 0}" class="${d.track(blk)}"/>`);
    // A living letter hops when it votes.
    const votes = (led || (g0 && !g1)) && alive1;
    const t0 = (led ? hit + 1.5 : hit + 0.7) + ((i * 5) % 9) * 0.1;
    if (votes) d.add(`<g class="${d.track([[0, 'transform:none'], [t0, 'transform:translateY(-16px)', 0.09], [t0 + 0.14, 'transform:none', 0.16]])}">`);
    d.add(`<path d="${p}" fill="${end[0] === 'transparent' ? 'none' : end[0]}" stroke="${end[1]}" stroke-width="3" stroke-linejoin="round" class="${d.track(times.map((t) => { const [a, b] = look(t); return [t, `fill:${a};stroke:${b}`]; }))}"/>`);
    if (votes) d.add('</g>');
    if (me && kill) { // the body falls out of frame, the outline stays
      const fall = d.track([[0, 'transform:none;opacity:0'], [hit, 'transform:none;opacity:1', 0.01], [hit + 0.02, 'transform:translate(-30px,620px) rotate(-26deg);opacity:1', 0.6], [hit + 0.7, 'transform:translate(-30px,620px);opacity:0', 0.01]], { ease: 'cubic-bezier(.6,0,.9,.5)' });
      d.add(`<g class="${fall}" opacity="0" style="transform-origin:${n(x + w / 2)}px ${n(base)}px"><path d="${p}" fill="${g1 || led ? LETTERS[i] : OFF}"/></g>`);
    }
    x += w + gap * size;
  });
  const who = short(last.who), c = `${L[i0]}${last.node}`, now = s.up.filter(Boolean).length;
  const caps = [[0, hit, kill ? `${who} aims at ${c}.` : `${who} reaches for ${c}.`]];
  if (kill && g1) caps.push([hit, 6, 'That was the fifth one. No majority.'], [6, T, `${now} of 9 left. Bring one back, please.`]);
  else if (led) caps.push([hit, hit + 1.5, 'The leader is dead.'], [hit + 1.5, lit, 'Vote.'], [lit, 9.4, `${L[last.leaderAfter - 1]}${last.leaderAfter} took over. Downtime: ${last.ms} ms, for real.`], [9.4, T, 'Your turn. Press a letter below.']);
  else if (kill) caps.push([hit, 7, 'Not the leader. Nobody even noticed.'], [7, T, `${now - 4} more and I go dark. Your turn.`]);
  else if (g0 && !g1) caps.push([hit, lit, 'That makes five.'], [lit, 9, `Lights on. ${who} saved my profile.`], [9, T, 'Your turn. Press a letter below.']);
  else if (g1) caps.push([hit, T, `Up again. ${5 - now} more and the lights come on.`]);
  else caps.push([hit, 7, 'Back from the dead, with nothing missing.'], [7, T, 'Your turn. Press a letter below.']);
  d.captions(caps, M, 398, 54, ink);
  let svg = d.render({ title: 'Madhavan P', desc: `The name MADHAVAN P as nine live nodes. Last move: ${last.who} ${kill ? 'killed' : 'revived'} ${c}. ${g1 ? `Only ${now} of 9 nodes are running, so the cluster is dark.` : `${now} of 9 nodes are running and ${L[s.leader - 1]}${s.leader} leads.`}` });
  // In the dark, play the last move once and stay dark.
  if (g1) svg = svg.replace(/linear infinite/g, 'linear forwards');
  return svg;
}

function keyCap(i) {
  const ON = LETTERS[i], d = new Doc(120, 156, 1.6), up = s.up[i], lead = s.leader === i + 1;
  const press = s.dark ? !up : true;
  // Lit keys are up. Black keys lead. Dashed keys are dead. In the dark, only the dead ones can be pressed.
  const [bg, fg] = s.dark ? (up ? [OFF, ON] : [ON, OFF]) : up ? (lead ? [OFF, ON] : [ON, OFF]) : [OFF, ON];
  const dash = !up && !s.dark ? ' stroke-dasharray="9 7"' : '';
  const blink = s.dark && !up ? ` class="${d.track([[0, 'opacity:1'], [0.8, 'opacity:.45', 0.25], [1.35, 'opacity:1', 0.25]])}"` : '';
  d.add(`<g${blink}><rect x="5" y="5" width="110" height="146" fill="${bg}" stroke="${ON}" stroke-width="4"${dash}/>`);
  if (up || s.dark) d.text('poster', L[i], 60, 104, 104, { anchor: 'middle', fill: fg });
  else d.add(`<path d="${FONTS.poster.getPath(L[i], 60 - FONTS.poster.getAdvanceWidth(L[i], 104) / 2, 104, 104).toPathData(1)}" fill="none" stroke="${ON}" stroke-width="2.5"/>`);
  d.text('say', !up ? 'revive' : s.dark ? 'waiting' : lead ? 'leader' : 'kill', 60, 138, 27, { anchor: 'middle', fill: fg, max: 104 });
  d.add('</g>');
  return [d.render({ title: `${L[i]}${i + 1}`, desc: `${L[i]}, node ${i + 1}: ${up ? (lead ? 'the leader, running' : 'running') : 'dead'}.${press ? ` Press to ${up ? 'kill' : 'revive'} it.` : ''}` }), press];
}

fs.mkdirSync(path.join(out, 'keys'), { recursive: true });
fs.writeFileSync(path.join(out, 'screen.svg'), screen());
const v = `${s.moves}-${s.term}`;
const keys = L.map((ch, i) => {
  const [svg, press] = keyCap(i), did = s.up[i] ? 'kill' : 'revive';
  fs.writeFileSync(path.join(out, 'keys', `${i + 1}.svg`), svg);
  const url = press ? `${REPO}/issues/new?title=${encodeURIComponent(`${did} ${ch} (node ${i + 1})`).replace(/[()]/g, (q) => (q === '(' ? '%28' : '%29'))}&body=${encodeURIComponent(`Press Create to ${did} ${ch}${i + 1}. The referee answers here in about a minute.`)}` : '#readme';
  return `<a href="${url.replace(/&/g, '&amp;')}"><img src="assets/live/keys/${i + 1}.svg?v=${v}" width="10.9%" align="top" alt="${press ? `${did} ${ch}, node ${i + 1}` : `${ch}, node ${i + 1}, waiting for a majority`}"></a>`;
}).join('');

// Tally as big numbers instead of a sentence.
function tallyStrip() {
  const d = new Doc(1200, 190, 1), cells = [[s.kills, 'letters killed'], [s.blackouts, 'blackouts'], [s.kept.length, 'writes promised'], [s.lost, 'writes lost'], [s.fastestMs ? `${s.fastestMs}ms` : '?', 'fastest recovery']];
  const w = 240;
  cells.forEach(([v, l], i) => {
    d.add(`<rect x="${i * w}" width="${w + 1}" height="190" fill="${LETTERS[[3, 5, 4, 1, 0][i]]}"/>`);
    let size = 112; while (d.measure('poster', String(v), size) > w - 36) size -= 4;
    d.text('poster', String(v), i * w + 20, 112, size);
    d.text('say', l, i * w + 21, 160, 31, { max: w - 30 });
  });
  return d.render({ title: 'The tally', desc: cells.map(([v, l]) => `${l}: ${v}`).join(', ') });
}
fs.writeFileSync(path.join(out, 'tally.svg'), tallyStrip());

const up = s.up.filter(Boolean).length;
const rules = s.dark
  ? `**Somebody killed my name.** Press a blinking letter to bring it back.`
  : `**Press a letter.** It is a real database process, and you will really kill it. Kill five and I go dark.`;
const did = (e) => (e.did === 'kill' ? (e.darkAfter ? 'killed the lights with' : e.leaderBefore === e.node ? 'killed the leader,' : 'killed') : e.darkBefore && !e.darkAfter ? 'turned the lights on with' : 'revived');
const log = s.log.slice(0, 5).map((e) => `| ${e.who === 'nobody' ? 'nobody (after an hour)' : `[${e.who}](https://github.com/${e.who})`} | ${did(e)} ${L[e.node - 1]}${e.node} | ${e.darkAfter ? 'refused' : `${e.ms} ms`} |`).join('\n');
const board = s.scores.slice(0, 5).map((e, i) => `| ${i + 1} | [${e.who}](https://github.com/${e.who}) | ${(e.darkMs / 1000).toFixed(1)} s | ${e.kills} |`).join('\n');
const html = (t) => t.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const md = `
<p align="center"><img src="assets/live/screen.svg?v=${v}" width="100%" alt="Madhavan P, written in nine letters that are nine live database nodes. ${s.dark ? 'The cluster is dark.' : `${up} of 9 are running.`} ${last ? `Last move: ${last.who} ${last.did === 'kill' ? 'killed' : 'revived'} ${L[last.node - 1]}${last.node}.` : 'I build systems, then I try to kill them.'}"></p>

<p align="center">${keys}</p>

<p align="center">${html(rules)}</p>

${s.moves ? `<p align="center"><img src="assets/live/tally.svg?v=${v}" width="100%" alt="Letters killed: ${s.kills}. Blackouts: ${s.blackouts}. Writes promised: ${s.kept.length}. Writes lost: ${s.lost}."></p>` : ''}
${log ? `\n<details>\n<summary>Who did it</summary>\n<br>\n\n| Who | What they did | Next write accepted after |\n|---|---|---|\n${log}\n</details>\n` : ''}
<p align="center"><a href="${PLAY}"><img src="assets/show/blackout.svg" width="100%" alt="Play Blackout: 60 seconds, 5 nodes, break my database."></a></p>
${board ? `\n| | Kept my database dark | For | Kills |\n|---|---|---|---|\n${board}\n` : ''}${s.brokenBy?.length ? `\n**Made it lose data with fsync on:** ${s.brokenBy.join(', ')}. I owe them a bug fix.\n` : ''}`;
const file = path.join(root, 'README.md'), old = fs.readFileSync(file, 'utf8');
const next = old.replace(/(<!-- GAME:START[^>]*-->)[\s\S]*?(<!-- GAME:END -->)/, (_, a, b) => `${a}\n${md}\n${b}`);
if (!old.includes('GAME:START') || !old.includes('GAME:END')) { console.error('README is missing GAME markers'); process.exit(1); }
fs.writeFileSync(file, next);
console.log(`board drawn: ${up}/9 up, leader ${s.leader || 'none'}, ${s.moves} moves`);
