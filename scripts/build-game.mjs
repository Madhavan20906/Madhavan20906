// Draws the live board from game/state.json: the screen, the nine letter keys and
// the GAME section of README.md. Run by .github/workflows/game.yml after each move.
// The state is written only by the referee; names in it match [A-Za-z0-9-].
import fs from 'node:fs';
import path from 'node:path';
import { Doc, FONTS, OFF, LETTERS, root } from './lib/svg.mjs';
import { crowd, demo } from './lib/arcade.mjs';

const REPO = 'https://github.com/Madhavan20906/Madhavan20906';
const s = JSON.parse(fs.readFileSync(path.join(root, 'game/state.json'), 'utf8'));
s.log ??= []; s.scores ??= [];
const out = path.join(root, 'assets/live');
const L = [...'MADHAVANP'], last = s.last;
const short = (w) => (w.length > 16 ? `${w.slice(0, 15)}…` : w);

// "H", or "the second A": what a visitor would call a letter.
const say = (k) => (L[k - 1] === 'A' ? `the ${{ 2: 'first', 5: 'second', 7: 'third' }[k]} A` : L[k - 1]);
const Say = (k) => say(k).replace(/^t/, 'T');

function screen() {
  // Until somebody has played, the letters run the demo.
  if (!last) return demo();
  const kill = last.did === 'kill', i = last.node - 1, hit = 2.6, who = short(last.who), now = s.up.filter(Boolean).length, dead = 9 - now;
  const king0 = last.leaderBefore - 1, king1 = last.leaderAfter - 1, wasKing = kill && king0 === i, lost = !last.darkBefore && last.darkAfter, lit = last.darkBefore && !last.darkAfter;
  const spec = { T: 13, once: last.darkAfter, up: last.before, crown: [[0, king0]], life: [[kill ? hit : hit + 0.2, i, !kill]], dark: [[0, last.darkBefore]], rocks: kill ? [[hit, i]] : [], hops: [], caps: [[0, hit - 0.4, kill ? `${who} throws a rock at ${say(last.node)}.` : `${who} helps ${say(last.node)} up.`]] };
  if (lost) { spec.crown.push([hit, -1]); spec.dark.push([hit + 0.05, true]); spec.caps.push([hit - 0.4, 6.4, 'Five down. Not enough left to vote.'], [6.4, 13, 'Lights out. Help one of us up, please?']); }
  else if (wasKing) { spec.crown.push([hit, -1], [6.4, king1]); spec.dark.push([hit + 0.05, true], [6.5, false]); spec.hops = [4.6, 9.6]; spec.caps.push([hit - 0.4, 4.5, 'The king is down!'], [4.5, 6.4, 'Quick, everybody vote.'], [6.4, 9.4, `${Say(last.leaderAfter)} is king. It really took ${last.ms} ms.`], [9.4, 13, 'Your turn. Pick a letter below.']); }
  else if (kill) { spec.hops = [8.2]; spec.caps.push([hit - 0.4, 5.4, 'Not the king, so we just carry on.'], [5.4, 8, `Knock down ${5 - dead} more and it all goes dark.`], [8, 13, 'Your turn. Pick a letter below.']); }
  else if (lit) { spec.crown.push([5.6, king1]); spec.dark.push([5.7, false]); spec.hops = [3.8, 6.4]; spec.caps.push([hit - 0.4, 3.8, 'That makes five of us!'], [3.8, 5.6, 'Quick, everybody vote.'], [5.6, 9.2, `Lights on. ${who} saved my name.`], [9.2, 13, 'Your turn. Pick a letter below.']); }
  else if (last.darkAfter) spec.caps.push([hit - 0.4, 13, `Thank you! ${5 - now} more and the lights come on.`]);
  else { spec.hops = [4]; spec.caps.push([hit - 0.4, 6, `${Say(last.node)} is back, and missed nothing.`], [6, 13, 'Your turn. Pick a letter below.']); }
  if (!wasKing && !lost && !lit && king0 >= 0 && king1 >= 0 && king0 !== king1) spec.crown.push([hit + 1.4, king1]);
  spec.desc = `The name MADHAVAN P as nine characters. Last move: ${last.who} ${kill ? 'knocked out' : 'helped up'} ${say(last.node)}. ${s.dark ? `Only ${now} of 9 are standing, so it is dark.` : `${now} of 9 are standing and ${say(s.leader)} wears the crown.`}`;
  return crowd(spec);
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
  d.text('say', !up ? 'help up' : s.dark ? 'waiting' : lead ? 'king' : 'hit', 60, 138, 27, { anchor: 'middle', fill: fg, max: 104 });
  d.add('</g>');
  return [d.render({ title: `${L[i]}${i + 1}`, desc: `${L[i]}, node ${i + 1}: ${up ? (lead ? 'the king, standing' : 'standing') : 'knocked out'}.${press ? ` Press to ${up ? 'throw a rock at' : 'help up'} it.` : ''}` }), press];
}

