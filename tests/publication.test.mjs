import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {publishedProjects,renderProjects,build} from '../build.mjs';
const draft={id:'dock',title:'Dock',order:2,published:false};const good={...draft,published:true,summary:'<verified>',alt:'Real capture',image:'dock.webp',width:100,height:100,source:'https://github.com/Rakshak-D/dock',evidenceCommit:'a'.repeat(40)};
test('drafts omitted',()=>assert.deepEqual(publishedProjects([draft]),[]));
test('incomplete publication rejected',()=>assert.throws(()=>publishedProjects([{...draft,published:true}])));
test('duplicate ids rejected',()=>assert.throws(()=>publishedProjects([draft,draft])));
test('unsafe URL or path rejected',()=>{assert.throws(()=>publishedProjects([{...good,source:'javascript:alert(1)'}]));assert.throws(()=>publishedProjects([{...good,image:'../secret.png'}]))});
test('published items ordered; text escaped',()=>{const list=publishedProjects([good,{...good,id:'rag-pdf',order:1}]);assert.equal(list[0].id,'rag-pdf');assert.match(renderProjects(list),/&lt;verified&gt;/)});
test('current release emits only published projects',()=>{build();const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');const items=JSON.parse(readFileSync(new URL('../content/projects.json',import.meta.url),'utf8'));for(const p of items){assert.equal(html.includes('id="'+p.id+'"'),p.published)}assert.match(html,/noindex/);if(!items.some(p=>p.published))assert.match(html,/No exhibits published yet/)});
