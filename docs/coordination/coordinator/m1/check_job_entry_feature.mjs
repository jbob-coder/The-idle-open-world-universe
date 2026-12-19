// Review-only committed source feature test, actual gateway, narrative flow, application reducer and memory CAS.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
const pins={
  "tools/m1a_demo_gateway.mjs": "2c97f2560f27f960e9b0b39b68f0c65dc3d75440",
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
  "tools/narrative_player_flow.mjs": "75bdd38245a21f5e73417eef05eb920690cd39e5",
  "tools/m1a_relationship.mjs": "0e09a5e4decf73128341134b9b2b5b456ed85c51",
  "tools/b2_job_entry_candidate.mjs": "46abdabd56d824494b896ecbc87a9bdd598a0502",
  "tools/m1a_player_agreement_admission_candidate.mjs": "c0c5a2f6cfc1e20aa8922f977ca69a25b2ac28b4",
  "tools/b2_wait.mjs": "7caae00ac847ed8d62325219e7e2a5f0bfd8a90d"
};
async function run(s){
const cache={},called=new Set(),deny=n=>(..._)=>{called.add(n);throw Error("out-of-scope "+n)};
const stubs={stageM1aTravelWorkBoundary:deny("legacy boundary"),resolveM1aGreeting:deny("greet"),rememberM1aGreeting:deny("remember"),conversationWindow:deny("conversation"),resolveM1aConversation:deny("talk"),replayM1aConversation:deny("replay talk"),resolveB2Name:deny("name"),replayB2Name:deny("replay name"),resolveB2Contact:deny("contact"),replayB2Contact:deny("replay contact"),messageRows:[],isB2Message:()=>false,b2MessageText:deny("message"),BALANCE_PRACTICE_ROW:"TRAIN_BALANCE",BALANCE_PRACTICE_MS:60000,canPracticeBalance:()=>false,isBalancePractice:()=>false,CONTROL_PRACTICE_ROW:"TRAIN_CONTROL",FOUNDATION_REQUIRED:3,trainingRows:[],isTrainingPractice:()=>false,advanceFoundation:x=>x,canPracticeTraining:()=>false,controlSpacingRemaining:()=>0};
function mod(p){if(cache[p])return cache[p];let src=s[p];if(!src)throw Error("missing "+p);const ports={};src=src.replace(/^import\s*\{([^}]+)\}\s*from\s*['"]\.\/([^'"]+)['"];\s*$/gm,(_,names,dep)=>{const path="tools/"+dep;let ex=s[path]?mod(path):stubs;for(const n of names.split(",")){const key=n.trim();if(!Object.hasOwn(ex,key))throw Error("missing export "+key);ports[key]=ex[key]}return ""});const exports=[];src=src.replace(/^export\s+((?:async\s+)?function|const|class|let)\s+([A-Za-z_$][\w$]*)/gm,(_,k,n)=>{exports.push(n);return k+" "+n});if(/^\s*(?:import|export)\s/m.test(src))throw Error("unhandled ESM "+p);return cache[p]=new Function(...Object.keys(ports),src+"\nreturn {"+exports.join(",")+"};")(...Object.values(ports))}
const g=mod("tools/m1a_demo_gateway.mjs"),p=mod("tools/world_persistence_reference.mjs"),n=mod("tools/narrative_player_flow.mjs"),j=mod("tools/b2_job_entry_candidate.mjs"),fixture=JSON.parse(s["data/npcs/m1a_synthetic.json"]),catalog=JSON.parse(s["data/world/local_route_design.json"]),store=p.createAtomicMemoryStore();
let lose=false;const port={read:()=>store.read(),compareAndSwap:(a,b)=>{const ok=store.compareAndSwap(a,b);if(ok&&lose){lose=false;throw Error("injected acknowledgement loss")}return ok}};
const open=()=>g.createM1aDemoGateway({store:port,fixture,routeCatalog:catalog,npcClock:true,seed:g.NPC_CLOCK_FIXTURE_SEED});
let gateway=open(),counter=0,flow=n.createNarrativePlayerFlow({gateway,newCommandId:()=>"JOBTEST-"+(++counter)});
const checks=[],check=(label,v)=>{if(!v)throw Error(label);checks.push({label,pass:true})};
await flow.refresh();const opening=flow.state().view.now_ms;
check("no remote job discovery at home",!flow.state().view.choices.some(c=>j.isJobRow(c.row_id)));
const choose=async row=>{await flow.refresh();const c=flow.state().view.choices.find(c=>c.row_id===row);if(!c)throw Error("missing "+row);flow.select(c.choice_id);return c};
for(const row of ["TRAVEL","RESUME","TRAVEL","RESUME","RESUME"]){await choose(row);const a=await flow.continueSelection();if(a.status!=="committed")throw Error("travel "+a.status)}
await flow.refresh();let view=flow.state().view;
check("notice discoverable at lobby not application",view.choices.some(c=>c.row_id==="JOB_DISCOVER")&&!view.choices.some(c=>c.row_id==="JOB_APPLY"));
let before=store.read();await choose("JOB_DISCOVER");check("selection leaves world bytes unchanged",store.read()===before);let result=await flow.continueSelection();check("discovery committed once",result.status==="committed"&&result.segment.text.includes("employment is not guaranteed"));
await flow.refresh();view=flow.state().view;check("application available after receipt",view.now_ms===opening+20000&&view.choices.some(c=>c.row_id==="JOB_APPLY")&&!view.choices.some(c=>c.row_id==="JOB_DISCOVER"));
const c=await choose("JOB_APPLY");before=store.read();lose=true;result=await flow.continueSelection();check("application CAS commits before lost acknowledgement",result.status==="uncertain"&&store.read()!==before);
const committed=store.read();result=await flow.reconcile();check("reconciliation renders submitted application",result.status==="committed"&&result.segment.text.includes("has been submitted")&&result.segment.text.includes("has not made a decision"));
await flow.refresh();check("no duplicate application choices",!flow.state().view.choices.some(c=>j.isJobRow(c.row_id)));
const frame=await gateway.readFrame();const last=frame.receipts.at(-1);check("exact retry no new state",p.canonicalWorldJson((await gateway.submit({choice_id:c.choice_id,command_id:last.command_id})).receipt)===p.canonicalWorldJson(last)&&store.read()===committed);
gateway=open();flow=n.createNarrativePlayerFlow({gateway,newCommandId:()=>"JOBTEST-"+(++counter)});await flow.refresh();check("reconstructed flow preserves application narrative and state",flow.state().segments.length===7&&flow.state().segments.at(-1).text.includes("has been submitted")&&!flow.state().view.choices.some(c=>j.isJobRow(c.row_id))&&store.read()===committed);
const world=JSON.parse(committed).world;check("no player wage or new account granted",last.own_effects.length===0&&world.npc.agreement.paid_minor===0&&Object.keys(world.player).length===3);
check("shared clock and NPC advance",world.now_ms===opening+25000&&world.npc_clock.observed_ms===world.now_ms&&world.npc.revision===5);
const wrong={...last,observed_facts:[{...last.observed_facts[0],text:"You were hired."}]};const bad=JSON.parse(committed);bad.receipts.at(-1).receipt=wrong;const tampered=p.canonicalWorldJson(bad);const badStore=p.createAtomicMemoryStore();badStore.compareAndSwap(null,tampered);let rejected=false;try{g.createM1aDemoGateway({store:badStore,fixture,routeCatalog:catalog,npcClock:true,seed:g.NPC_CLOCK_FIXTURE_SEED})}catch{rejected=true}check("forged employment receipt rejected on reconstruction",rejected);
check("no unrelated throwing port invoked",called.size===0);
return {checks,opening,elapsed:world.now_ms-opening,npcWindows:world.npc.revision,receipts:frame.receipts.length,applicationText:last.observed_facts[0].text};
}
const s=Object.fromEntries(Object.entries(pins).map(([p,h])=>{const b=readFileSync(join(process.argv[2]??'.',p));if(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')!==h)throw Error('source drift '+p);return [p,b.toString('utf8')]}));
console.log(JSON.stringify(await run(s),null,2));