fs.mkdirSync(path.join(out, 'keys'), { recursive: true });
fs.writeFileSync(path.join(out, 'screen.svg'), screen());
const v = `${s.moves}-${s.term}`;
const keys = L.map((ch, i) => {
  const [svg, press] = keyCap(i), did = s.up[i] ? 'hit' : 'help up';
  fs.writeFileSync(path.join(out, 'keys', `${i + 1}.svg`), svg);
  const url = press ? `${REPO}/issues/new?title=${encodeURIComponent(`${did} ${ch} (node ${i + 1})`).replace(/[()]/g, (q) => (q === '(' ? '%28' : '%29'))}&body=${encodeURIComponent(`Press Create to ${did} ${ch}. I will answer here in about a minute, and my profile will change for everyone.`)}` : '#readme';
  return `<a href="${url.replace(/&/g, '&amp;')}"><img src="assets/live/keys/${i + 1}.svg?v=${v}" width="10.9%" align="top" alt="${press ? `${did} ${ch}, node ${i + 1}` : `${ch}, node ${i + 1}, waiting for a majority`}"></a>`;
}).join('');

// Tally as big numbers instead of a sentence.
function tallyStrip() {
  const d = new Doc(1200, 190, 1), cells = [[s.kills, 'letters hit'], [s.blackouts, 'blackouts'], [s.kept.length, 'moves saved'], [s.lost, 'moves lost'], [s.fastestMs ? `${s.fastestMs}ms` : '?', 'fastest recovery']];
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
  ? `**Somebody knocked out my name.** Click a blinking letter to help it up.`
  : `**Click a letter to throw a rock at it.** It falls for everyone who visits. Knock out five and I go dark.`;
const practice = `<a href="https://madhavan20906.github.io/Madhavan20906/">No account? Throw rocks here instead</a>`;
const did = (e) => (e.did === 'kill' ? (e.darkAfter ? 'turned the lights out by hitting' : e.leaderBefore === e.node ? 'took down the king,' : 'hit') : e.darkBefore && !e.darkAfter ? 'turned the lights on by helping up' : 'helped up');
const log = s.log.slice(0, 5).map((e) => `| ${e.who === 'nobody' ? 'nobody (after an hour)' : `[${e.who}](https://github.com/${e.who})`} | ${did(e)} ${say(e.node)} | ${e.darkAfter ? 'not yet' : `${e.ms} ms`} |`).join('\n');
const board = s.scores.slice(0, 5).map((e, i) => `| ${i + 1} | [${e.who}](https://github.com/${e.who}) | ${(e.darkMs / 1000).toFixed(1)} s | ${e.kills} |`).join('\n');
const html = (t) => t.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const md = `
<p align="center"><img src="assets/live/screen.svg?v=${v}" width="100%" alt="Madhavan P, written as nine letter characters. One wears a crown. ${s.dark ? 'It is dark: too many letters are knocked out.' : `${up} of 9 are standing.`} Pick a letter below to throw a rock at it."></p>

<p align="center">${keys}</p>

<p align="center">${html(rules)}<br>${practice}</p>

${s.moves ? `<p align="center"><img src="assets/live/tally.svg?v=${v}" width="100%" alt="Letters hit: ${s.kills}. Blackouts: ${s.blackouts}. Moves saved: ${s.kept.length}. Moves lost: ${s.lost}."></p>` : ''}
${log ? `\n<details>\n<summary>Who did it</summary>\n<br>\n\n| Who | What they did | Back to work after |\n|---|---|---|\n${log}\n</details>\n` : ''}
${board ? `\n| | Kept my database dark | For | Kills |\n|---|---|---|---|\n${board}\n` : ''}${s.brokenBy?.length ? `\n**Made it lose data with fsync on:** ${s.brokenBy.join(', ')}. I owe them a bug fix.\n` : ''}`;
const file = path.join(root, 'README.md'), old = fs.readFileSync(file, 'utf8');
const next = old.replace(/(<!-- GAME:START[^>]*-->)[\s\S]*?(<!-- GAME:END -->)/, (_, a, b) => `${a}\n${md}\n${b}`);
if (!old.includes('GAME:START') || !old.includes('GAME:END')) { console.error('README is missing GAME markers'); process.exit(1); }
fs.writeFileSync(file, next);
console.log(`board drawn: ${up}/9 up, leader ${s.leader || 'none'}, ${s.moves} moves`);
