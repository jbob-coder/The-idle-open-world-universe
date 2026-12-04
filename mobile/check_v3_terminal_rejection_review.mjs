// P01-R01 characterization ONLY: a green result reproduces a known defect,
// not a release gate. Actual V3 host and SQLite, test-only route policy injection.
import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {openPreviewStore} from './preview_store.mjs';
import {migrateBoundPreviewProfileCandidate} from './bound_profile_migration_candidate.mjs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from '../tools/m1a_demo_gateway.mjs';
import {novelPassage} from './b2_novel.mjs';

const probeKey='godseed.p01-r01.test-only';
const hostURL=new URL('./migrated_gameplay_candidate.mjs',import.meta.url).href;
const gatewayURL=new URL('../tools/m1a_demo_gateway.mjs',import.meta.url).href;
// Only the host's gateway import resolves to a delegate. The actual gateway
// receives an injected access policy, and its real submit result is observed.
// No result is fabricated and no runtime source is rewritten.
const delegateSource=[
 'import {createM1aDemoGateway as actual} from '+JSON.stringify(gatewayURL)+';',
 'export * from '+JSON.stringify(gatewayURL)+';',
 'export function createM1aDemoGateway(opts){',
 ' const p=globalThis[Symbol.for('+JSON.stringify(probeKey)+')];',
 ' if(!p)throw Error("missing test probe");',
 ' const gateway=actual({...opts,canTraverse:()=>{',
 '   if(p.inSubmit&&++p.queries===2){',
 '     if(p.policy==="deny")return false;',
 '     if(p.policy==="throw")throw Error("test route provider unavailable");',
 '   }',
 '   return true;',
 ' }});',
 ' return Object.freeze({...gateway,submit:async command=>{',
 '   p.inSubmit=true;p.queries=0;',
 '   try{const result=await gateway.submit(command);p.calls.push({command:{...command},status:result.status,queries:p.queries});return result;}',
 '   catch(e){p.calls.push({command:{...command},status:"threw",queries:p.queries,message:e.message});throw e;}',
 '   finally{p.inSubmit=false;}',
 ' }});',
 '}'
].join('\n');
const delegateURL='data:text/javascript;base64,'+Buffer.from(delegateSource).toString('base64');
const hooks=registerHooks({resolve(specifier,context,nextResolve){
 if(context.parentURL===hostURL&&specifier==='../tools/m1a_demo_gateway.mjs')
  return {url:delegateURL,shortCircuit:true};
 return nextResolve(specifier,context);
}});
let openHost;
try{({openMigratedGameplayCandidate:openHost}=await import(hostURL));}
finally{hooks.deregister();}

