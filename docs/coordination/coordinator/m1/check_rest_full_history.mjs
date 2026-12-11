// Review-only composition of existing M1 rest and compact NPC archive modules.
// No actual player admission, new persistence format, or production activation.
export function run(s, expected){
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
 const results=[];
 const test=(name,fn)=>{try{fn();results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:String(e)})}};
 const eq=(a,b,m='not equal')=>ensure(same(a,b),m);
 const check=(v,m='assertion failed')=>ensure(v,m);
 const throws=(f,re)=>{let err;try{f()}catch(e){err=e}ensure(err&&(!re||re.test(String(err))),'expected rejection '+re);};
 // Run the existing five test groups against the supplied rest source, without rewriting it.
 const originalTests=s.tests.slice(s.tests.indexOf('const t=toTick('));
 const assert={equal:(a,b)=>ensure(a===b,'strict equality'),deepEqual:eq,ok:check,throws};
 new Function('test','assert','fixture','toTick','MAX_TICK','openM1aNpc','openNpcClockWindows','stageNpcClockWindows','createNpcClockAudit','canonicalWorldJson','createAtomicMemoryStore','stageB2RestClockCandidate',originalTests)(test,assert,fixture,cal.toTick,cal.MAX_TICK,l.openM1aNpc,clock.openNpcClockWindows,clock.stageNpcClockWindows,audit,canon,p.createAtomicMemoryStore,rest);
 const w=world(fresh,0),full=state(rest(w,input(w,15000))),compacted=archive(fresh,{start_ms:t,end_ms:t+15000,archived_window_count:0});
 const fullW=world(full,1);
 const bad=(name,mutate)=>test(name,()=>{const x=JSON.parse(canon(fullW));mutate(x);const before=canon(x);throws(()=>rest(x,input(x,5000)),/full NPC history/);eq(canon(x),before);});
 bad('reject compact head',x=>{x.npc=compacted.state.npc;x.npc_clock=compacted.state.cursor});
 bad('reject missing fingerprint',x=>delete x.npc.processed[Object.keys(x.npc.processed)[0]]);
 bad('reject missing row',x=>x.npc.allocations.pop());
 bad('reject duplicate row with same cardinality',x=>x.npc.allocations[1]=x.npc.allocations[0]);
 bad('reject mismatched fingerprint key with same cardinality',x=>{const k=Object.keys(x.npc.processed)[0];x.npc.processed.FOREIGN=x.npc.processed[k];delete x.npc.processed[k]});
 bad('reject nonstring fingerprint',x=>x.npc.processed[Object.keys(x.npc.processed)[0]]=7);
 test('full-history continuation equals ordinary clock and passes replay audit',()=>{const actual=state(rest(fullW,input(fullW,10001))),want=clock.stageNpcClockWindows(full,{start_ms:t+15000,end_ms:t+25001});eq(actual,want);audit(fresh)(world(actual,2));});
 test('zero completed events at partial start still valid',()=>{const a=state(rest(w,input(w,3001))),b=state(rest(world(a,1),input(world(a,1),1999)));ensure(b.npc.revision===1&&b.cursor.observed_ms===t+5000,'partial continuation');});
 const n=results.filter(x=>x.pass).length;ensure(results.length===13,'test inventory changed');
 if(expected==='accept')ensure(n===13,JSON.stringify(results));
 if(expected==='baseline')ensure(n===7,JSON.stringify(results));
 return {pass:n,total:results.length,results};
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
  ],
  "tests": [
    "tools/check_b2_rest_clock_candidate.mjs",
    "be65fb1741fe44b3e674761c3ed518aa883c05f8"
  ]
};
if(typeof process!=='undefined'&&process.argv[1]?.endsWith('check_rest_full_history.mjs')){
 const {readFileSync}=await import('node:fs');const {createHash}=await import('node:crypto');const {join}=await import('node:path');
 const [root,expectedRestBlob]=process.argv.slice(2);if(!root||!/^[0-9a-f]{40}$/.test(expectedRestBlob??''))throw Error('usage: node check_rest_full_history.mjs CHECKOUT INDEPENDENTLY_REVIEWED_REST_BLOB');
 const s={};for(const [k,[path,sha]] of Object.entries(pins)){const b=readFileSync(join(root,path));if(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')!==(k==='rest'?expectedRestBlob:sha))throw Error('source mismatch: '+path);s[k]=b.toString('utf8');}
 console.log(JSON.stringify(run(s,'accept'),null,2));
}
