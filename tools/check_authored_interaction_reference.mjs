import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileAuthoredInteractionDraft} from './authored_interaction_reference.mjs';
function runInteractionChecks(compile,fixture,catalog,assert){
  const c=compile(fixture,catalog);
  const req={row_id:"I-002",outcome:"completed",receipt_id:"receipt-1",content_version:catalog.version};
  const cases=[
    ()=>{assert(c.ids.length===20);assert(c.ids.every((id,i)=>id===fixture.rows[i].id));},
    ()=>{for(const row of catalog.rows)for(const outcome of Object.keys(row.variants)){const input={...req,row_id:row.row_id,outcome};assert(row.variants[outcome].includes(c.preview(input)));}},
    ()=>{assert(c.preview(req)==="You reach the lobby.");assert(c.preview(req)===c.preview(req));},
    ()=>{const s=c.preview({...req,outcome:"interrupted"});assert(!s.includes("lobby"));assert(!s.includes("reach"));},
    ()=>{for(const bad of [{...req,private:"secret"},{...req,outcome:"rejected"},{...req,row_id:"I-999"},{...req,content_version:"old"},{...req,receipt_id:""}])assert.throws(()=>c.preview(bad));},
    ()=>{let reads=0;assert.throws(()=>c.preview({...req,get outcome(){reads++;return "completed"}}));assert(reads===0);},
    ()=>{const copy=JSON.parse(JSON.stringify(catalog));copy.rows.pop();assert.throws(()=>compile(fixture,copy));},
    ()=>{const copy=JSON.parse(JSON.stringify(catalog));copy.rows[0].variants.completed=["{private}"];assert.throws(()=>compile(fixture,copy));},
    ()=>{const copy=JSON.parse(JSON.stringify(catalog));const built=compile(fixture,copy);copy.rows[1].variants.completed[0]="changed";assert(built.preview(req)==="You reach the lobby.");},
    ()=>{const copy=JSON.parse(JSON.stringify(catalog));copy.status="active";assert.throws(()=>compile(fixture,copy));}
  ];
  cases.forEach(f=>f());return cases.length;
}
const load=name=>JSON.parse(readFileSync(new URL('../data/narrative/'+name,import.meta.url),'utf8'));
console.log(`${runInteractionChecks(compileAuthoredInteractionDraft,load('local_interaction_draft.json'),load('authored_interaction_outcomes_draft.json'),assert)} authored interaction groups passed`);
