// Regenerates the live lab feed + contribution terrain from the GitHub API and
// cache-busts their URLs in README.md. Run by .github/workflows/live-lab.yml.
// Nothing is typed by hand: every value comes from the API. Only public repos
// are shown. On any API problem it exits non-zero and leaves the old files.
import fs from 'node:fs';
import path from 'node:path';
import { Doc, panel, tokens, root, draws, drawable, fmtDate } from './lib/svg.mjs';

const LOGIN = 'Madhavan20906';
const SKIP = new Set([LOGIN, `${LOGIN}.github.io`].map((s) => s.toLowerCase()));
const out = path.join(root, 'assets/build/live');
const token = process.env.GITHUB_TOKEN;
if (!token) { console.error('GITHUB_TOKEN is required'); process.exit(1); }

const now = new Date();
const weekAgo = new Date(now - 7 * 864e5);
const query = `query($login:String!,$from:DateTime!,$to:DateTime!){user(login:$login){
  contributionsCollection{contributionCalendar{weeks{firstDay contributionDays{contributionCount}}}}
  week:contributionsCollection(from:$from,to:$to){commitContributionsByRepository(maxRepositories:25){repository{name isPrivate primaryLanguage{name}}contributions{totalCount}}}
  repositories(first:60,privacy:PUBLIC,ownerAffiliations:OWNER,isFork:false,orderBy:{field:PUSHED_AT,direction:DESC}){nodes{name description pushedAt createdAt primaryLanguage{name}}}}}`;
const res = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: { authorization: `bearer ${token}`, 'content-type': 'application/json', 'user-agent': 'living-lab' },
  body: JSON.stringify({ query, variables: { login: LOGIN, from: weekAgo.toISOString(), to: now.toISOString() } }),
});
const json = await res.json().catch(() => ({}));
const user = json.data?.user;
if (!res.ok || !user) { console.error('GitHub API failed:', res.status, JSON.stringify(json.errors || json).slice(0, 400)); process.exit(1); }