const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const digest=b=>createHash('sha256').update(b).digest('hex');
const wrap=d=>({exec:s=>d.exec(s),get:(s,...p)=>d.prepare(s).get(...p),run:(s,...p)=>d.prepare(s).run(...p),inTransaction:()=>d.isTransaction,close:()=>d.close()});
const profile={version:1,name:'Migration-only test fixture',age:18,alias:null,background:'family',custom:null,allocation:{'0:0':6},alignment:'Undefined'};
async function use(worldMode,fn){
 const dir=mkdtempSync(join(tmpdir(),'gs-p01-r01-')),path=join(dir,'world.db');
 let db,other,old;
 const probe={policy:'allow',inSubmit:false,queries:0,calls:[]};
 globalThis[Symbol.for(probeKey)]=probe;
 try{
  db=new DatabaseSync(path);
  old=openPreviewStore({...wrap(db),close:()=>{}},{mode:'create',digest,profile,worldMode});
  const gateway=createM1aDemoGateway({store:old,fixture,routeCatalog,...worldMode==='clock'?{npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED}:{}});
  assert.equal((await gateway.submit({choice_id:'WAIT-0',command_id:'LEGACY-ONE'})).status,'committed');
  old.close();old=null;
  const opts={worldMode,digest,fixture,routeCatalog,assertExclusive:()=>true,journal:{readRaw:()=>null,compareAndClear:()=>false}};
  assert.equal((await migrateBoundPreviewProfileCandidate(wrap(db),opts)).status,'migrated');
  other=new DatabaseSync(path);
  let command=0,owner=0;
  const open=(connection=db)=>openHost(wrap(connection),{...opts,owner:'REVIEW-'+(++owner),newCommandId:()=> 'ACTION-'+(++command),renderPassage:novelPassage});
  const rows=()=>({record:db.prepare('SELECT * FROM preview_record').get(),profile:db.prepare('SELECT * FROM preview_profile').get(),manifest:db.prepare('SELECT * FROM preview_manifest').get(),journal:db.prepare('SELECT * FROM preview_pending_v3').get()});
  await fn({open,rows,other,probe});
 }finally{
  delete globalThis[Symbol.for(probeKey)];
  old?.close();other?.close();db?.close();rmSync(dir,{recursive:true,force:true});
 }
}
async function prepare(h,row){
 let s=await h.refresh();
 if(row==='RESUME'){
  const choice=s.view.choices.find(c=>c.id.startsWith('TRAVEL-'));assert.ok(choice);
  h.select(choice.id);s=await h.continue();assert.equal(s.pending,false);
 }
 const choice=s.view.choices.find(c=>c.id.startsWith(row+'-'));assert.ok(choice,row);
 h.select(choice.id);return {choice,s};
}
function stableWorld(before,after){
 for(const key of ['record','profile','manifest'])assert.deepEqual(after[key],before[key],key+' must not change');
}
function exactJournal(rows,call){
 const j=JSON.parse(rows.journal.bytes).snapshot.pending;
 assert.equal(j.command_id,call.command.command_id);
 assert.equal(j.choice_id,call.command.choice_id);
}
for(const mode of ['legacy','clock'])for(const row of ['TRAVEL','RESUME']){
 test(mode+' '+row+' KNOWN DEFECT: definite late rejection strands the V3 journal',()=>use(mode,async f=>{
  const h=f.open(),{choice,s:initial}=await prepare(h,row),before=f.rows();
  f.probe.policy='deny';const s=await h.continue(),after=f.rows(),call=f.probe.calls.at(-1);
  assert.equal(call.status,'rejected');assert.equal(call.queries,2);assert.equal(call.command.choice_id,choice.id);
  stableWorld(before,after);assert.ok(after.journal.bytes);exactJournal(after,call);
  assert.equal(s.pending,true);assert.match(s.notice,/Unable to clear local action recovery/);
  assert.deepEqual(s.passages,initial.passages);
  assert.throws(()=>h.close(),/unresolved/);
  assert.throws(()=>f.open(f.other),/requires recovery/);
  f.probe.policy='allow';const count=f.probe.calls.length;
  const refreshed=await h.refresh();assert.equal(refreshed.pending,true);
  h.select(refreshed.view.choices.find(c=>c.id.startsWith(row+'-')).id);
  const again=await h.continue();assert.equal(again.pending,true);
  assert.equal(f.probe.calls.length,count,'no new submit is permitted');
  assert.deepEqual(f.rows(),after,'failed cleanup and new selection preserve exact journal');
  console.log('REPRODUCED '+mode+' '+row+': rejected with no receipt; durable journal and next action blocked');
  // No forced host close or lease manipulation; the disposable connection
  // closes normally in use() cleanup. The defect intentionally prevents release.
 }));
 test(mode+' '+row+' CONTROL: provider exception retains exact pending and recovers once',()=>use(mode,async f=>{
  const h=f.open(),{choice}=await prepare(h,row),before=f.rows();
  f.probe.policy='throw';const s=await h.continue(),after=f.rows(),call=f.probe.calls.at(-1);
  assert.equal(call.status,'threw');assert.equal(call.queries,2);
  assert.match(call.message,/test route provider unavailable/);
  assert.equal(call.command.choice_id,choice.id);assert.equal(s.pending,true);
  stableWorld(before,after);exactJournal(after,call);
  assert.throws(()=>h.close(),/unresolved/);
  f.probe.policy='allow';const count=f.probe.calls.length;
  const recovered=await h.refresh();assert.equal(recovered.pending,false);
  assert.equal(f.probe.calls.length,count+1);assert.deepEqual(f.probe.calls.at(-1).command,call.command);
  assert.equal(f.probe.calls.at(-1).status,'committed');
  const committed=f.rows(),root=JSON.parse(committed.record.bytes);
  assert.equal(committed.record.revision,before.record.revision+1);
  assert.equal(root.receipts.filter(x=>x.command_id===call.command.command_id).length,1);
  assert.equal(committed.journal.bytes,null);assert.deepEqual(committed.profile,before.profile);assert.deepEqual(committed.manifest,before.manifest);
  h.close();const reopened=f.open(f.other);assert.equal((await reopened.refresh()).view.revision,committed.record.revision);
  assert.deepEqual(f.rows().record,committed.record);reopened.close();
  console.log('CONTROL '+mode+' '+row+': exact original command recovered once');
 }));
}
