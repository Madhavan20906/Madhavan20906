// Redraws the 26-week activity panel from the GitHub API and
// cache-busts its URL in README.md. Run by .github/workflows/live-lab.yml.
// Nothing is typed by hand: every value comes from the API. Only public repos
// are shown. On any API problem it exits non-zero and leaves the old files.
import fs from 'node:fs';
import path from 'node:path';
import { Doc, ON, OFF, paint, tokens, root, drawable } from './lib/svg.mjs';

const fmtDate = (iso) => iso.slice(0, 10);

const LOGIN = 'Madhavan20906';
const SKIP = new Set([LOGIN, `${LOGIN}.github.io`].map((s) => s.toLowerCase()));
const out = path.join(root, 'assets/live');
const REDRAW = process.argv.includes('--redraw'); // restyle from data.json, no API call
const token = process.env.GITHUB_TOKEN;
if (!token && !REDRAW) { console.error('GITHUB_TOKEN is required'); process.exit(1); }

const now = new Date();
async function pull() {
  const weekAgo = new Date(now - 7 * 864e5);
  const query = `query($login:String!,$from:DateTime!,$to:DateTime!){user(login:$login){
    contributionsCollection{contributionCalendar{weeks{firstDay contributionDays{contributionCount}}}}
    week:contributionsCollection(from:$from,to:$to){commitContributionsByRepository(maxRepositories:25){repository{name isPrivate primaryLanguage{name}}contributions{totalCount}}}
    repositories(first:60,privacy:PUBLIC,ownerAffiliations:OWNER,isFork:false,orderBy:{field:PUSHED_AT,direction:DESC}){nodes{name description pushedAt createdAt primaryLanguage{name}}}}
  search(type:ISSUE,first:20,query:"type:pr is:public author:Madhavan20906 -user:Madhavan20906 sort:created-desc"){nodes{... on PullRequest{number title state isDraft url repository{name nameWithOwner}}}}}`;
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
  return {
    now: { name: nowRepo.name, desc: clean(nowRepo.description), lang: nowRepo.primaryLanguage?.name || '', pushed: fmtDate(nowRepo.pushedAt) },
    week: { commits: touched.reduce((a, c) => a + c.contributions.totalCount, 0), repos: touched.length, langs: Object.entries(byLang).sort((a, b) => b[1] - a[1]) },
    shipped: [...repos].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3).map((r) => ({ name: r.name, created: fmtDate(r.createdAt) })),
    weeks,
    prs: (json.data.search?.nodes || []).filter((p) => p.number && p.state !== 'CLOSED').sort((a, b) => (b.state === 'MERGED') - (a.state === 'MERGED')).slice(0, 4).map((p) => ({ repo: clean(p.repository.name), full: p.repository.nameWithOwner, number: p.number, title: clean(p.title), state: p.state, url: p.url })),
  };
}
const data = REDRAW ? JSON.parse(fs.readFileSync(path.join(out, 'data.json'), 'utf8')).data : await pull();
const { weeks } = data;

// Only rewrite when the data changed, so the repo isn't spammed with commits.
const dataFile = path.join(out, 'data.json');
const prev = fs.existsSync(dataFile) ? JSON.parse(fs.readFileSync(dataFile, 'utf8')) : null;
if (prev && JSON.stringify(prev.data) === JSON.stringify(data) && !REDRAW && !process.argv.includes('--force')) { console.log('no change in data'); process.exit(0); }
const stamp = REDRAW ? prev.stamp : `${now.toISOString().slice(0, 13)}:00 UTC`.replace('T', ' ');

