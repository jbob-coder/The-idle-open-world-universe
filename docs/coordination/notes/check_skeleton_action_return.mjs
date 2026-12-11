// Independent source-handler regression, not React/Android or gameplay acceptance.
// Usage: node check_skeleton_action_return.mjs /path/to/checkout [--proposal]
// Default checks the checkout itself; --proposal tests the narrow in-memory correction.
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const root=process.argv[2];
assert.ok(root,'checkout path required');
const read=p=>readFileSync(resolve(root,p),'utf8');
let src=read('mobile/index.js');
const contact=read('mobile/contact_actions.mjs'),chronicle=read('mobile/chronicle_actions.mjs');
const old="if(next){setModel(next);dispatchPhone('close');}";
if(process.argv.includes('--proposal')){
 assert.equal(src.split(old).length,3,'expected two unmodified anchors');
 src=src.replaceAll(old,"if(next){setModel(next);setHistoryOpen(false);dispatchPhone('close');}");
}
const stageC=new Function(contact.replaceAll("export function","function")+"\nreturn stageContactAction;")();
const stageO=new Function(chronicle.replaceAll("export function","function")+"\nreturn stageChronicleAction;")();
const start=src.indexOf(" function chooseContact(id){"),end=src.indexOf("\n const introPage=",start);
assert.ok(start>=0&&end>start,'handler extraction failed');
const results=[];
for(const kind of ["contact","objective"])for(const mode of ["success","stale","busy","locked","failure"]){
 let state={view:{revision:7,location:"Building lobby",choices:kind==="contact"?[{id:"ASK_CONTACT-7",label:"Ask for contact"}]:[{id:"LOOK-7",label:"Look around"}]},contacts:[],journal:{observationObjective:{status:"available",instruction:"Look around"}},selected:null,busy:mode==="busy",pending:false};
 let history=true,route=kind==="contact"?"threadline":"chronicle",selects=0,commits=0,reported=0;
 const session={state:()=>state,select:id=>{selects++;if(mode==="failure")throw Error("simulated");state={...state,selected:id};return state;},continue:()=>{commits++;}};
 const fn=new Function("stageContactAction","stageChronicleAction","sessionRef","lock","actionRecovery","locked","reviewRef","phoneScreen","setModel","dispatchPhone","setHistoryOpen","reportActionFailure",src.slice(start,end)+"\nreturn {chooseContact,chooseObjective};")(stageC,stageO,{current:session},{current:false},{current:false},mode==="locked",{current:{state:()=>"active"}},route,()=>{},()=>{route="story";},v=>{history=v;},()=>{reported++;});
 const id=mode==="stale"?"STALE-6":state.view.choices[0].id;
 if(kind==="contact")fn.chooseContact(id);else fn.chooseObjective("observation",id);
 const ok=mode==="success"?(!history&&route==="story"&&state.selected===id&&selects===1&&commits===0):mode==="failure"?(history&&route!=="story"&&reported===1&&commits===0):(history&&route!=="story"&&selects===0&&commits===0);
 results.push({kind,mode,ok,history,route,selects,commits,reported});
}
console.log(JSON.stringify(results,null,2));
assert.equal(results.filter(x=>x.ok).length,results.length,'action return regression');
