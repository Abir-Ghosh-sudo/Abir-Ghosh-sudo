import fs from 'node:fs/promises';
import path from 'node:path';
import subsetFont from 'subset-font';
import * as simpleIcons from 'simple-icons';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const cfg = JSON.parse(await fs.readFile(path.join(here, 'config.json'), 'utf8'));
let data = null;
try { data = JSON.parse(await fs.readFile(path.join(here, 'data/github.json'), 'utf8')); } catch {}
const sample = !data;
const out = path.join(here, 'cards');
await fs.mkdir(out, { recursive: true });
const fontPath = path.resolve(root, 'node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2');
let fontData = '';
try {
  const raw = await fs.readFile(fontPath);
  const chars = new Set((cfg.name + cfg.role + cfg.location + cfg.about.map(x=>x.message).join(' ') + cfg.stack.join(' ') + cfg.projects.map(x=>x.name+x.description+x.tags.join(' ')).join(' ') + '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz.,:;()<>-_/#% ').split(''));
  fontData = (await subsetFont(raw, [...chars].join(''), { targetFormat: 'woff2' })).toString('base64');
} catch { console.warn('JetBrains Mono subset unavailable; using monospace fallback.'); }
const palettes = {
  light: { bg:'#FBF3EC', border:'#EAD3CC', text:'#1E0B0C', muted:'#7A5E5A', squares:['#F1E2DD','#F7C6BF','#F08A80','#E1141A','#9A0B10'], avatar:['#FBF3EC','#F1E2DD','#FAD0C8','#F7B0A7','#F08A80','#E95B55','#9A0B10'] },
  dark: { bg:'#140A0B', border:'#2E1A1C', text:'#FBF3EC', muted:'#A98F8B', squares:['#24100F','#5A0D12','#9A1218','#E1141A','#FF5A5E'], avatar:['#140A0B','#24100F','#3B1012','#5A0D12','#7A1016','#9A1218','#FF5A5E'] }
};
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
async function base(w,h,p,body,period=12000) {
  const fontFace = fontData ? `<style>@font-face{font-family:JetBrains;src:url(data:font/woff2;base64,${fontData}) format('woff2');font-weight:400}</style>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${fontFace}<style>
  text{font-family:JetBrains,'JetBrains Mono',monospace}.bg{fill:${p.bg}}.border{stroke:${p.border};stroke-width:2;fill:none}.title{fill:${p.text};font-size:22px;font-weight:700}.body{fill:${p.text};font-size:15px}.muted{fill:${p.muted};font-size:12px}.sq{opacity:1;transform-box:fill-box;transform-origin:center;animation:pop ${period}ms infinite;animation-delay:var(--d,0ms)}@keyframes pop{0%,5%{opacity:1;transform:scale(1)}7%{opacity:0;transform:scale(.25)}14%,82%{opacity:1;transform:scale(1)}92%,100%{opacity:0;transform:scale(.25)}}.sweep{animation:sweep ${period}ms ease-in-out infinite}@keyframes sweep{0%,20%{transform:translateX(-500px);opacity:0}30%{opacity:.45}58%,100%{transform:translateX(1500px);opacity:0}}.tile{animation:flip ${period}ms ease-in-out infinite;animation-delay:var(--d,0ms);transform-box:fill-box;transform-origin:center}@keyframes flip{0%,5%{opacity:0;transform:rotateY(90deg) scale(.5)}14%,82%{opacity:1;transform:rotateY(0) scale(1)}92%,100%{opacity:0;transform:rotateY(90deg) scale(.5)}}@media(prefers-reduced-motion:reduce){.sq,.tile,.sweep{animation:none!important;opacity:1!important;transform:none!important}}
  </style></defs><rect class="bg" x="1" y="1" width="${w-2}" height="${h-2}" rx="24"/><rect class="border" x="1" y="1" width="${w-2}" height="${h-2}" rx="24"/>${body}</svg>`;
}
async function save(name,w,h,fn){ for(const mode of ['light','dark']) await fs.writeFile(path.join(out,`${name}-${mode}.svg`),await base(w,h,palettes[mode],fn(palettes[mode],mode))); }
const sq=(x,y,size,fill,i,cls='sq',r=3)=>`<rect class="${cls}" style="--d:${(i%220)*18}ms" x="${x}" y="${y}" width="${size}" height="${size}" rx="${r}" fill="${fill}"/>`;
const grid=(x,y,cols,rows,size,gap,values,p,offset=0)=>{let s='',i=0;for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const v=values[i]??0;s+=sq(x+c*(size+gap),y+r*(size+gap),size,p.squares[Math.min(4,Math.max(0,v))],i+offset);i++;}return s;};

