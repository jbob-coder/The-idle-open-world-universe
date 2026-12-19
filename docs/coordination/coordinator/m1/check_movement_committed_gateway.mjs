// Review-only exact gateway/receipt/NPC clock/actual memory CAS; isolated unused interaction ports.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
const pins={
  "tools/m1a_demo_gateway.mjs": "feae698adf3af03339e649a43c539c45206cddd2",
  "tools/world_calendar.mjs": "0ff8c58a413f2d6dd99de7b41a3efc9fd960e826",
  "tools/local_route_design.mjs": "714194b72e0156e99510f2722ce0d8805f01737c",
  "data/world/local_route_design.json": "1213d7db3dbbbfef43ed3ed77cc376dcbd0b7e83",
  "tools/local_travel_interval.mjs": "032545f641d29ac4446a9ea0e102cf1afa9dfbbc",
  "tools/npc_life_m1a.mjs": "d3e99bcdd39cccf37be2c74fef10f4f484876e76",
  "data/npcs/m1a_synthetic.json": "b26c80dc296bbb6821b511a49d97a2e076ad08e5",
  "tools/m1a_npc_intents.mjs": "88061e750723992e5d367e7775e9ce0f213aa45a",
  "tools/npc_cognition_reference.mjs": "fa6fbada18f89efa10f013dccd66f49d226ae697",
  "tools/m1a_npc_clock_windows.mjs": "dabcabd84c57727117e3b785cd964016c8a38849",
  "tools/m1a_npc_clock_audit.mjs": "e458679348d434e4ccf12fd12f8edceb1b5cc9cd",
  "tools/world_persistence_reference.mjs": "351280acb8b1ff6bae5deec4133ce3bb658d3894",
  "tools/narrative_player_flow.mjs": "4f2b6ada1ab2db819e7b281db1deb0cca8e01635",
  "tools/m1a_relationship.mjs": "0e09a5e4decf73128341134b9b2b5b456ed85c51"
};
async function run(s){
const gpath="tools/m1a_demo_gateway.mjs",orig=s[gpath],sub=(s,a,b)=>{if(s.split(a).length!==2)throw Error("drift "+a);return s.replace(a,b)};
let corrected=sub(orig," const moving=row=>",` // Fixed fixture speed is 1000 mm/s; one remaining mm requires one ms.
 const movementDuration=(p,row)=>{
   const t=p.transit,leg=t===null?nextLeg(p.location_id,row):null;
   const r=graph.route(t?.route_id??leg?.[0]);
   ok(r&&(t===null||row==='RESUME'&&t.paused),'invalid movement duration route');
   const remaining=r.distance_m*1000-(t?.progress_mm??0);
   ok(int(remaining)&&remaining>0,'invalid remaining distance');
   return Math.min(3000,remaining);
 };
 const moving=row=>`);
corrected=sub(corrected,"move?3000:","move?movementDuration(player,r.source_row_id):");
corrected=sub(corrected,"isMove?3000:","isMove?movementDuration(s.player,choice.row_id):");
corrected=sub(corrected,"at_ms:world.now_ms})===true)\n       choices.push(makeChoice(world,'RESUME',`Resume toward ${graph.location(t.to).name}`,3000));","at_ms:world.now_ms})===true&&world.now_ms+movementDuration(p,'RESUME')<=MAX_TICK)\n       choices.push(makeChoice(world,'RESUME',`Resume toward ${graph.location(t.to).name}`,movementDuration(p,'RESUME')));");
corrected=sub(corrected,"at_ms:world.now_ms})===true)\n         choices.push(makeChoice(world,row,`${row==='RETURN'?'Return toward':'Walk toward'} ${graph.location(next[1]).name}`,3000));","at_ms:world.now_ms})===true&&world.now_ms+movementDuration(p,row)<=MAX_TICK)\n         choices.push(makeChoice(world,row,`${row==='RETURN'?'Return toward':'Walk toward'} ${graph.location(next[1]).name}`,movementDuration(p,row)));");
const extend=src=>sub(sub(src,"(location==='LOC-0003'?['RTE-0002','LOC-0002']","(location==='LOC-0004'?['RTE-0003','LOC-0003']:location==='LOC-0003'?['RTE-0002','LOC-0002']"),"row==='TRAVEL'?(location==='LOC-0001'?","row==='TRAVEL'?(location==='LOC-0003'?['RTE-0003','LOC-0004']:location==='LOC-0001'?");
function load(g){
const cache={},unexercised=new Set(),deny=n=>(..._)=>{unexercised.add(n);throw Error("out-of-scope "+n)};
const stubs={stageM1aTravelWorkBoundary:deny("legacy boundary"),resolveM1aGreeting:deny("greet"),rememberM1aGreeting:deny("remember"),conversationWindow:deny("conversation"),resolveM1aConversation:deny("talk"),replayM1aConversation:deny("replay talk"),resolveB2Name:deny("name"),replayB2Name:deny("replay name"),resolveB2Contact:deny("contact"),replayB2Contact:deny("replay contact"),messageRows:[],isB2Message:()=>false,b2MessageText:deny("message"),BALANCE_PRACTICE_ROW:"TRAIN_BALANCE",BALANCE_PRACTICE_MS:60000,canPracticeBalance:()=>false,isBalancePractice:()=>false,CONTROL_PRACTICE_ROW:"TRAIN_CONTROL",FOUNDATION_REQUIRED:3,trainingRows:[],isTrainingPractice:()=>false,advanceFoundation:x=>x,canPracticeTraining:()=>false,controlSpacingRemaining:()=>0,MINUTE_WAIT_ROW:"WAIT_MINUTE",MINUTE_WAIT_MS:60000,isMinuteWait:()=>false,canWaitMinute:()=>false};
function mod(p){if(cache[p])return cache[p];let src=p===gpath?g:s[p];if(!src)throw Error("missing "+p);
const ports={};src=src.replace(/^import\s*\{([^}]+)\}\s*from\s*['"]\.\/([^'"]+)['"];\s*$/gm,(_,names,dep)=>{const path="tools/"+dep;let ex=s[path]?mod(path):stubs;for(const n of names.split(",")){const key=n.trim();if(!Object.hasOwn(ex,key))throw Error("missing export "+key);ports[key]=ex[key]}return ""});
const exports=[];src=src.replace(/^export\s+((?:async\s+)?function|const|class|let)\s+([A-Za-z_$][\w$]*)/gm,(_,k,n)=>{exports.push(n);return k+" "+n});
if(/^\s*(?:import|export)\s/m.test(src))throw Error("unhandled ESM "+p);
return cache[p]=new Function(...Object.keys(ports),src+"\nreturn {"+exports.join(",")+"};")(...Object.values(ports))}
return {g:mod(gpath),p:mod("tools/world_persistence_reference.mjs"),unexercised};
}
const catalog=JSON.parse(s["data/world/local_route_design.json"]),fixture=JSON.parse(s["data/npcs/m1a_synthetic.json"]);
const oldMod=load(orig),newMod=load(corrected),oldExt=load(extend(orig)),newExt=load(extend(corrected));
const create=(mod,extension=false)=>{let granted=true,loseAck=false;const store=mod.p.createAtomicMemoryStore();const port={read:()=>store.read(),compareAndSwap:(a,b)=>{const result=store.compareAndSwap(a,b);if(result&&loseAck){loseAck=false;throw Error("simulated acknowledgement loss")}return result}};const open=()=>mod.g.createM1aDemoGateway({store:port,fixture,routeCatalog:catalog,npcClock:true,seed:mod.g.NPC_CLOCK_FIXTURE_SEED,canTraverse:({route_id})=>granted&&(route_id!=="RTE-0003"||extension)});let gateway=open();return {store,get gateway(){return gateway},reopen:()=>gateway=open(),deny:()=>granted=false,allow:()=>granted=true,lose:()=>loseAck=true}};
const checks=[];const check=(label,v)=>{checks.push({label,pass:!!v});if(!v)throw Error(label)};
async function cmd(x,row,id){const v=await x.gateway.readView(),c=v.choices.find(c=>c.row_id===row);if(!c)throw Error("missing "+row);return {command_id:id,choice_id:c.choice_id}}
async function step(x,row,id){const c=await cmd(x,row,id),r=await x.gateway.submit(c);if(r.status!=="committed")throw Error("not committed "+JSON.stringify(r));return r.receipt}
const reject=async f=>{try{await f();return false}catch{return true}};
const canon=oldMod.p.canonicalWorldJson,old=create(oldMod),fixed=create(newMod),opening=(await old.gateway.readView()).now_ms;
for(const [i,row] of ["TRAVEL","RESUME","TRAVEL","RESUME","RESUME","RETURN","RESUME","RESUME","RETURN","RESUME","WAIT"].entries()){const a=await step(old,row,"LEG-"+i),b=await step(fixed,row,"LEG-"+i);check("legacy complete bytes "+i,canon(a)===canon(b)&&old.store.read()===fixed.store.read())}
check("legacy cold frame equal",canon(await fixed.reopen().readFrame())===canon(await old.reopen().readFrame()));
const base=create(oldExt,true),next=create(newExt,true);
for(const [i,row] of ["TRAVEL","RESUME","TRAVEL","RESUME","RESUME","TRAVEL","RESUME"].entries()){await step(base,row,"EXT-"+i);await step(next,row,"EXT-"+i)}
const prior=base.store.read(),c0=await cmd(base,"RESUME","FINAL");check("old arrival rejects without CAS",await reject(()=>base.gateway.submit(c0))&&base.store.read()===prior);
const c=await cmd(next,"RESUME","FINAL"),before=next.store.read();next.deny();check("revoked final access denied unchanged",(await next.gateway.submit(c)).status==="rejected"&&next.store.read()===before);next.allow();
next.lose();check("actual CAS commit then lost acknowledgement",await reject(()=>next.gateway.submit(c))&&next.store.read()!==before);
const after=next.store.read(),res=await next.reopen().reconcile({command_id:c.command_id});check("reopen finds exact shortened receipt",res.status==="committed"&&res.receipt.end_ms-res.receipt.start_ms===2000&&res.receipt.outcome==="completed");
const again=await next.gateway.submit(c);check("exact retry no duplicate bytes",canon(again.receipt)===canon(res.receipt)&&next.store.read()===after);
const frame=await next.gateway.readFrame();check("full receipt history and final location",frame.view.location.anchor_id==="LOC-0004"&&frame.receipts.length===8&&frame.view.now_ms===opening+23000);
check("divergent command denied unchanged",await reject(()=>next.gateway.submit({...c,choice_id:"WAIT-8"}))&&next.store.read()===after);
for(const [i,row] of ["RETURN","RESUME","RESUME"].entries())await step(next,row,"BACK-"+i);
const end=await next.reopen().readFrame(),state=JSON.parse(next.store.read()).world;check("return + cold full audit",end.view.location.anchor_id==="LOC-0003"&&end.view.now_ms===opening+31000&&end.receipts.length===11);
check("NPC observed exact shortened final time",state.npc_clock.observed_ms===state.now_ms&&state.npc_clock.closed_ms<=state.npc_clock.observed_ms&&state.npc.revision===6);
check("no out-of-scope stub called",[oldMod,newMod,oldExt,newExt].every(m=>m.unexercised.size===0));
return {checks,observed:{opening,finalTime:end.view.now_ms,receipts:end.receipts.length,npcRevision:state.npc.revision,npcClock:state.npc_clock,earned:state.npc.agreement.earned_minor}};
}
const s=Object.fromEntries(Object.entries(pins).map(([p,h])=>{const b=readFileSync(join(process.argv[2]??'.',p));if(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')!==h)throw Error('source drift '+p);return [p,b.toString('utf8')]}));
console.log(JSON.stringify(await run(s),null,2));
