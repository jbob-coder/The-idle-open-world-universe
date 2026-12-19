// Review-only composition of existing M1 rest and compact NPC archive modules.
// No actual player admission, new persistence format, or production activation.
export function run(s){
 const ensure=(v,m)=>{if(!v)throw Error(m)};
 const module=(key,names,ports={})=>new Function(...Object.keys(ports),s[key].replace(/^import .*;\n/gm,'').replace(/^export /gm,'')+'\nreturn {'+names.join(',')+'}')(...Object.values(ports));
 const cal=module('calendar',['MAX_TICK','toTick']);
 const p=module('persistence',['canonicalWorldJson','createAtomicMemoryStore']),canon=p.canonicalWorldJson;
 const l=module('life',['openM1aNpc','stageM1aWork','stageM1aRefusal']);
 const cognition=module('cognition',['decideNpcReference']);
 const intent=module('intent',['decideM1aNpcIntent'],cognition);
 const clock=module('clock',['openNpcClockWindows','stageNpcClockWindows'],{...intent,...l});
 const rest=module('rest',['stageB2RestClockCandidate'],{stageNpcClockWindows:clock.stageNpcClockWindows,MAX_TICK:cal.MAX_TICK}).stageB2RestClockCandidate;
 const archive=module('archive',['stageB2NpcArchiveCandidate'],{stageNpcClockWindows:clock.stageNpcClockWindows,canon,MAX_TICK:cal.MAX_TICK}).stageB2NpcArchiveCandidate;
 const audit=module('audit',['createNpcClockAudit'],{stageNpcClockWindows:clock.stageNpcClockWindows,canonicalWorldJson:canon,MAX_TICK:cal.MAX_TICK}).createNpcClockAudit;
 const fixture=JSON.parse(s.fixture),t=cal.toTick(fixture.opening_civil);
 const npc=l.openM1aNpc(fixture,{world_id:'M1A-FIX',epoch_id:'E1',region_id:'FIX-REGION',reservation_id:'FIX-RESERVATION',generation_version:'g1',opening_key:fixture.opening_key,opening_ms:t,opening_event_id:'FIX-OPEN-ENDOW'});
 const fresh={npc,cursor:clock.openNpcClockWindows(npc)};
 const world=(state,revision)=>({version:'m1a-clock-review-v1',calendar_version:'gregorian-ms-v1',world_id:'M1A-FIX',epoch_id:'E1',revision,now_ms:state.cursor.observed_ms,player:{actor_id:'FIX-P',location_id:'LOC-0001',transit:null},npc:state.npc,npc_clock:state.cursor});
 const input=(w,planned,resolved=planned)=>({world_id:w.world_id,epoch_id:w.epoch_id,actor_id:w.player.actor_id,expected_revision:w.revision,start_ms:w.now_ms,planned_end_ms:w.now_ms+planned,resolved_end_ms:w.now_ms+resolved});
 const state=r=>({npc:r.npc,cursor:r.npc_clock});
 const same=(a,b)=>canon(a)===canon(b);
 const deny=f=>{try{f();return false}catch{return true}};
 const restore=(compact,blocks)=>{
  const allocations=[],decisions=[],processed={};let n=0;
  for(const b of blocks.filter(Boolean)){
   ensure(b.first===n+1&&b.count===b.allocations.length+b.decisions.length,'archive sequence');
   for(const [id,value] of Object.entries(b.processed)){ensure(!Object.hasOwn(processed,id),'duplicate identity');processed[id]=value;}
   ensure(Object.keys(b.processed).length===b.count,'archive identity count');
   allocations.push(...b.allocations);decisions.push(...b.decisions);n+=b.count;
  }
  ensure(n===compact.npc.revision,'archive revision');
  return {npc:{...compact.npc,allocations,decisions,processed},cursor:compact.cursor};
 };
 const w=world(fresh,0),before=canon(w),a=rest(w,input(w,15000)),full1=state(a);
 const c1=archive(fresh,{start_ms:t,end_ms:t+15000,archived_window_count:0});
 const fullW=world(full1,1),compactW=world(c1.state,1);
 const full2=state(rest(fullW,input(fullW,15000,10001)));
 const direct=state(rest(compactW,input(compactW,15000,10001)));
 const c2=archive(c1.state,{start_ms:t+15000,end_ms:t+25001,archived_window_count:c1.block.count});
 const recovered=restore(c2.state,[c1.block,c2.block]);
 const full3=state(rest(world(full2,2),input(world(full2,2),4999)));
 const c3=archive(c2.state,{start_ms:t+25001,end_ms:t+30000,archived_window_count:c1.block.count+c2.block.count});
 const recovered3=restore(c3.state,[c1.block,c2.block,c3.block]);
 const check=audit(fresh),store=p.createAtomicMemoryStore(),initial=canon({state:c1.state,archive:[c1.block],revision:1});
 const committed=canon({state:c2.state,archive:[c1.block,c2.block],revision:2});
 const results=[];
 const test=(label,fn)=>{try{results.push({label,pass:!!fn()})}catch(e){results.push({label,pass:false,error:String(e)})}};
 test('first rest stages three completed windows without mutating input',()=>a.interval.outcome==='completed'&&full1.npc.revision===3&&canon(w)===before);
 test('first compact archive reconstructs exact full state',()=>same(restore(c1.state,[c1.block]),full1));
 test('direct rest accepts compact state but history is incomplete',()=>direct.npc.revision===5&&Object.keys(direct.npc.processed).length===2&&Object.keys(full2.npc.processed).length===5&&!same(direct,full2));
 test('direct compact rest fails existing full-history audit',()=>deny(()=>check(world(direct,2))));
 test('archive composition restores exact interrupted full state',()=>same(recovered,full2));
 test('existing full-history audit accepts reconstructed state',()=>{check(world(recovered,2));return true});
 test('partial interval does not create sixth window',()=>c2.state.cursor.observed_ms===t+25001&&c2.state.cursor.closed_ms===t+25000&&c2.state.npc.revision===5);
 test('resumed rest produces identical sixth event and time',()=>same(recovered3,full3)&&recovered3.npc.revision===6&&recovered3.cursor.observed_ms===t+30000);
 test('archive duplicate or missing block rejected by test reconstruction',()=>deny(()=>restore(c2.state,[c1.block,c1.block,c2.block]))&&deny(()=>restore(c2.state,[c2.block])));
 test('actual memory CAS publishes paired head and history, stale rival loses',()=>store.compareAndSwap(null,initial)&&store.compareAndSwap(initial,committed)&&!store.compareAndSwap(initial,canon({state:c3.state,archive:[c3.block],revision:2}))&&store.read()===committed);
 test('detached reload reproduces committed full history',()=>{const b=JSON.parse(store.read());return same(restore(b.state,b.archive),full2)});
 test('wage and carry conservation against actual full path',()=>{const a=recovered3.npc.agreement,b=full3.npc.agreement;return a.earned_minor===b.earned_minor&&a.carry_numerator===b.carry_numerator&&a.paid_minor===0&&a.payable_minor===a.earned_minor});
 ensure(results.every(x=>x.pass),JSON.stringify(results));
 return {results,observed:{directProcessed:Object.keys(direct.npc.processed).length,expectedProcessed:Object.keys(full2.npc.processed).length,resumedRevision:recovered3.npc.revision,wageMinor:recovered3.npc.agreement.earned_minor}};
}

