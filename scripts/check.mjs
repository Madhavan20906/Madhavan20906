// Fails on: dead README links, missing local assets, images without alt text,
// any SVG over 140 KB, all SVGs over 800 KB, or an animated SVG without a
// prefers-reduced-motion block.
import fs from 'node:fs';
import path from 'node:path';
import { root } from './lib/svg.mjs';

const md = fs.readFileSync(path.join(root, 'README.md'), 'utf8').replace(/<!--[\s\S]*?-->/g, '').replace(/```[\s\S]*?```/g, '');
const errors = [];

const imgs = md.match(/<img\b[^>]*>/g) || [];
imgs.filter((t) => !/\balt="[^"]{8,}"/.test(t)).forEach((t) => errors.push(`missing alt: ${t}`));

const refs = new Set([...md.matchAll(/(?:href|src|srcset)="([^"]+)"|\]\(([^)\s]+)\)/g)].map((m) => m[1] || m[2]));
const local = [...refs].filter((u) => !/^(https?:|mailto:|#)/.test(u)).map((u) => u.split('?')[0]);
// Live panels are created by the live-lab workflow on its first run.
local.filter((u) => !u.startsWith('assets/live/') && !fs.existsSync(path.join(root, u))).forEach((u) => errors.push(`missing file: ${u}`));

const anchors = new Set([...md.matchAll(/^#{1,3} (.+)$/gm)].map((m) => m[1].toLowerCase().replace(/[^\w\- ]/g, '').trim().replace(/ /g, '-')));
[...refs].filter((u) => u.startsWith('#')).filter((u) => !anchors.has(u.slice(1))).forEach((u) => errors.push(`missing heading for ${u}`));

// LinkedIn answers bots with 999, LeetCode and Devpost with 403; treat those as reachable-but-unverifiable.
// github.com blob pages throttle bursts (503); the raw file proves the path exists.
// The game page is served from docs/ in this repo, so check the file instead.
if (!fs.existsSync(path.join(root, 'docs/index.html'))) errors.push('missing docs/index.html');
const remote = [...refs].filter((u) => /^https?:/.test(u) && !u.startsWith('https://madhavan20906.github.io/Madhavan20906') && !u.includes('/issues/new')).map((u) => u.split('#')[0].replace(/^https:\/\/github\.com\/([^/]+\/[^/]+)\/blob\//, 'https://raw.githubusercontent.com/$1/'));
await Promise.all([...new Set(remote)].map(async (u) => {
  try {
    const r = await fetch(u, { redirect: 'follow', signal: AbortSignal.timeout(90_000), headers: { 'user-agent': 'profile-link-check' } });
    const blocked = (r.status === 999 && u.includes('linkedin.com')) || (r.status === 403 && /\/\/([\w-]+\.)?(leetcode|devpost)\.com\//.test(u));
    if (!r.ok && !blocked) errors.push(`${r.status} ${u}`);
  } catch (e) { errors.push(`${e.name} ${u}`); }
}));

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const svgs = walk(path.join(root, 'assets')).filter((f) => f.endsWith('.svg'));
let total = 0;
for (const f of svgs) {
  const s = fs.readFileSync(f, 'utf8'), rel = path.relative(root, f);
  total += s.length;
  if (s.length > 140 * 1024) errors.push(`${rel} is ${(s.length / 1024).toFixed(0)} KB (budget 140 KB)`);
  if (s.includes('@keyframes') && !s.includes('prefers-reduced-motion')) errors.push(`${rel} animates without a reduced-motion block`);
  if (!/<title id="t">[^<]+<\/title><desc id="d">[^<]+<\/desc>/.test(s)) errors.push(`${rel} lacks title/desc`);
}
if (total > 800 * 1024) errors.push(`SVGs total ${(total / 1024).toFixed(0)} KB (budget 800 KB)`);

console.log(`${imgs.length} images, ${local.length} local refs, ${new Set(remote).size} links, ${svgs.length} SVGs, ${(total / 1024).toFixed(0)} KB`);
if (errors.length) { console.error(errors.map((e) => (process.env.GITHUB_ACTIONS ? `::error::${e}` : e)).join('\n')); process.exit(1); }
console.log('check passed');
