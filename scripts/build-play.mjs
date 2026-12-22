// Writes index.html at the repo root: the instant, no-account version of the crowd
// at the top of the README. GitHub Pages serves it at /Madhavan20906/.
import fs from 'node:fs';
import path from 'node:path';
import { FONTS, LETTERS, OFF, PALE, root, n } from './lib/svg.mjs';

const f = FONTS.poster, W = 1200, M = 30, G = 470, leg = 34, sp = 0.1, gap = 0.035, name = [...'MADHAVANP'], adv = name.map((c) => f.getAdvanceWidth(c, 1));
const size = (W - 2 * M) / (adv.reduce((a, b) => a + b, 0) + gap * 8 + sp), cap = (f.charToGlyph('H').getMetrics().yMax / f.unitsPerEm) * size;
let x = M;
const L = name.map((c, i) => { if (i === 8) x += sp * size; const w = adv[i] * size, o = { c, x: n(x), w: n(w), p: f.getPath(c, 0, -leg, size).toPathData(1) }; x += w + gap * size; return o; });
const ey = n(-leg - cap * 0.62);
const letter = (o, i) => {
  const r = n(Math.min(15, o.w * 0.15)), a = n(o.w / 2 - r * 1.25), b = n(o.w / 2 + r * 1.25);
  return `<g class="l" id="l${i}" style="--c:${LETTERS[i]}" transform="translate(${o.x} ${G})" role="button" tabindex="0" aria-label="${o.c}, letter ${i + 1}"><rect x="-6" y="${n(-leg - cap - 70)}" width="${n(o.w + 12)}" height="${n(cap + leg + 76)}" fill="transparent"/><path class="ghost" d="${o.p}"/><g class="b" style="transform-origin:${n(o.w / 2)}px 0"><g class="h"><path class="k" d="${o.p}"/><path class="f" d="M${n(o.w * 0.3)} ${-leg - 3}V-4h12M${n(o.w * 0.66)} ${-leg - 3}V-4h12"/><g fill="${PALE}" stroke="${OFF}" stroke-width="3"><circle cx="${a}" cy="${ey}" r="${r}"/><circle cx="${b}" cy="${ey}" r="${r}"/></g><g class="e"><circle cx="${a}" cy="${ey}" r="${n(r * 0.48)}"/><circle cx="${b}" cy="${ey}" r="${n(r * 0.48)}"/></g></g></g></g>`;
};
const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Madhavan P: throw a rock at my name</title><meta name="description" content="Knock down five letters before they get up.">
<link rel="stylesheet" href="docs/toy.css"><link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 8'><path d='M0 8V1l3 2 2-3 2 3 3-2v7z' fill='%23B7A2FF' stroke='%23000'/></svg>">
<style>
:root{--sky:${LETTERS[3]}}body{background:var(--sky);color:#000;overflow-x:hidden}body.dark{background:#000;color:${PALE};--ink:${PALE};--ground:#000}
main{max-width:none;padding:0;gap:0;justify-content:flex-end}
.top{padding:24px 24px 0;display:flex;flex-wrap:wrap;justify-content:space-between;gap:10px 30px;align-items:start}
.top p{font-size:clamp(22px,3vw,36px);max-width:22em;min-height:2.7em}.top .big{font-size:clamp(60px,9vw,120px);text-align:right}.top .k{text-align:right;font-size:18px}
svg.s{display:block;width:100%;max-height:72vh;overflow:visible;margin-top:auto}
.l{cursor:pointer;outline:none;-webkit-tap-highlight-color:transparent}.k{fill:#000}.f{fill:none;stroke:#000;stroke-width:9}.e{fill:#000}.ghost{fill:none;stroke:#000;stroke-width:3;opacity:0}
.dark .k{fill:var(--c)}.dark .f,.dark .ghost{stroke:var(--c)}.l:focus-visible .k{stroke:${PALE};stroke-width:8}
.down .b{transform:scale(1.18,.09)}.down .ghost{opacity:1}.b{transition:transform .26s cubic-bezier(.3,1.7,.5,1)}.down .b{transition:transform .07s ease-in}
.hop{animation:hop .5s ease-out}@keyframes hop{30%{transform:translateY(-38px)}60%{transform:none}80%{transform:translateY(-14px)}}
#cr{transition:transform .45s cubic-bezier(.3,-.3,.4,1)}
#cd{height:12px;background:currentColor;transform-origin:left}
.go{background:#000;color:${PALE};padding:18px 24px max(20px,env(safe-area-inset-bottom));display:flex;flex-wrap:wrap;gap:12px 28px;font-size:20px}.go a:first-child{font-size:26px}
@media(prefers-reduced-motion:reduce){.b,#cr{transition:none}.hop{animation:none}}
</style></head><body><main>
<div class="top"><p id="t" aria-live="polite">Throw rocks at my name. Knock down five letters before the first one gets up.</p><div><div class="big" id="n">0/5</div><div class="k" id="r">Round 1</div></div></div>
<svg class="s" viewBox="0 0 ${W} 490" role="group" aria-label="The letters of Madhavan P">${L.map(letter).join('')}
<g id="cr"><path d="M-46 0V-50L-23-26 0-60 23-26 46-50V0z" fill="${PALE}" stroke="#000" stroke-width="6" stroke-linejoin="round"/></g><g id="rocks"></g><rect y="${G}" width="${W}" height="20" fill="#000"/></svg>
<div style="background:#000;color:${PALE};padding:0 24px"><div id="cd"></div></div>
<nav class="go"><a href="https://madhavan20906.github.io/Portfolio/">Enter my website</a><a href="docs/">Break my other projects</a><a href="https://github.com/Madhavan20906">Do it for real on GitHub</a></nav>
</main>
<script>
const L=${JSON.stringify(L.map((o, i) => ({ c: o.c, x: o.x, w: o.w, k: LETTERS[i] })))},TOP=${n(G - leg - cap)},G=${G},$=i=>document.getElementById(i),HOLD=[5200,4600,4150,3800,3550],COOL=720;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,st=L.map(()=>({up:true,t:0}));let king=3,round=0,ready=0,busy=false,thrown=0,ac;
const nm=i=>L[i].c==='A'?'an A':L[i].c,mid=i=>L[i].x+L[i].w/2,down=()=>st.filter(s=>!s.up).length,say=t=>$('t').textContent=t;
function seat(i,loose){$('cr').style.transform='translate('+mid(i)+'px,'+(TOP-(loose?64:3))+'px) rotate('+(loose?18:0)+'deg)'}
function thud(a,b,d,ty,v){try{ac=ac||new(window.AudioContext||webkitAudioContext)();const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.type=ty||'square';o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+d);g.gain.setValueAtTime(v||.12,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(ac.destination);o.start();o.stop(t+d)}catch(e){}}
function sky(){document.body.style.setProperty('--sky',L[king].k);document.querySelector('.s').style.color='#000'}
function count(){$('n').textContent=down()+'/5';$('r').textContent='Round '+(round+1)}
function hop(){L.forEach((_,i)=>{if(st[i].up)setTimeout(()=>{const h=$('l'+i).querySelector('.h');h.classList.remove('hop');void h.getBoundingClientRect();h.classList.add('hop')},(i*5%9)*45)})}
function rise(i){if(st[i].up)return;clearTimeout(st[i].t);st[i].up=true;$('l'+i).classList.remove('down');thud(180,420,.14,'triangle');count()}
function elect(){const a=L.map((_,i)=>i).filter(i=>st[i].up);if(a.length<5)return;king=a[Math.random()*a.length|0];seat(king);sky();document.body.classList.remove('dark');thud(330,660,.2,'triangle');say((L[king].c==='A'?'An A':L[king].c)+' is the new king.')}
function hit(i){st[i].up=false;$('l'+i).classList.add('down');thud(150,36,.3);navigator.vibrate&&navigator.vibrate(25);count();
 if(down()>=5)return win();
 st[i].t=setTimeout(()=>{if(!busy)rise(i)},HOLD[Math.min(round,4)]);
 if(i===king){document.body.classList.add('dark');seat(i,true);say('The king is down! Quick, vote.');setTimeout(()=>{if(!busy)hop()},250);setTimeout(()=>{if(!busy)elect()},1000)}
 else if(down()===1)say('Not the king, so they carry on. Four more, fast.');}
function win(){busy=true;document.body.classList.add('dark');seat(king,true);thud(90,22,1,'sawtooth',.16);st.forEach(s=>clearTimeout(s.t));say(round>=4?'Lights out, and that was the fastest they get. '+thrown+' rocks. You beat my name.':'Lights out! Fewer than five standing, so nobody can lead. They will be quicker next time.');
 setTimeout(()=>{L.forEach((_,i)=>setTimeout(()=>rise(i),i*70));setTimeout(()=>{round=round>=4?0:round+1;if(!round)thrown=0;busy=false;hop();elect();say('Round '+(round+1)+'. Five down before the first one gets up.');count()},900)},2600)}
function throwAt(i){if(busy||!st[i].up||performance.now()<ready||st[i].aim)return;st[i].aim=true;thrown++;ready=performance.now()+COOL;$('cd').animate([{transform:'scaleX(0)'},{transform:'none'}],{duration:COOL,easing:'linear'});
 const g=document.createElementNS('http://www.w3.org/2000/svg','g'),x=mid(i),d=i>4?-1:1;g.innerHTML='<path d="M-58-18L-30-56 22-60 58-24 52 26 14 56-36 48-62 14z" fill="#8C8A94" stroke="#000" stroke-width="6" stroke-linejoin="round"/>';$('rocks').append(g);
 const T=(x,y,r)=>'translate('+x+'px,'+y+'px) rotate('+r+'deg)';const a=g.animate([{transform:T(x,-120,0)},{transform:T(x,G-66,d*70)}],{duration:calm?1:330,easing:'ease-in',fill:'forwards'});
 a.onfinish=()=>{st[i].aim=false;if(!busy)hit(i);const b=g.animate([{transform:T(x,G-66,d*70)},{transform:T(x+d*60,G-150,d*130),offset:.4},{transform:T(x+d*130,G+190,d*260)}],{duration:calm?1:600});b.onfinish=()=>g.remove()}}
L.forEach((_,i)=>{const e=$('l'+i);e.addEventListener('pointerdown',()=>throwAt(i));e.addEventListener('keydown',v=>{if(v.key==='Enter'||v.key===' '){v.preventDefault();throwAt(i)}})});
seat(3);sky();count();
</script></body></html>
`;
fs.writeFileSync(path.join(root, 'index.html'), html);
console.log('index.html', (html.length / 1024).toFixed(0), 'KB');
