import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileAuthoredNewsDraft} from './authored_news_reference.mjs';
function runAuthoredNewsChecks(compile, catalog, assert) {
  const checks = [
    () => { const c=compile(catalog); assert(c.ids.length===4); assert(c.version===catalog.version); },
    () => { const c=compile(catalog); for(const row of catalog.news) {const t=c.preview(row.id,{source:"Local notice",public_claim:"the shop is closed"}); assert(t===row.template.replace("{source}","Local notice").replace("{public_claim}","the shop is closed"));} },
    () => { const c=compile(catalog); const f={source:"Notice {public_claim}",public_claim:"literal {source}"}; assert(c.preview("NEWS-F01",f)==="Notice {public_claim} reports literal {source}."); assert(c.preview("NEWS-F01",f)===c.preview("NEWS-F01",f)); },
    () => { const c=compile(catalog); for(const f of [{source:"x"},{source:"x",public_claim:"y",private:"secret"},{source:"",public_claim:"y"},{source:"x\nz",public_claim:"y"}]) assert.throws(()=>c.preview("NEWS-F01",f)); assert.throws(()=>c.preview("unknown",{source:"x",public_claim:"y"})); },
    () => { let reads=0; const c=compile(catalog); assert.throws(()=>c.preview("NEWS-F01",{get source(){reads++;return "x"},public_claim:"y"})); assert(reads===0); },
    () => { for (const template of ["{source} {private}","{source} {source}","{source} {public_claim} {","plain text"]) {const bad=JSON.parse(JSON.stringify(catalog)); bad.news[0].template=template; assert.throws(()=>compile(bad));} },
    () => { const bad=JSON.parse(JSON.stringify(catalog)); bad.news.push(bad.news[0]); assert.throws(()=>compile(bad)); bad.news.pop(); bad.news[0].status="active"; assert.throws(()=>compile(bad)); },
    () => { const draft=JSON.parse(JSON.stringify(catalog));const c=compile(draft);draft.news[0].template="changed"; assert(c.preview("NEWS-F01",{source:"x",public_claim:"y"})==="x reports y."); }
  ];
  checks.forEach(fn=>fn());
  return checks.length;
}
const catalog=JSON.parse(readFileSync(new URL('../data/narrative/local_interaction_draft.json', import.meta.url),'utf8'));
console.log(`${runAuthoredNewsChecks(compileAuthoredNewsDraft,catalog,assert)} authored news checks passed`);
