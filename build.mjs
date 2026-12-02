import {readFileSync,writeFileSync,mkdirSync,copyFileSync,rmSync,existsSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=dirname(fileURLToPath(import.meta.url));
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function publishedProjects(items){
  if(!Array.isArray(items))throw new Error('Project catalog must be an array');
  const ids=new Set();for(const p of items){if(!/^[a-z0-9-]+$/.test(p.id)||ids.has(p.id)||typeof p.published!=='boolean'||!Number.isInteger(p.order))throw new Error('Invalid or duplicate project id, order or publication status');ids.add(p.id)}
  return items.filter(p=>p.published).sort((a,b)=>a.order-b.order).map(p=>{
    if(typeof p.title!=='string'||!p.title.trim()||typeof p.summary!=='string'||!p.summary.trim()||typeof p.alt!=='string'||!p.alt.trim()||!/^https:\/\/github\.com\/[A-Za-z0-9_-]+\/[A-Za-z0-9_.-]+$/.test(p.source)||!(/^[a-f0-9]{40}$/.test(p.evidenceCommit??''))||!(/^[-a-zA-Z0-9_]+\.(webp|png|jpg|jpeg)$/.test(p.image??'')))throw new Error('Published exhibit requires verified revision, factual summary, accessible image, and GitHub URL: '+p.id);
    return p;
  });
}
export function renderProjects(projects){return projects.map(p=>`<article class="exhibit" id="${escape(p.id)}"><div><h3>${escape(p.title)}</h3><p>${escape(p.summary)}</p><a href="${escape(p.source)}/tree/${p.evidenceCommit}">Source at verified revision ↗</a></div><img loading="lazy" decoding="async" src="/media/${escape(p.image)}" alt="${escape(p.alt)}" width="${p.width}" height="${p.height}"></article>`).join('\n')}
export function build(){const items=JSON.parse(readFileSync(join(root,'content/projects.json'),'utf8')),published=publishedProjects(items);for(const p of published){if(!existsSync(join(root,'content/media',p.image))||!Number.isSafeInteger(p.width)||p.width<=0||!Number.isSafeInteger(p.height)||p.height<=0)throw new Error('Missing exhibit image or dimensions: '+p.id)}
  const out=join(root,'dist');rmSync(out,{recursive:true,force:true});mkdirSync(join(out,'media'),{recursive:true});for(const name of ['style.css','motion.js','favicon.svg','robots.txt'])copyFileSync(join(root,'site',name),join(out,name));for(const p of published)copyFileSync(join(root,'content/media',p.image),join(out,'media',p.image));const template=readFileSync(join(root,'site/index.html'),'utf8');writeFileSync(join(out,'index.html'),template.replace('<!-- EXHIBITS -->',renderProjects(published)).replace('No exhibits published yet.',published.length?`${published.length} ${published.length===1?'exhibit':'exhibits'}.`:'No exhibits published yet.'));console.log(`Built ${published.length} published exhibits to dist/`);}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1])build();
