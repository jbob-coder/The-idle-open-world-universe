// P02 focused regression: native SQLite and the real pending codec/inspector.
// World and terminal readers and the preview identity port are isolated fixtures.
// This does NOT execute the full migration, Expo SQLite, or Android host.
import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {registerHooks} from 'node:module';
import {createPendingActionJournal} from './pending_action_journal.mjs';

const target=new URL('./migrated_v4_slot_inspection_candidate.mjs',import.meta.url).href;
const scope=Symbol.for('godseed-p02-slot-identity-regression');
const identities={legacy:{name:'godseed-b2-preview-v1.db',appId:0x47535031,seed:'M1A-FIXTURE-v1'},clock:{name:'godseed-b2-clock-preview-v1.db',appId:0x47535032,seed:'M1A-FIXTURE-clock-v1'}};
const root={world_id:'M1A-FIX',world:{epoch_id:'E1',player:{actor_id:'FIX-P'},now_ms:300},revision:3,
 receipts:[0,1,2].map(i=>({command_id:'CMD'+i,choice_id:'WAIT-'+i,receipt:{source_row_id:'WAIT',start_ms:i*100,resulting_public_head:{actor_visible_revision:i+1}}}))};
globalThis[scope]={root,identities,terminalIds:[]};
const mods={
 './atomic_profile_migration_candidate.mjs':`export function readMigratedWorldRows(db,opts,v){if(v!==4||!db.inTransaction())throw Error('bad fixture transaction');return {profile:{name:'Demo'},record:{bytes:JSON.stringify(globalThis[Symbol.for('godseed-p02-slot-identity-regression')].root)}};}`,
 './terminal_rejection_candidate.mjs':`export const TERMINAL_VERSION=4;export function readTerminalIndex(){return {byId:new Map(globalThis[Symbol.for('godseed-p02-slot-identity-regression')].terminalIds.map(id=>[id,{}]))};}`,
 './preview_store.mjs':`export function previewIdentity(mode){return globalThis[Symbol.for('godseed-p02-slot-identity-regression')].identities[mode];}`
};
const hook=registerHooks({resolve(specifier,context,next){if(context.parentURL===target&&Object.hasOwn(mods,specifier))return {url:'data:text/javascript,'+encodeURIComponent(mods[specifier]),shortCircuit:true};return next(specifier,context);}});
let inspect;
try{({inspectMigratedV4SlotCandidate:inspect}=await import(target));}finally{hook.deregister();}

function encode(mode,overrides={},mutateView=()=>{}){
 const pending={world_id:'M1A-FIX',epoch_id:'E1',actor_id:'FIX-P',actor_visible_revision:1,choice_id:'WAIT-1',row_id:'WAIT',prepared_ms:100,command_id:'CMD1',...overrides};
 const {command_id,...selected}=pending;
 const view={version:'ActorViewM1A-v1',world_id:pending.world_id,epoch_id:pending.epoch_id,actor_id:pending.actor_id,actor_visible_revision:pending.actor_visible_revision,now_ms:pending.prepared_ms,
  calendar_version:'gregorian-ms-v1',display_date:'Fixture day',location:{anchor_id:'LOC-0001',label:'Apartment B2'},own_status:{},visible_facts:[],known_capabilities:[],active_activity:null,
  choices:[{...selected,row_version:'v1',expires_ms:pending.prepared_ms+100,label:'Wait',preview:{kind:'conditional'},warnings:[]}]};
 mutateView(view);
 let raw=null;
 createPendingActionJournal({getItemSync:()=>raw,setItemSync:(_,v)=>{raw=v;},removeItemSync:()=>{raw=null;}},{worldMode:mode,identity:identities[mode]}).write({view,selected,pending});
 return raw;
}
function withSlot(mode,patch,pending,fn,mutateView){
 const db=new DatabaseSync(':memory:');
 try{
  db.exec('CREATE TABLE preview_pending_v3(singleton INTEGER PRIMARY KEY,generation INTEGER,revision INTEGER,owner TEXT,bytes TEXT) STRICT');
  const row={generation:pending?1:0,revision:pending?2:0,owner:pending?'OWNER':null,bytes:pending?encode(mode,pending,mutateView):null,...patch};
  db.prepare('INSERT INTO preview_pending_v3 VALUES(1,?,?,?,?)').run(row.generation,row.revision,row.owner,row.bytes);
  const read=()=>db.prepare('SELECT * FROM preview_pending_v3').get();
  const port={exec:s=>db.exec(s),get:s=>db.prepare(s).get(),inTransaction:()=>db.isTransaction};
  const before=read();
  try{fn({db,port,read});}finally{assert.deepEqual(read(),before,'inspection must preserve journal bytes and counters');assert.equal(db.isTransaction,false,'inspection must close its own transaction');}
 }finally{db.close();}
}
const cases=[
 ['idle',{},null,'ready'],
 ['committed lost acknowledgement',{}, {},'pending'],
 ['superseded uncommitted',{}, {command_id:'OTHER'},'pending'],
 ['current uncommitted',{}, {command_id:'NEW',actor_visible_revision:3,choice_id:'WAIT-3',prepared_ms:300},'pending'],
 ['committed ID wrong choice',{}, {choice_id:'REST-1',row_id:'REST'},'unavailable'],
 ['committed ID wrong revision',{}, {actor_visible_revision:2,choice_id:'WAIT-2',prepared_ms:200},'unavailable'],
 ['noncanonical choice identity',{}, {command_id:'OTHER',choice_id:'WAIT-9'},'unavailable'],
 ['maximum safe generation',{generation:Number.MAX_SAFE_INTEGER},null,'unavailable'],
 ['maximum safe revision',{revision:Number.MAX_SAFE_INTEGER},null,'unavailable'],
 ['wrong preparation time',{}, {prepared_ms:101},'unavailable']
];
for(const mode of ['clock','legacy']){
 for(const [label,patch,pending,expected] of cases)test(mode+' '+label,()=>withSlot(mode,patch,pending,({port})=>assert.equal(inspect(port,{worldMode:mode}).state,expected)));
 test(mode+' terminal collision unchanged',()=>withSlot(mode,{}, {command_id:'REJECTED'},({port})=>{globalThis[scope].terminalIds=['REJECTED'];try{assert.equal(inspect(port,{worldMode:mode}).state,'unavailable');}finally{globalThis[scope].terminalIds=[];}}));
 test(mode+' caller transaction preserved',()=>withSlot(mode,{},null,({db,port})=>{db.exec('BEGIN');try{assert.equal(inspect(port,{worldMode:mode}).state,'unavailable');assert.equal(db.isTransaction,true);}finally{db.exec('ROLLBACK');}}));
}

const malformedViews=[
 ['scope-only',v=>{for(const k of Object.keys(v))if(!['world_id','epoch_id','actor_id','actor_visible_revision'].includes(k))delete v[k];}],
 ['missing choice',v=>{v.choices=[];}],
 ['choice preparation mismatch',v=>{v.choices[0].prepared_ms--;}],
 ['private status field',v=>{v.own_status.private_fact='secret';}],
 ['duplicate choice',v=>{v.choices.push({...v.choices[0]});}]
];
for(const mode of ['clock','legacy'])for(const [label,mutate] of malformedViews)test(mode+' malformed saved presentation: '+label,()=>withSlot(mode,{}, {},({port})=>assert.equal(inspect(port,{worldMode:mode}).state,'unavailable'),mutate));