const pins={
  "rest": [
    "tools/b2_rest_clock_candidate.mjs",
    "b10c843177ddc91ba14a3d3b72e043ea94d5ee30"
  ],
  "archive": [
    "tools/b2_npc_archive_candidate.mjs",
    "f4fa6ac55b21d658cc4b2718e44b0dbbc843ebcf"
  ],
  "clock": [
    "tools/m1a_npc_clock_windows.mjs",
    "dabcabd84c57727117e3b785cd964016c8a38849"
  ],
  "life": [
    "tools/npc_life_m1a.mjs",
    "e43a8b3ee18beb79639627a0e54bd164d10f8606"
  ],
  "intent": [
    "tools/m1a_npc_intents.mjs",
    "88061e750723992e5d367e7775e9ce0f213aa45a"
  ],
  "cognition": [
    "tools/npc_cognition_reference.mjs",
    "fa6fbada18f89efa10f013dccd66f49d226ae697"
  ],
  "audit": [
    "tools/m1a_npc_clock_audit.mjs",
    "e458679348d434e4ccf12fd12f8edceb1b5cc9cd"
  ],
  "persistence": [
    "tools/world_persistence_reference.mjs",
    "351280acb8b1ff6bae5deec4133ce3bb658d3894"
  ],
  "calendar": [
    "tools/world_calendar.mjs",
    "0ff8c58a413f2d6dd99de7b41a3efc9fd960e826"
  ],
  "fixture": [
    "data/npcs/m1a_synthetic.json",
    "b26c80dc296bbb6821b511a49d97a2e076ad08e5"
  ]
};
if(typeof process!=='undefined'&&process.argv[1]?.endsWith('check_rest_archive_composition.mjs')){
 const {readFileSync}=await import('node:fs');const {createHash}=await import('node:crypto');const {join}=await import('node:path');
 const root=process.argv[2];if(!root)throw Error('exact #309 checkout required');
 const s={};for(const [k,[path,sha]] of Object.entries(pins)){const b=readFileSync(join(root,path));if(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')!==sha)throw Error('source mismatch: '+path);s[k]=b.toString('utf8');}
 console.log(JSON.stringify(run(s),null,2));
}
