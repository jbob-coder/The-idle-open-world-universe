// Actual platform and KV binding control flow with synthetic native, registry and host ports.
// Actual file-backed KV checks are in check_clean_install_kv_review.mjs.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
function factory(source,name,params,args){return new Function(...params,source.replace(/^import .*;\s*$/gm,'').replace(/^export /gm,'')+'\nreturn '+name+';')(...args);}
async function run(platformSrc,kvSrc,clone){
const clock={name:'godseed-b2-clock-preview-v1.db',seed:'M1A-FIXTURE-clock-v1',appId:0x47535032},legacy={name:'godseed-b2-preview-v1.db',seed:'M1A-FIXTURE-v1',appId:0x47535031},epoch='E-'+'a'.repeat(32),dir='/app',lockName=dir+'/godseed-host-lock.db',kvPath=dir+'/SQLite/ExpoSQLiteStorage',legacyPath=dir+'/'+legacy.name,clockPath=dir+'/'+clock.name;
const check=(ok,m)=>{if(!ok)throw Error(m||'assertion');};
const kvFactory=factory(kvSrc,'createLegacyKvBinding',['legacyKvPort'],[()=>{throw Error('unexpected legacy DB open');}]);
function setup(options={}){
 let tx=false,registry=options.registry??null,version=options.version??4,openPhase='new',created=0,reservations=0,hostCalls=0,starts=0,closed=0,kvOpens=0,playing=false,files=new Set(options.files??[]),live=true;
 const lock={exec(sql){if(sql==='BEGIN IMMEDIATE'){check(!tx);tx=true;}else if(sql==='ROLLBACK'){check(tx);tx=false;}},get:()=>({name:'main',file:lockName}),run(){},inTransaction:()=>tx};
 const db={get:()=>({user_version:version}),inTransaction:()=>false};
 function connection(){return {state:()=>openPhase,open(mode,acquire){check(acquire(lock));openPhase='open';return {db,lockDb:lock};},openFreshLock(){openPhase='open';return {lockDb:lock};},createFreshClock({expectedEpoch,verifyReservation}){check(tx&&expectedEpoch===epoch&&verifyReservation()===true);files.add(clockPath);created++;return {db,lockDb:lock};},closeWorldWhileLocked(){check(tx);},closeAfterHost(){check(!tx);openPhase='closed';closed++;}};}
 const reserve=(l,o)=>{check(l===lock&&!tx&&o.assertRetired()&&o.targetAbsent());reservations++;registry=epoch;if(options.appearAfterReserve)files.add(kvPath);return Object.freeze({epoch});};
 const readReserved=(l,o)=>{check(l===lock&&tx&&o.assertExclusive()&&registry===epoch&&(!o.expectedReservation||o.expectedReservation.epoch===epoch),'missing authenticated reservation');return registry;};
 const make=factory(platformSrc,'createPlatformComposition',['createNativeHostConnections','createLegacyKvBinding','reserveFreshClockEpoch','readReservedClockEpoch','resolveClockAdmissionEpoch','validateAgeFreeProfile','structuredClone'],[connection,kvFactory,reserve,readReserved,(l,o)=>{check(o.assertExclusive());return registry??'E1';},p=>p?.name==='Jack',clone]);
 const platform=make({sqlite:{defaultDatabaseDirectory:dir+'/SQLite',openDatabaseSync(){kvOpens++;throw Error('must not create KV');}},documentUri:'file:///app',exists:p=>files.has(p),identityFor:m=>m==='clock'?clock:legacy,assertLegacyRetired:()=>live,prepareHostLock(){},openUnifiedHost:async o=>{hostCalls++;if(o.freshAdmission)check(o.freshAdmission.assertPrepared(db,lock,o.expectedReservation));else check(o.existingAdmission.assertPrepared(db,lock));
 check(o.journal.readRaw()===null,'journal not verified empty');
 return {state:()=>({status:playing?'playing':'ready'}),completeProfile(){},startGameplay(){starts++;playing=true;return Object.fromEntries(['state','refresh','select','cancel','continue','move','send'].map(k=>[k,()=>({})]));},close(){check(o.beforeRelease(db,lock));lock.exec('ROLLBACK');}};},makeOwner:()=> 'H-'+(hostCalls+1),makeCommandId:()=> 'M-a',makeEpoch:()=>epoch,freshNative:connection,freshFixture:{version:'npc-m1a-synthetic-v0.3'}});
 return {platform,files,lose:()=>{live=false;},counts:()=>({tx,created,reservations,hostCalls,starts,closed,kvOpens})};
}
async function reject(p){let caught=false;try{await p;}catch{caught=true;}check(caught,'expected refusal');}
function throws(fn){let caught=false;try{fn();}catch{caught=true;}check(caught,'expected refusal');}
const tests=[
['fresh without legacy KV creates and closes without manufacturing database',async()=>{const f=setup();check((await f.platform.createFreshClock({name:'Jack'})).status==='open');f.platform.startGameplay();f.platform.close();const c=f.counts();check(c.created===1&&c.reservations===1&&c.closed===1&&c.kvOpens===0&&!c.tx&&!f.files.has(kvPath));}],
['existing Legacy data forbids missing KV before fresh reservation',async()=>{const f=setup({files:[legacyPath]});await reject(f.platform.createFreshClock({name:'Jack'}));check(f.counts().reservations===0&&f.counts().created===0&&f.platform.state()==='quarantined');}],
['sidecar-only KV prevents fresh reservation',async()=>{const f=setup({files:[kvPath+'-wal']});await reject(f.platform.createFreshClock({name:'Jack'}));check(f.counts().reservations===0&&f.counts().created===0);}],
['KV appearance between reserve and file creation retains reservation and blocks file',async()=>{const f=setup({appearAfterReserve:true});await reject(f.platform.createFreshClock({name:'Jack'}));check(f.counts().reservations===1&&f.counts().created===0&&f.counts().tx&&f.platform.state()==='quarantined');}],
['authenticated fresh V4 reopens without KV',async()=>{const f=setup({registry:epoch,files:[clockPath]});check((await f.platform.open('clock')).status==='open');f.platform.startGameplay();f.platform.close();check(f.counts().created===0&&f.counts().kvOpens===0&&f.counts().closed===1);}],
['historical Clock missing KV is not accepted',async()=>{const f=setup({files:[clockPath]});await reject(f.platform.open('clock'));check(f.platform.state()==='quarantined'&&f.counts().starts===0);}],
['non-V4 Clock missing KV is not accepted even with reservation',async()=>{const f=setup({registry:epoch,version:3,files:[clockPath]});await reject(f.platform.open('clock'));check(f.platform.state()==='quarantined'&&f.counts().starts===0);}],
['Legacy open missing KV remains refused',async()=>{const f=setup({files:[legacyPath]});await reject(f.platform.open('legacy'));check(f.counts().hostCalls===0&&f.counts().kvOpens===0);}],
['existing V4 with Legacy file and missing KV is not accepted',async()=>{const f=setup({registry:epoch,files:[clockPath,legacyPath]});await reject(f.platform.open('clock'));check(f.counts().starts===0);}],
['late KV appearance blocks gameplay publication and keeps lock',async()=>{const f=setup({registry:epoch,files:[clockPath]});await f.platform.open('clock');const game=f.platform.startGameplay();f.files.add(kvPath);throws(()=>game.continue());check(f.platform.state()==='quarantined'&&f.counts().tx);f.files.delete(kvPath);throws(()=>game.state());}],
['late legacy sidecar blocks gameplay publication',async()=>{const f=setup({registry:epoch,files:[clockPath]});await f.platform.open('clock');f.files.add(legacyPath+'-journal');throws(()=>f.platform.hostState());check(f.platform.state()==='quarantined'&&f.counts().tx);}]
];const out=[];for(const [name,test] of tests){try{await test();out.push({name,pass:true});}catch(e){out.push({name,pass:false,error:String(e)});}}return out;
}
const results=await run(readFileSync(new URL('./platform_composition_candidate.mjs',import.meta.url),'utf8'),readFileSync(new URL('./legacy_kv_binding_candidate.mjs',import.meta.url),'utf8'),structuredClone);
console.log(JSON.stringify(results,null,2));assert.equal(results.filter(r=>r.pass).length,11);assert.equal(results.length,11);
