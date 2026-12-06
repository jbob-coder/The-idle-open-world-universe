// Test-only exact-source settlement policy experiment. Do not import into the game.
// Run from repository: node tools/check_m1a_settlement_policy_candidate.mjs
// Native runner uses real ESM imports and exact Git blob SHA checks. No SQLite or gameplay activation.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const pins={
  "tools/npc_life_m1a.mjs": "e43a8b3ee18beb79639627a0e54bd164d10f8606",
  "tools/m1a_npc_clock_windows.mjs": "dabcabd84c57727117e3b785cd964016c8a38849",
  "tools/m1a_npc_intents.mjs": "88061e750723992e5d367e7775e9ce0f213aa45a",
  "data/npcs/m1a_synthetic.json": "b26c80dc296bbb6821b511a49d97a2e076ad08e5",
  "tools/npc_cognition_reference.mjs": "fa6fbada18f89efa10f013dccd66f49d226ae697",
  "tools/m1a_npc_clock_audit.mjs": "e458679348d434e4ccf12fd12f8edceb1b5cc9cd",
  "tools/world_persistence_reference.mjs": "351280acb8b1ff6bae5deec4133ce3bb658d3894",
  "tools/world_calendar.mjs": "0ff8c58a413f2d6dd99de7b41a3efc9fd960e826"
};
const root=new URL('../',import.meta.url);
const sources={};
for(const [path,sha] of Object.entries(pins)){
  const bytes=readFileSync(new URL(path,root));
  const actual=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(actual!==sha)throw Error('pinned source changed: '+path);
  sources[path]=bytes.toString('utf8');
}
function patchClock(source){
 const anchor='    cursor.closed_ms=end;';
 if(source.split(anchor).length!==2||source.split("'m1a-npc-clock-v1'").length!==3)throw Error('unexpected clock source');
 return source.replaceAll("'m1a-npc-clock-v1'","'m1a-npc-clock-settlement-test-v2'").replace('stageM1aWork,stageM1aRefusal','stageM1aWork,stageM1aRefusal,stageM1aPayment').replace(anchor,`    // Synthetic minute cadence and single source lot; not approved gameplay.
    if ((end-cursor.opening_ms)%60000===0) {
      const a=state.agreement, lot=state.accounts.employer.lots[0];
      const amount=Math.min(a.payable_minor,lot.amount_minor);
      if(amount>0){
        const ordinal=(end-cursor.opening_ms)/60000;
        const paid=stageM1aPayment(state,{world_id:state.world_id,epoch_id:state.epoch_id,
          causal_event_id:'FIX-PAY-'+ordinal,actor_id:state.actor_id,agreement_id:a.id,
          employer_account_id:state.accounts.employer.id,worker_account_id:state.accounts.worker.id,
          source_lot_id:lot.id,transfer_lot_id:'FIX-PAY-LOT-'+ordinal,amount_minor:amount,
          expected_subject_revision:state.revision});
        ok(!paid.replayed,'unexpected clock settlement replay');state=paid.state;
      }
    }
`+anchor);
}
function cases({npc,oldClock,newClock,oldAudit,newAudit,canonicalWorldJson,toTick,fixture}){
 const t=toTick(fixture.opening_civil),clone=x=>JSON.parse(JSON.stringify(x)),eq=(a,b)=>canonicalWorldJson(a)===canonicalWorldJson(b);
 const fresh=clock=>{const n=npc.openM1aNpc(fixture,{world_id:'M1A-FIX',epoch_id:'E1',region_id:'FIX-REGION',reservation_id:'FIX-RESERVATION',generation_version:'g1',opening_key:fixture.opening_key,opening_ms:t,opening_event_id:'FIX-OPEN-ENDOW'});return {npc:n,cursor:clock.openNpcClockWindows(n)}};
 const v1=fresh(oldClock),v2=fresh(newClock);
 const step=(s,ms,clock=newClock)=>clock.stageNpcClockWindows(s,{start_ms:s.cursor.observed_ms,end_ms:t+ms});
 const cash=s=>s.npc.accounts.worker.lots.reduce((sum,lot)=>sum+lot.amount_minor,0);
 const total=s=>cash(s)+s.npc.accounts.employer.lots.reduce((sum,lot)=>sum+lot.amount_minor,0);
 const world=s=>({now_ms:s.cursor.observed_ms,npc:clone(s.npc),npc_clock:clone(s.cursor)});
 const rejects=(f,re)=>{try{f();return false}catch(e){return re.test(String(e))}};
 const results=[];const check=(name,fn)=>{try{results.push({name,pass:fn()===true})}catch(e){results.push({name,pass:false,error:String(e)})}};
 const a=step(v1,60000,oldClock),b=step(v2,59999),c=step(v2,60000),d=step(c,120000),e=step(v2,240000),f=step(e,300000);
 const audit1=oldAudit.createNpcClockAudit(v1),audit2=newAudit.createNpcClockAudit(v2);
 check('distinct explicit policy versions',()=>v1.cursor.version==='m1a-npc-clock-v1'&&v2.cursor.version==='m1a-npc-clock-settlement-test-v2');
 check('legacy original unpaid behavior',()=>a.npc.agreement.earned_minor===30&&a.npc.agreement.payable_minor===30&&cash(a)===0);
 check('legacy replay remains valid',()=>{audit1(world(a));audit1(world(v1));audit1(world(a));return true});
 check('v2 cannot stage v1 cursor',()=>rejects(()=>step(a,65000),/invalid NPC clock cursor/));
 check('v1 cannot stage v2 cursor',()=>rejects(()=>step(c,65000,oldClock),/invalid NPC clock cursor/));
 check('unknown policy rejected by both',()=>{const x=clone(v1);x.cursor.version='unknown';return rejects(()=>step(x,5000),/invalid NPC clock cursor/)&&rejects(()=>step(x,5000,oldClock),/invalid NPC clock cursor/)});
 check('v2 audit refuses v1 even at genesis',()=>rejects(()=>audit2(world(v1)),/causal mismatch/));
 check('v1 audit refuses v2 even at genesis',()=>rejects(()=>audit1(world(v2)),/causal mismatch/));
 check('v2 audit refuses paid-state relabeling from v1',()=>{const x=clone(a);x.cursor.version=v2.cursor.version;return rejects(()=>audit2(world(x)),/causal mismatch/)});
 check('v1 audit refuses v2 paid checkpoint relabeling',()=>{const x=clone(c);x.cursor.version=v1.cursor.version;return rejects(()=>audit1(world(x)),/causal mismatch/)});
 check('no premature settlement',()=>b.npc.settlements.length===0&&cash(b)===0);
 check('first completed synthetic minute pays exactly 30',()=>cash(c)===30&&c.npc.agreement.payable_minor===0&&c.npc.agreement.paid_minor===30);
 check('second minute pays 60 cumulatively',()=>cash(d)===60&&d.npc.settlements.length===2);
 check('fourth minute pays only remaining ten',()=>e.npc.settlements[3].amount_minor===10&&cash(e)===100&&e.npc.agreement.payable_minor===20);
 check('empty employer retains debt',()=>cash(f)===100&&f.npc.agreement.earned_minor===150&&f.npc.agreement.payable_minor===50&&f.npc.settlements.length===4);
 check('all observed balances conserve funds',()=>[a,b,c,d,e,f].every(s=>total(s)===100));
 check('all observed wage ledgers reconcile',()=>[a,b,c,d,e,f].every(s=>s.npc.agreement.earned_minor===s.npc.agreement.paid_minor+s.npc.agreement.payable_minor));
 check('stable unique causal and transfer IDs',()=>new Set(f.npc.settlements.map(s=>s.causal_event_id)).size===4&&new Set(f.npc.settlements.map(s=>s.transfer_lot_id)).size===4);
 check('all transferred lots preserve provenance',()=>f.npc.accounts.worker.lots.every(l=>l.class==='clean'&&l.origin_event_id==='FIX-OPEN-ENDOW'&&l.source_lot_id==='FIX-LOT-ORG-OPEN'));
 check('cursor reflects work and payment revisions',()=>c.cursor.npc_revision===13&&c.cursor.npc_revision===c.npc.revision);
 check('partition invariance across payment boundary',()=>eq(step(step(step(step(v2,3000),59999),60001),300000),f));
 check('serialized continuation matches uninterrupted run',()=>eq(step(JSON.parse(canonicalWorldJson(d)),300000),f));
 check('zero elapsed is inert',()=>eq(step(f,300000),f));
 check('stale interval refused',()=>rejects(()=>newClock.stageNpcClockWindows(f,{start_ms:t,end_ms:t+300000}),/noncontiguous/));
 check('audit accepts forward and rewind checkpoints',()=>{audit2(world(f));audit2(world(c));audit2(world(f));return true});
 check('audit denies forged worker cash',()=>{const x=world(f);x.npc.accounts.worker.lots[0].amount_minor++;return rejects(()=>audit2(x),/causal mismatch/)});
 check('audit denies forged settlement event',()=>{const x=world(f);x.npc.settlements[0].causal_event_id='FORGED';return rejects(()=>audit2(x),/causal mismatch/)});
 check('bad audit input does not poison cache',()=>{audit2(world(f));audit1(world(a));return true});
 check('source state unchanged',()=>eq(v1,fresh(oldClock))&&eq(v2,fresh(newClock)));
 return results;
}
const uri=src=>'data:text/javascript;base64,'+Buffer.from(src).toString('base64');
const absolute=path=>new URL(path,root).href;
const npc=await import(absolute('tools/npc_life_m1a.mjs'));
const oldClock=await import(absolute('tools/m1a_npc_clock_windows.mjs'));
const oldAudit=await import(absolute('tools/m1a_npc_clock_audit.mjs'));
const {canonicalWorldJson}=await import(absolute('tools/world_persistence_reference.mjs'));
const {toTick}=await import(absolute('tools/world_calendar.mjs'));
const clockURI=uri(patchClock(sources['tools/m1a_npc_clock_windows.mjs'])
  .replace("'./m1a_npc_intents.mjs'",JSON.stringify(absolute('tools/m1a_npc_intents.mjs')))
  .replace("'./npc_life_m1a.mjs'",JSON.stringify(absolute('tools/npc_life_m1a.mjs'))));
const newClock=await import(clockURI);
const newAudit=await import(uri(sources['tools/m1a_npc_clock_audit.mjs']
  .replace("'./m1a_npc_clock_windows.mjs'",JSON.stringify(clockURI))
  .replace("'./world_persistence_reference.mjs'",JSON.stringify(absolute('tools/world_persistence_reference.mjs')))
  .replace("'./world_calendar.mjs'",JSON.stringify(absolute('tools/world_calendar.mjs')))));
const results=cases({npc,oldClock,newClock,oldAudit,newAudit,canonicalWorldJson,toTick,fixture:JSON.parse(sources['data/npcs/m1a_synthetic.json'])});
for(const x of results)console.log((x.pass?'PASS ':'FAIL ')+x.name+(x.error?' — '+x.error:''));
console.log(results.filter(x=>x.pass).length+'/'+results.length+' PASS');
if(results.some(x=>!x.pass))process.exitCode=1;