// ---- the pulse: 26 weeks of public work, one bar per week
function pulse() {
  paint('pulse');
  const W = 1200, M = 48, d = new Doc(W, 440, 8), wk = weeks.slice(-26);
  d.add(`<rect width="${W}" height="440" fill="${ON}"/>`);
  const head = `${data.week.commits} commit${data.week.commits === 1 ? '' : 's'}`;
  d.text('poster', head.toUpperCase(), M, 138, 130, { max: W - 2 * M });
  const base = 330, hmax = 150, step = (W - 2 * M) / wk.length, bw = step - 10, max = Math.max(1, ...wk.map((w) => w.n));
  wk.forEach((w, i) => {
    const h = w.n ? Math.max(6, Math.sqrt(w.n / max) * hmax) : 3, x = (M + i * step).toFixed(1);
    const last = i === wk.length - 1;
    // The current week is still being written, so it is the only bar that moves.
    const cls = last ? d.track([[0, 'opacity:1'], [1, 'opacity:.25', 0.5], [2, 'opacity:1', 0.5], [3, 'opacity:.25', 0.5], [4, 'opacity:1', 0.5], [5, 'opacity:.25', 0.5], [6, 'opacity:1', 0.5]]) : '';
    d.add(`<rect x="${x}" y="${(base - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" fill="${OFF}"${cls ? ` class="${cls}"` : ''}/>`);
  });
  const where = `This week, across ${data.week.repos} public repo${data.week.repos === 1 ? '' : 's'}.`;
  const full = drawable(`${where} Last push: ${data.now.name}.`);
  d.text('say', d.measure('say', full, 42) <= W - 2 * M ? full : where, M, 396, 42, { max: W - 2 * M });
  return d.render({ title: 'The last 26 weeks', desc: `${head} this week, across ${data.week.repos} public repos. Last push: ${data.now.name}. Bars show public contributions per week for 26 weeks. Updated ${stamp}.` });
}

// One tile per pull request to somebody else's project. Merged ones change colour.
function prTile(p) {
  paint(p.state === 'MERGED' ? tokens.projects.tinyserve : 'vllm');
  const d = new Doc(600, 300, 4), M = 34;
  d.add(`<rect width="600" height="300" fill="${ON}"/>`);
  let size = 150; const name = p.repo.toUpperCase(); while (d.measure('poster', name, size) > 532) size -= 4;
  d.text('poster', name, M, 146, size);
  d.text('say', fit(d, p.title.replace(/^(\[[^\]]*\]\s*)+/, ''), 34, 532), M, 200, 34);
  const merged = p.state === 'MERGED', x = M + 11;
  d.add(merged ? `<path d="M${x - 11} 250l9 10 17-20" fill="none" stroke="${OFF}" stroke-width="7"/>` : `<rect x="${x - 11}" y="239" width="22" height="22" fill="${OFF}" class="${d.track([[0, 'opacity:1'], [1.6, 'opacity:.2', 0.4], [3.2, 'opacity:1', 0.4]])}"/>`);
  d.text('say', `#${p.number} ${merged ? 'merged' : 'waiting for review'}`, M + 38, 262, 36);
  return d.render({ title: `${p.full} #${p.number}`, desc: `Pull request to ${p.full}: ${p.title}. ${merged ? 'Merged' : 'Open, waiting for review'}.` });
}
const fit = (d, t, size, max) => { if (d.measure('say', t, size) <= max) return t; while (d.measure('say', `${t}…`, size) > max) t = t.slice(0, -1); return `${t.trim()}…`; };

fs.mkdirSync(out, { recursive: true });
const prs = data.prs || [];
prs.forEach((p, i) => fs.writeFileSync(path.join(out, `pr-${i + 1}.svg`), prTile(p)));
fs.writeFileSync(path.join(out, 'pulse.svg'), pulse());
fs.writeFileSync(dataFile, `${JSON.stringify({ stamp, data }, null, 1)}\n`);

// Cache-bust: GitHub caches images by URL, so bump ?v= inside the LIVE markers.
const readme = path.join(root, 'README.md');
const v = now.toISOString().replace(/\D/g, '').slice(0, 12);
const attr = (t) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const wall = prs.map((p, i) => `<a href="${attr(p.url)}"><img src="assets/live/pr-${i + 1}.svg?v=${v}" width="49%" align="top" alt="Pull request to ${attr(p.full)}: ${attr(p.title)}"></a>`).join('\n');
const md = fs.readFileSync(readme, 'utf8').replace(/(<!-- PRS:START -->)[\s\S]*?(<!-- PRS:END -->)/, (_, a, b) => `${a}\n<p align="center">\n${wall}\n</p>\n${b}`);
const next = md.replace(/(<!-- LIVE:START[^>]*-->)([\s\S]*?)(<!-- LIVE:END -->)/, (_, a, body, b) => a + body.replace(/(assets\/live\/[\w-]+\.svg)(\?v=\d+)?/g, `$1?v=${v}`) + b);
if (next === md && !md.includes('LIVE:START')) { console.error('README is missing LIVE markers'); process.exit(1); }
fs.writeFileSync(readme, next);
console.log(`live panels updated (${stamp}): now=${data.now.name}, week=${data.week.commits} commits/${data.week.repos} repos`);
