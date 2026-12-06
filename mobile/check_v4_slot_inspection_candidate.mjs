// Scoped P02 adapter tests: actual SQLite transactions with isolated mocked
// world/terminal validators. NOT an end-to-end migration or native-device test.
import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {registerHooks} from 'node:module';
const target=new URL('./migrated_v4_slot_inspection_candidate.mjs',import.meta.url).href;
const scope=Symbol.for('godseed-p02-v4-inspector-fixture');
globalThis[scope]={profile:{name:'Demo'},root:{world_id:'W',world:{epoch_id:'E',player:{actor_id:'A'},now_ms:300},receipts:[{receipt:{start_ms:0}},{receipt:{start_ms:100}},{receipt:{start_ms:200}}],revision:3},terminalIds:[],failWorld:false,failTerminal:false};
const mod={
 './atomic_profile_migration_candidate.mjs':`export function readMigratedWorldRows(db,opts,version){const f=globalThis[Symbol.for('godseed-p02-v4-inspector-fixture')];if(f.failWorld||version!==4||!db.inTransaction())throw Error('invalid world');return {profile:f.profile,record:{bytes:JSON.stringify(f.root)}};}`,
 './terminal_rejection_candidate.mjs':`export const TERMINAL_VERSION=4;export function readTerminalIndex(db,opts,rows){if(globalThis[Symbol.for('godseed-p02-v4-inspector-fixture')].failTerminal)throw Error('bad terminal proof');return {byId:new Map(globalThis[Symbol.for('godseed-p02-v4-inspector-fixture')].terminalIds.map(id=>[id,{}]))};}`,
 './pending_action_journal.mjs':`export function createPendingActionJournal(port){return {read(){const value=JSON.parse(port.getItemSync());if(!value||!value.pending)throw Error('bad envelope');return value;}};}`,
 './preview_store.mjs':`export function previewIdentity(worldMode){if(!['clock','legacy'].includes(worldMode))throw Error('wrong world mode');return {name:'test.db',seed:'test',appId:1};}`
};
const hook=registerHooks({resolve(specifier,context,next){if(context.parentURL===target&&Object.hasOwn(mod,specifier))return {url:'data:text/javascript,'+encodeURIComponent(mod[specifier]),shortCircuit:true};return next(specifier,context);}});
let inspectMigratedV4SlotCandidate;
try{({inspectMigratedV4SlotCandidate}=await import(target));}finally{hook.deregister();}
const fixture=()=>{
 const sql=new DatabaseSync(':memory:');
 sql.exec('CREATE TABLE preview_pending_v3(singleton INTEGER PRIMARY KEY,generation INTEGER,revision INTEGER,owner TEXT,bytes TEXT); INSERT INTO preview_pending_v3 VALUES(1,0,0,NULL,NULL);');
 const port={exec:command=>sql.exec(command),get:(command)=>sql.prepare(command).get(),inTransaction:()=>sql.isTransaction};
 const row=()=>sql.prepare('SELECT * FROM preview_pending_v3').get();
 const put=(owner,bytes,generation=1,revision=1)=>sql.prepare('UPDATE preview_pending_v3 SET owner=?,bytes=?,generation=?,revision=? WHERE singleton=1').run(owner,bytes,generation,revision);
 const inspect=()=>inspectMigratedV4SlotCandidate(port,{worldMode:'clock',digest:()=>'',fixture:{},routeCatalog:{}});
 return {sql,port,row,put,inspect};
};
const pending=(overrides={})=>{
 const pending={world_id:'W',epoch_id:'E',actor_id:'A',actor_visible_revision:3,prepared_ms:300,command_id:'PENDING-1',row_id:'WAIT',choice_id:'WAIT-'+(overrides.actor_visible_revision??3),...overrides};
 const {command_id,...selected}=pending;
 const view={version:'ActorViewM1A-v1',world_id:pending.world_id,epoch_id:pending.epoch_id,actor_id:pending.actor_id,actor_visible_revision:pending.actor_visible_revision,now_ms:pending.prepared_ms,
  calendar_version:'gregorian-ms-v1',display_date:'Fixture day',location:{anchor_id:'LOC-0001',label:'Apartment B2'},own_status:{},visible_facts:[],known_capabilities:[],active_activity:null,
  choices:[{...selected,row_version:'v1',expires_ms:pending.prepared_ms+100,label:'Wait',preview:{kind:'conditional'},warnings:[]}]};
 return JSON.stringify({view,selected,pending});
};
function run(title,fn){test(title,()=>{const f=fixture();try{fn(f);}finally{f.sql.close();}});}
run('ready valid V4 slot is read-only',f=>{const before=f.row();assert.deepEqual(f.inspect(),{state:'ready',name:'Demo',profileMissing:false});assert.deepEqual(f.row(),before);assert.equal(f.sql.isTransaction,false);});
run('occupied empty lease is recognized without mutating it',f=>{f.put('OWNER',null);const before=f.row();assert.deepEqual(f.inspect(),{state:'occupied',name:'Demo',profileMissing:false});assert.deepEqual(f.row(),before);});
run('pending lease remains pending and unmodified',f=>{f.put('OWNER',pending());const before=f.row();assert.deepEqual(f.inspect(),{state:'pending',name:'Demo',profileMissing:false});assert.deepEqual(f.row(),before);});
run('orphan pending bytes fail closed',f=>{f.put(null,pending());const before=f.row();assert.equal(f.inspect().state,'unavailable');assert.deepEqual(f.row(),before);});
run('foreign actor and future revision fail closed',f=>{for(const b of [pending({actor_id:'X'}),pending({actor_visible_revision:4})]){f.put('OWNER',b);assert.equal(f.inspect().state,'unavailable');}});
run('malformed pending and malformed owner fail closed',f=>{f.put('OWNER','garbage');assert.equal(f.inspect().state,'unavailable');f.put('bad owner!',pending());assert.equal(f.inspect().state,'unavailable');});
run('corrupt world or terminal ledger fails closed and leaves SQLite unchanged',f=>{for(const field of ['failWorld','failTerminal']){globalThis[scope][field]=true;const before=f.row();try{assert.equal(f.inspect().state,'unavailable');assert.deepEqual(f.row(),before);}finally{globalThis[scope][field]=false;}}});
run('never commits or rolls back a caller-owned transaction',f=>{f.sql.exec('BEGIN');try{const before=f.row();assert.equal(f.inspect().state,'unavailable');assert.deepEqual(f.row(),before);assert.equal(f.sql.isTransaction,true);}finally{f.sql.exec('ROLLBACK');}});
run('missing profile has no invented name',f=>{const original=globalThis[scope].profile;globalThis[scope].profile=null;try{assert.deepEqual(f.inspect(),{state:'ready',name:null,profileMissing:true});}finally{globalThis[scope].profile=original;}});

run('pending ID already in terminal rejection ledger fails closed',f=>{
 f.put('OWNER',pending());const before=f.row();globalThis[scope].terminalIds=['PENDING-1'];
 try{assert.equal(f.inspect().state,'unavailable');assert.deepEqual(f.row(),before);}finally{globalThis[scope].terminalIds=[];}
});
run('current pending with impossible checkpoint time fails closed',f=>{
 f.put('OWNER',pending({prepared_ms:999}));const before=f.row();
 assert.equal(f.inspect().state,'unavailable');assert.deepEqual(f.row(),before);
});
run('superseded pending preserves historical prepare instant for recovery',f=>{
 f.put('OWNER',pending({actor_visible_revision:1,prepared_ms:100}));const before=f.row();
 assert.equal(f.inspect().state,'pending');assert.deepEqual(f.row(),before);
});
