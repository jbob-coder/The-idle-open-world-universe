// Synthetic B2 terminal exercise: node tools/play_m1a_b2_demo.mjs
// Developer-only session; optional shared SQLite current-head save. Not a shipped game.
import {createInterface} from 'node:readline/promises';
import {stdin,stdout} from 'node:process';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {openDurableWorldStore} from './durable_world_store.mjs';
import {openSegmentedWorldStore} from './world_journal_segments.mjs';
import {createAtomicMemoryStore} from './world_persistence_reference.mjs';
import {createM1aDemoGateway} from './m1a_demo_gateway.mjs';
import {createNarrativePlayerFlow} from './narrative_player_flow.mjs';

const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const args=process.argv.slice(2);
const smoke=args.includes('--smoke');
const options=args.filter(x=>x!=='--smoke');
if(options.length!==0&&!(options.length===2&&['--save-create','--save-open','--segmented-create','--segmented-open'].includes(options[0])&&options[1]&&!options[1].startsWith('--')))
 throw Error('usage: [--smoke] [--save-create PATH | --save-open PATH | --segmented-create PATH | --segmented-open PATH]');
if(smoke&&options[0]?.endsWith('-open'))throw Error('smoke requires a fresh world');
const identity={world_id:'M1A-FIX',seed:'M1A-FIXTURE-v1'};
const openStore=options[0]?.startsWith('--segmented-')?openSegmentedWorldStore:openDurableWorldStore;
const store=options.length===0?createAtomicMemoryStore():
 openStore(options[1],{mode:options[0].endsWith('-create')?'create':'open',identity,recordFormat:'m1a-demo-gateway-v1'});
let gateway;
try{
 if(options[0]?.endsWith('-open')&&store.read()===null)throw Error('uninitialized save; refusing implicit reset');
 gateway=createM1aDemoGateway({store,fixture,routeCatalog,seed:identity.seed});
}catch(error){store.close?.();throw error;}
const player=createNarrativePlayerFlow({gateway,newCommandId:()=>randomUUID()});
const ui=createInterface({input:stdin,output:stdout,terminal:stdin.isTTY===true});
async function prompt(text){
  try{return (await ui.question(text)).trim();}
  catch{return 'quit';}
}
function describe(view){
 const location=view.location.anchor_id?view.location.label:
   `Walking on ${view.location.route_id}, ${view.location.remaining_mm} mm remaining`;
 console.log(`\n${view.display_date}  |  ${location}`);
 console.log('No time advances until a prepared choice is confirmed with Continue.');
 view.choices.forEach((choice,i)=>console.log(`${i+1}. ${choice.label}`));
 console.log('Q. Exit');
}
console.log('GODSEED — Apartment B2 (synthetic integration demo)');
console.log(options.length?'Developer-only durable current-head session.':'Developer-only memory session.');
let shownHistory=false;
try{
 if(smoke){
   const first=await player.refresh();
   if(first.view.location.anchor_id!=='LOC-0001')throw Error('B2 opening missing');
   player.select('TRAVEL-0');
   const acted=await player.continueSelection();
   if(acted.status!=='committed'||!acted.segment.text.includes('3000 millimeters'))
     throw Error('first travel receipt missing');
   const second=await player.refresh();
   if(second.view.active_activity?.remaining_mm!==3000||second.view.now_ms!==first.view.now_ms+3000)
     throw Error('shared world did not advance');
   console.log('SMOKE PASS: B2 -> first travel -> committed receipt -> authorized refresh');
 }else for(;;){
   const state=await player.refresh(),view=state.view;
   if (!shownHistory) {
     for (const segment of state.segments) console.log('\n'+segment.text);
     shownHistory=true;
   }
   describe(view);
   const selection=(await prompt('Select an option: ')).toLowerCase();
   if(selection==='q'||selection==='quit')break;
   const index=Number(selection)-1;
   if(!Number.isInteger(index)||index<0||index>=view.choices.length){
     console.log('Invalid choice.');continue;
   }
   player.select(view.choices[index].choice_id);
   const confirmation=(await prompt('Type Continue to commit (or Cancel): ')).toLowerCase();
   if(confirmation==='q'||confirmation==='quit')break;
   if(confirmation!=='continue'){
     player.clearSelection();console.log('Choice cancelled. No world time passed.');continue;
   }
   const result=await player.continueSelection();
   if(result.status==='committed')console.log(`\n${result.segment.text}`);
   else if(['uncertain','pending'].includes(result.status)){
     console.log('Acknowledgment uncertain. Reconciling the same command...');
     const retry=await player.reconcile();
     console.log(retry.status==='committed'?retry.segment.text:'Still pending. No new command issued.');
     if(retry.status!=='committed')break;
   } else console.log('Action rejected or stale. A new view is required.');
 }
}finally{
 ui.close();
 store.close?.();
 console.log(options.length?'Demo ended; committed world state retained.':'Demo ended; in-memory state discarded.');
}