// Pixel portrait sampled from the supplied photo and stored as a compact 3-bit grid.
const avatarBytes = Buffer.from(cfg.avatarGrid, 'base64');
const avatarLevels = Array.from({length:1600}, (_,i) => { const bit=i*3, byte=bit>>3, shift=bit&7; return ((avatarBytes[byte] | ((avatarBytes[byte+1]||0)<<8)) >> shift) & 7; });
const avatarSvg = (p)=>{let s='';for(let y=0;y<40;y++)for(let x=0;x<40;x++){const level=avatarLevels[y*40+x];const fill=p.avatar[Math.min(6,level)]||p.bg;s+=`<rect x="${x*7+20}" y="${y*7+65}" width="6" height="6" rx="1.6" fill="${fill}"/>`;}return s;};

await save('01-header',1280,420,(p)=>{
 let random='';for(let y=0;y<7;y++)for(let x=0;x<45;x++){const on=((x*13+y*7+x*y)%11)<5;random+=sq(650+x*12,105+y*12,8,on?p.squares[0]:p.squares[1],y*45+x);}
 const letters={A:['01110','10001','10001','11111','10001','10001','10001'],B:['11110','10001','10001','11110','10001','10001','11110'],I:['11111','00100','00100','00100','00100','00100','11111'],R:['11110','10001','10001','11110','10100','10010','10001']};
 let name='',idx=0;for(const ch of cfg.name.toUpperCase()){const rows=letters[ch]||letters.A;for(let y=0;y<7;y++)for(let x=0;x<5;x++){if(rows[y][x]==='1')name+=sq(700+idx*7*6+x*7,130+y*7,5,p.squares[4],idx*35+y*5+x,'tile',1);}idx++;}
 const role = cfg.role.length > 30 ? cfg.role.replace(/ building /i, "\\n") : cfg.role;
 const roleLines = role.split("\\n");
 const roleSvg = roleLines.slice(0,2).map((line,i)=>`<text x="650" y="${roleLines.length>1?250+i*34:265}" class="title" font-size="${roleLines.length>1?22:26}">${esc(line)}</text>`).join("");
 return `<defs><linearGradient id="sweepGlow"><stop offset="0" stop-color="${p.bg}" stop-opacity="0"/><stop offset=".5" stop-color="${p.squares[4]}" stop-opacity=".55"/><stop offset="1" stop-color="${p.bg}" stop-opacity="0"/></linearGradient></defs>${avatarSvg(p)}<text x="650" y="72" class="muted">HELLO, WORLD / PROFILE README</text>${random}${name}<rect class="sweep" x="650" y="112" width="90" height="92" fill="url(#sweepGlow)" opacity=".3"/>${roleSvg}<text x="650" y="${roleLines.length>1?330:300}" class="muted" font-size="16">⌖  ${esc(cfg.location)}</text><text x="650" y="375" class="muted">OPEN SOURCE · BUILDING IN PUBLIC</text>`;
});
await save('02-about',1280,260,(p)=>{let s=`<text x="38" y="48" class="title">$ git log --graph --oneline</text><path d="M52 75 V226" stroke="${p.squares[3]}" stroke-width="3" stroke-dasharray="4 5"/>`;cfg.about.forEach((a,i)=>{const y=92+i*42,hash=(a.message.split('').reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,7).toString(16).slice(0,7)).padEnd(7,'0');s+=`<circle cx="52" cy="${y-4}" r="6" fill="${p.squares[3]}"/><text x="78" y="${y}" class="muted">${hash}</text><text x="160" y="${y}" class="body">${i===0?'(HEAD -&gt; main) ':''}${esc(a.message)}</text><text x="1160" y="${y}" class="muted" text-anchor="end">${esc(a.date)}</text>`;});return s;});
await save('03-stack',1280,240,(p)=>{let s='<text x="38" y="46" class="title">Stack / tools I use</text>';cfg.stack.forEach((v,i)=>{const x=38+(i%8)*153,y=72+Math.floor(i/8)*78;const iconSlug=v==='cpp'?'Cplusplus':v[0].toUpperCase()+v.slice(1);const key='si'+iconSlug;const icon=simpleIcons[key];const label=icon?.title||v;const svg=icon?`<path d="${icon.path}" fill="${p.text}" transform="translate(${x+12} ${y+11}) scale(.9)"/>`:`<path d="M${x+14} ${y+20}h25m-25 8h25m-25 8h25" stroke="${p.text}" stroke-width="2"/>`;s+=`<g class="tile" style="--d:${i*120}ms"><rect x="${x}" y="${y}" width="140" height="62" rx="12" fill="${p.squares[0]}"/>${svg}<text x="${x+58}" y="${y+36}" class="body" font-size="12">${esc(label.slice(0,13))}</text></g>`;});return s;});
const stats = sample?{commits:128,prs:14,issues:9,stars:42,repos:12}:data;
await save('04-stats',630,300,(p)=>{let s=`<text x="28" y="42" class="title">GitHub stats</text>${sample?'<text x="600" y="35" class="muted" text-anchor="end">SAMPLE DATA</text>':''}`;const entries=[['COMMITS',stats.commits],['PULL REQUESTS',stats.prs],['ISSUES',stats.issues],['STARS',stats.stars],['REPOSITORIES',stats.repos]];entries.forEach(([n,v],i)=>{const x=45+i*115,h=45+Math.log10((v||0)+1)*48,y=245-h;s+=`<text x="${x+26}" y="${y-10}" class="body" text-anchor="middle">${v??'—'}</text>`;for(let j=0;j<5;j++)s+=sq(x,y+j*10,10,p.squares[Math.min(4,Math.max(1,Math.ceil(h/20)-j))],i*5+j);s+=`<text x="${x+28}" y="270" class="muted" text-anchor="middle">${n.slice(0,7)}</text>`;});return s;});
const langData=sample?[{name:'Python',size:55,color:'#3572A5'},{name:'TypeScript',size:20,color:'#3178C6'},{name:'C++',size:15,color:'#F34B7D'},{name:'JavaScript',size:7,color:'#F1E05A'},{name:'Other',size:3,color:'#8B6FB1'}]:data.languages;
await save('05-languages',630,300,(p)=>{let s=`<text x="28" y="42" class="title">Language composition</text>${sample?'<text x="600" y="35" class="muted" text-anchor="end">SAMPLE DATA</text>':''}`;const total=langData.reduce((a,b)=>a+b.size,0)||1;let vals=[];for(let i=0;i<100;i++){const pct=i/100;let acc=0,level=0;for(let j=0;j<langData.length;j++){acc+=langData[j].size/total;if(pct<acc){level=Math.min(4,j+1);break;}}vals.push(level);}s+=grid(30,68,10,10,17,5,vals,p);let yy=82;langData.forEach((l,i)=>{const pct=Math.round(l.size/total*100);s+=`<circle cx="260" cy="${yy}" r="5" fill="${l.color||p.squares[i+1]}"/><text x="275" y="${yy+4}" class="body" font-size="13">${esc(l.name)}</text><text x="590" y="${yy+4}" class="muted" text-anchor="end">${pct}%</text>`;yy+=36;});return s;});
const days=sample?Array.from({length:364},(_,i)=>({date:new Date(Date.UTC(2026,0,1+i)).toISOString().slice(0,10),contributionCount:((i*17+i*i*3)%11<4)?0:((i*7)%9)+1})):data.days;
await save('06-streak',1280,250,(p)=>{let s=`<text x="34" y="42" class="title">Contribution year / streak</text>${sample?'<text x="1240" y="38" class="muted" text-anchor="end">SAMPLE DATA</text>':''}`;const values=days.slice(-364).map(d=>d.contributionCount?Math.min(4,Math.ceil(d.contributionCount/3)):0);s+=grid(34,70,52,7,14,4,values,p);const c=sample?{contributions:876,currentStreak:4,longestStreak:18,longestStart:'2026-04-02',longestEnd:'2026-04-19'}:data;s+=`<text x="930" y="100" class="muted">TOTAL CONTRIBUTIONS</text><text x="930" y="132" class="title">${c.contributions}</text><text x="930" y="170" class="muted">CURRENT STREAK</text><text x="930" y="198" class="title">${c.currentStreak} days</text><text x="1090" y="170" class="muted">LONGEST STREAK</text><text x="1090" y="198" class="title">${c.longestStreak} days</text><text x="1090" y="220" class="muted">${c.longestStart||'—'} → ${c.longestEnd||'—'}</text>`;return s;});
await save('07-projects-heading',1280,100,(p)=>`<text x="36" y="62" class="title">Selected projects / things I build</text><text x="1240" y="62" class="muted" text-anchor="end">04 REPOSITORIES</text>`);
for(let i=0;i<cfg.projects.length;i++){const pr=cfg.projects[i];await save(`08-project-${i+1}`,630,210,(p)=>`<text x="28" y="42" class="title">${esc(pr.name)}</text><circle cx="36" cy="76" r="5" fill="${p.squares[3]}"/><text x="52" y="81" class="muted">${esc(pr.language)}</text><text x="28" y="116" class="body" font-size="13">${esc(pr.description)}</text>${pr.tags.map((t,j)=>`<rect x="28" y="145" width="${Math.max(82,t.length*8+22)}" height="30" rx="9" fill="${p.squares[0]}"/><text x="40" y="165" class="muted">${esc(t)}</text>`).join('')}`);}
const links=Object.entries(cfg.links).filter(([_,v])=>v);
for(let i=0;i<links.length;i++){const [key,url]=links[i];await save(`09-link-${key}`,300,88,(p)=>`<rect x="12" y="12" width="276" height="64" rx="14" fill="${p.squares[0]}"/><circle cx="46" cy="44" r="13" fill="${p.squares[3]}"/><text x="72" y="50" class="body">${esc(key.toUpperCase())}</text>`);}
await save('10-footer',1280,110,(p)=>{let s=`<text x="34" y="48" class="body">$ git push origin main</text>`;for(let i=0;i<48;i++)s+=sq(34+i*19,64,12,p.squares[Math.min(4,Math.floor(i/10)+1)],i);s+=`<text x="1240" y="48" class="body" text-anchor="end">Everything up-to-date</text>`;return s;});

