// Fails if any README link is dead, any referenced asset is missing, any image
// lacks alt text, or the built SVGs exceed the 400 KB budget.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const md = fs.readFileSync(path.join(root, 'README.md'), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
const errors = [];

const imgs = md.match(/<img\b[^>]*>/g) || [];
imgs.filter((t) => !/\balt="[^"]{8,}"/.test(t)).forEach((t) => errors.push(`missing alt: ${t}`));

const refs = new Set([...md.matchAll(/(?:href|src|srcset)="([^"]+)"|\]\(([^)\s]+)\)/g)].map((m) => m[1] || m[2]));
const local = [...refs].filter((u) => !/^(https?:|mailto:|#)/.test(u));
local.filter((u) => !fs.existsSync(path.join(root, u))).forEach((u) => errors.push(`missing file: ${u}`));

// LinkedIn answers bots with 999; treat it as reachable-but-unverifiable.
const remote = [...refs].filter((u) => /^https?:/.test(u));
await Promise.all(remote.map(async (u) => {
  try {
    const r = await fetch(u, { redirect: 'follow', signal: AbortSignal.timeout(90_000), headers: { 'user-agent': 'profile-link-check' } });
    if (!r.ok && !(r.status === 999 && u.includes('linkedin.com'))) errors.push(`${r.status} ${u}`);
  } catch (e) { errors.push(`${e.name} ${u}`); }
}));

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const kb = walk(path.join(root, 'assets/build')).reduce((a, f) => a + fs.statSync(f).size, 0) / 1024;
if (kb > 400) errors.push(`assets/build is ${kb.toFixed(0)} KB, budget 400 KB`);

console.log(`${imgs.length} images, ${local.length} local refs, ${remote.length} links, ${kb.toFixed(0)} KB of SVG`);
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('check passed');
