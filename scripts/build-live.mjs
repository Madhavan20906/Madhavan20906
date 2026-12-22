// Redraws the commit bricks and pull request fights from the GitHub API and
// cache-busts its URL in README.md. Run by .github/workflows/live-lab.yml.
// Nothing is typed by hand: every value comes from the API. Only public repos
// are shown. On any API problem it exits non-zero and leaves the old files.
import fs from 'node:fs';
import path from 'node:path';
import { root, drawable } from './lib/svg.mjs';
import { brickBreaker, bossFight } from './lib/arcade.mjs';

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
    contributionsCollection{contributionCalendar{totalContributions weeks{firstDay contributionDays{date contributionCount}}}}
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
    total: user.contributionsCollection.contributionCalendar.totalContributions,
    days: user.contributionsCollection.contributionCalendar.weeks.slice(-24).flatMap((w) => w.contributionDays.map((x) => [x.date, x.contributionCount])),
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


fs.mkdirSync(out, { recursive: true });
const prs = data.prs || [];
prs.forEach((p, i) => fs.writeFileSync(path.join(out, `pr-${i + 1}.svg`), bossFight(p, i)));
fs.writeFileSync(path.join(out, 'bricks.svg'), brickBreaker(data.days, data.total));
fs.writeFileSync(dataFile, `${JSON.stringify({ stamp, data }, null, 1)}\n`);

// Cache-bust: GitHub caches images by URL, so bump ?v= inside the LIVE markers.
const readme = path.join(root, 'README.md');
const v = now.toISOString().replace(/\D/g, '').slice(0, 12);
const attr = (t) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const wall = prs.map((p, i) => `<a href="${attr(p.url)}"><img src="assets/live/pr-${i + 1}.svg?v=${v}" width="${prs.length === 3 ? 32.4 : 49}%" align="top" alt="Pull request to ${attr(p.full)}: ${attr(p.title)}"></a>`).join('');
const md = fs.readFileSync(readme, 'utf8').replace(/(<!-- PRS:START -->)[\s\S]*?(<!-- PRS:END -->)/, (_, a, b) => `${a}\n<p align="center">\n${wall}\n</p>\n${b}`);
const next = md.replace(/(<!-- LIVE:START[^>]*-->)([\s\S]*?)(<!-- LIVE:END -->)/, (_, a, body, b) => a + body.replace(/(assets\/live\/[\w-]+\.svg)(\?v=\d+)?/g, `$1?v=${v}`) + b);
if (next === md && !md.includes('LIVE:START')) { console.error('README is missing LIVE markers'); process.exit(1); }
fs.writeFileSync(readme, next);
console.log(`live panels updated (${stamp}): now=${data.now.name}, week=${data.week.commits} commits/${data.week.repos} repos`);