const picture=(name,alt,w)=>`<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg"><img src="profile/cards/${name}-light.svg" width="${w}" alt="${esc(alt)}" /></picture>`;
let readme=`<!-- Generated by profile/render.mjs. Edit only profile/config.json. -->\n<p align="center">\n${picture('01-header',`${cfg.name} — ${cfg.role}`, '100%')}\n</p>\n\n${picture('02-about','Recent activity shown as a git log graph','100%')}\n\n${picture('03-stack','Technology stack tiles','100%')}\n\n<table><tr><td width="49%">${picture('04-stats','GitHub statistics','100%')}</td><td width="49%">${picture('05-languages','Language composition grid','100%')}</td></tr></table>\n\n${picture('06-streak','Contribution calendar and streaks','100%')}\n\n${picture('07-projects-heading','Selected projects heading','100%')}\n\n<table><tr>`;
for(let i=0;i<cfg.projects.length;i++){if(i===2)readme+='</tr><tr>';readme+=`<td width="49%"><a href="${cfg.projects[i].url}">${picture(`08-project-${i+1}`,`${cfg.projects[i].name}: ${cfg.projects[i].description}`,'100%')}</a></td>`;}readme+='</tr></table>\n\n<p align="center">\n';
for(const [key,url] of links){const file=`09-link-${key}`;readme+=`<a href="${url}">${picture(file,`${key} profile link`,'23%')}</a>\n`;}
readme+='</p>\n\n'+picture('10-footer','Git push status animation','100%')+'\n';
await fs.writeFile(path.join(root,'README.md'),readme);
console.log(`Rendered ${ (await fs.readdir(out)).length } SVG files (light/dark) and README.md${sample?' using labelled sample data':''}.`);