// ---- shape the data (public only)
const repos = user.repositories.nodes.filter((r) => !SKIP.has(r.name.toLowerCase()));
const clean = (s) => drawable((s || '').replace(/\*\*|__|`/g, ''));
const nowRepo = repos[0];
const touched = user.week.commitContributionsByRepository.filter((c) => !c.repository.isPrivate && !SKIP.has(c.repository.name.toLowerCase()));
const byLang = {};
touched.forEach((c) => { const l = c.repository.primaryLanguage?.name || 'Other'; byLang[l] = (byLang[l] || 0) + c.contributions.totalCount; });
const weeks = user.contributionsCollection.contributionCalendar.weeks.slice(-52).map((w) => ({ day: w.firstDay, n: w.contributionDays.reduce((a, d) => a + d.contributionCount, 0) }));
if (!nowRepo || weeks.length < 40) { console.error('Unexpected empty data; keeping previous panels.'); process.exit(1); }
const data = {
  now: { name: nowRepo.name, desc: clean(nowRepo.description), lang: nowRepo.primaryLanguage?.name || '', pushed: fmtDate(nowRepo.pushedAt) },
  week: { commits: touched.reduce((a, c) => a + c.contributions.totalCount, 0), repos: touched.length, langs: Object.entries(byLang).sort((a, b) => b[1] - a[1]) },
  shipped: [...repos].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3).map((r) => ({ name: r.name, created: fmtDate(r.createdAt) })),
  weeks,
};

// Only rewrite when the data changed, so the repo isn't spammed with commits.
const dataFile = path.join(out, 'data.json');
const prev = fs.existsSync(dataFile) ? JSON.parse(fs.readFileSync(dataFile, 'utf8')) : null;
if (prev && JSON.stringify(prev.data) === JSON.stringify(data) && !process.argv.includes('--force')) { console.log('no change in data'); process.exit(0); }
const stamp = `${now.toISOString().slice(0, 13)}:00 UTC`.replace('T', ' ');

// ---- live feed
function feed(c) {
  const d = new Doc(232);
  panel(d, c);
  d.add(`<circle class="live" cx="44" cy="40" r="4" fill="${c.verified}"/>`);
  d.anim('live', 2.6, [[0, 'opacity:1'], [50, 'opacity:.35'], [100, 'opacity:1']], { timing: 'ease-in-out' });
  d.text('mono', 'LIVE LAB FEED', 56, 44, 12, c.ink);
  d.text('mono', `UPDATED ${stamp}`, 800, 44, 11, c.muted, { anchor: 'end' });
  d.add(`<path d="M40 58H800" stroke="${c.rule}"/><path d="M424 74V212M626 74V212" stroke="${c.rule}"/>`);
  // Scope-trace sweep.
  d.add(`<path class="sw" d="M0 60V214" stroke="${c.accent}" stroke-width="1" opacity="0"/>`);
  d.anim('sw', 6, [[0, 'transform:translateX(40px);opacity:0'], [8, 'transform:translateX(80px);opacity:.35'], [92, 'transform:translateX(760px);opacity:.35'], [100, 'transform:translateX(800px);opacity:0']], { delay: 1 });
  const ink = (cls, delay) => d.anim(cls, 0.6, [[0, 'opacity:0'], [100, 'opacity:1']], { delay, iter: 1, timing: 'ease-out' });

  d.text('mono', 'NOW BUILDING', 40, 88, 11, c.accent);
  d.text('display', d.fit('display', data.now.name, 30, 360), 40, 124, 30, c.ink, { cls: 'i1' }); ink('i1', 0.2);
  if (data.now.desc) d.para('text', data.now.desc, 40, 152, 15, 20, c.ink, 360, 2, true);
  d.text('mono', [data.now.lang, `PUSHED ${data.now.pushed}`].filter(Boolean).join(' · ').toUpperCase(), 40, 206, 11, c.muted);

  d.text('mono', 'THIS WEEK', 446, 88, 11, c.accent);
  const nw = d.text('display', String(data.week.commits), 446, 136, 44, c.ink, { cls: 'i2' }); ink('i2', 0.4);
  d.text('mono', data.week.commits === 1 ? 'COMMIT' : 'COMMITS', 456 + nw, 136, 11, c.muted);
  d.text('mono', `${data.week.repos} PUBLIC REPO${data.week.repos === 1 ? '' : 'S'}`, 446, 162, 11, c.ink);
  // Language split as a hairline bar.
  const total = data.week.langs.reduce((a, [, v]) => a + v, 0), shades = [c.accent, c.ink, c.muted, c.rule];
  let x = 446;
  if (total) data.week.langs.forEach(([, v], i) => { const w = (v / total) * 160; d.add(`<rect x="${x.toFixed(1)}" y="178" width="${Math.max(0, w - 2).toFixed(1)}" height="5" rx="2.5" fill="${shades[Math.min(i, 3)]}"/>`); x += w; });
  else d.add(`<rect x="446" y="178" width="160" height="5" rx="2.5" fill="${c.rule}"/>`);
  const top = data.week.langs.slice(0, 2).map(([l, v]) => `${l.toUpperCase()} ${Math.round((v / total) * 100)}%`).join(' · ');
  d.text('mono', d.fit('mono', top || 'QUIET WEEK', 10, 166), 446, 204, 10, c.muted);

  d.text('mono', 'SHIPPING LOG', 646, 88, 11, c.accent);
  data.shipped.forEach((r, i) => {
    d.text('mono', r.created, 646, 112 + i * 34, 10, c.muted);
    d.text('text', d.fit('text', r.name, 15, 154), 646, 130 + i * 34, 15, c.ink, { cls: `s${i}` }); ink(`s${i}`, 0.6 + i * 0.15);
  });
  return d.render({ title: 'Live lab feed', desc: `Updated ${stamp}. Now building: ${data.now.name}${data.now.desc ? ` — ${data.now.desc}` : ''}. This week: ${data.week.commits} commits across ${data.week.repos} public repos. Recently shipped: ${data.shipped.map((r) => `${r.name} (${r.created})`).join(', ')}.` });
}

// ---- contribution terrain
function terrain(c) {
  const d = new Doc(184);
  panel(d, c);
  const x0 = 40, x1 = 800, base = 140, hmax = 84, max = Math.max(1, ...weeks.map((w) => w.n));
  const pts = weeks.map((w, i) => [x0 + (i / (weeks.length - 1)) * (x1 - x0), base - Math.sqrt(w.n / max) * hmax]);
  d.text('mono', '52 WEEKS OF BUILDING', 40, 36, 11, c.ink);
  d.add(pts.map(([x, y]) => `<path d="M${x.toFixed(1)} ${base}V${y.toFixed(1)}" stroke="${c.muted}" stroke-width="1" opacity=".35"/>`).join(''));
  // Catmull-Rom → Bézier ridge.
  let ridge = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
    const f = (a, b, cc, k) => (b[k] + (cc[k] - a[k]) / 6).toFixed(1), g = (a, b, cc, k) => (b[k] - (cc[k] - a[k]) / 6).toFixed(1);
    ridge += `C${f(p0, p1, p2, 0)} ${Math.min(base, f(p0, p1, p2, 1))} ${g(p1, p2, p3, 0)} ${Math.min(base, g(p1, p2, p3, 1))} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  d.add(`<path d="${ridge}L${x1} ${base}L${x0} ${base}Z" fill="${c.ink}" opacity=".05"/>`);
  d.add(`<path class="rd" pathLength="1" stroke-dasharray="1" d="${ridge}" fill="none" stroke="${c.ink}" stroke-width="1.6" stroke-linejoin="round"/>`);
  d.anim('rd', 1.6, [[0, 'stroke-dashoffset:1'], [100, 'stroke-dashoffset:0']], { delay: 0.2, iter: 1, timing: 'ease-out' });
  d.add(`<path class="hl" pathLength="1" stroke-dasharray=".05 1" d="${ridge}" fill="none" stroke="${c.accent}" stroke-width="2.4" stroke-linecap="round" opacity="0"/>`);
  d.anim('hl', 10, [[0, 'stroke-dashoffset:.05;opacity:0'], [4, 'opacity:.8'], [60, 'stroke-dashoffset:-1;opacity:.8'], [64, 'stroke-dashoffset:-1;opacity:0'], [100, 'stroke-dashoffset:-1;opacity:0']], { delay: 2 });
  d.add(`<path d="M${x0} ${base}H${x1}" stroke="${c.rule}"/>`);
  // Month ticks where a new month starts.
  let lastM = -1, lastX = -99;
  weeks.forEach((w, i) => {
    const m = new Date(`${w.day}T00:00:00Z`).getUTCMonth();
    if (m !== lastM && pts[i][0] - lastX > 40 && pts[i][0] < x1 - 20) { d.text('mono', 'JANFEBMARAPRMAYJUNJULAUGSEPOCTNOVDEC'.slice(m * 3, m * 3 + 3), pts[i][0], 160, 10, c.muted); lastX = pts[i][0]; }
    lastM = m;
  });
  const peak = weeks.reduce((b, w, i) => (w.n > weeks[b].n ? i : b), 0), [px, py] = pts[peak];
  d.add(`<path d="M${px.toFixed(1)} ${py.toFixed(1)}V${(py - 14).toFixed(1)}" stroke="${c.accent}" stroke-width="1.5"/><circle cx="${px.toFixed(1)}" cy="${(py - 17).toFixed(1)}" r="3.5" fill="${c.accent}"/>`);
  const pl = `PEAK · WEEK OF ${data.weeks[peak].day}`;
  d.text('mono', pl, Math.min(Math.max(px, 40 + d.measure('mono', pl, 10) / 2), 800 - d.measure('mono', pl, 10) / 2), Math.max(20, py - 26), 10, c.accent, { anchor: 'middle' });
  return d.render({ title: '52 weeks of building', desc: `Contribution terrain for the last 52 weeks, drawn as a ridge line; the busiest week began ${data.weeks[peak].day}.` });
}

fs.mkdirSync(out, { recursive: true });
for (const theme of ['light', 'dark']) {
  fs.writeFileSync(path.join(out, `feed-${theme}.svg`), feed(tokens[theme]));
  fs.writeFileSync(path.join(out, `terrain-${theme}.svg`), terrain(tokens[theme]));
}
fs.writeFileSync(dataFile, `${JSON.stringify({ stamp, data }, null, 1)}\n`);

// Cache-bust: GitHub caches images by URL, so bump ?v= inside the LIVE markers.
const readme = path.join(root, 'README.md');
const v = now.toISOString().replace(/\D/g, '').slice(0, 12);
const md = fs.readFileSync(readme, 'utf8');
const next = md.replace(/(<!-- LIVE:START[^>]*-->)([\s\S]*?)(<!-- LIVE:END -->)/, (_, a, body, b) => a + body.replace(/(assets\/build\/live\/[\w-]+\.svg)(\?v=\d+)?/g, `$1?v=${v}`) + b);
if (next === md && !md.includes('LIVE:START')) { console.error('README is missing LIVE markers'); process.exit(1); }
fs.writeFileSync(readme, next);
console.log(`live panels updated (${stamp}): now=${data.now.name}, week=${data.week.commits} commits/${data.week.repos} repos`);
