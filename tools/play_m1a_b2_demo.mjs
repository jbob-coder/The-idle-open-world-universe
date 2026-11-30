// Synthetic B2 terminal exercise: node tools/play_m1a_b2_demo.mjs
// Developer-only memory session. Not a shipped game, durable save or Android app.
import {createInterface} from 'node:readline/promises';
import {stdin,stdout} from 'node:process';
import {readFileSync} from 'node:fs';
import {createAtomicMemoryStore} from './world_persistence_reference.mjs';
import {createM1aDemoGateway} from './m1a_demo_gateway.mjs';
import {createNarrativePlayerFlow} from './narrative_player_flow.mjs';

const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const store=createAtomicMemoryStore();
const gateway=createM1aDemoGateway({store,fixture,routeCatalog});
let commandSerial=0;
const player=createNarrativePlayerFlow({gateway,newCommandId:()=>`DEMO-CMD-${++commandSerial}`});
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
console.log('This is an in-memory development slice, not the production RPG.');
try{
 if(process.argv.includes('--smoke')){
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
 console.log('Demo ended; in-memory state is not saved to disk.');
}
