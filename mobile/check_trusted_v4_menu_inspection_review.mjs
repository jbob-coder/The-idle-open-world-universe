// Review-only exact inspector, registry and menu source; simulated SQL/domain ports.
// No real SQLite, filesystem, Expo or Android authority verification.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolveClockAdmissionEpoch,EPOCH_RESERVATION_SCHEMA} from './durable_epoch_reservation_candidate.mjs';
import {projectMigratedSlotSummary,canCreatePreview,canOpenMigratedPreview} from './saved_previews.mjs';
const src=readFileSync(new URL('./migrated_v4_slot_inspection_candidate.mjs',import.meta.url),'utf8');
const epoch='E-'+'a'.repeat(32),ids={legacy:{name:'godseed-b2-preview-v1.db',appId:0x47535031},clock:{name:'godseed-b2-clock-preview-v1.db',appId:0x47535032}};
function fixture(mode='clock'){
 const flags={present:true,sidecar:false,registry:true,reserved:epoch,held:true,authority:true,queryOnly:1,schema:4,legacyRaw:null,foreign:false,profile:{name:'Jack'},owner:null,readFail:false,rollbackFail:false,worldBusy:false,allowHistoricalClock:true,mutatePresence:false,lockPath:'/data/godseed-host-lock.db',schemaBad:false};
 let tx=false,reads=[],writes=[],probes=0;
 const lockDb={inTransaction:()=>flags.held,get(q){if(q==='PRAGMA database_list')return {name:'main',file:flags.lockPath};if(q==='PRAGMA application_id')return {application_id:0x47534c4b};if(q==='PRAGMA user_version')return {user_version:1};if(q==='PRAGMA journal_mode')return {journal_mode:'delete'};if(q==='PRAGMA synchronous')return {synchronous:3};if(q.includes('FROM host_lock'))return {singleton:1,scope:'godseed-preview-host-v1'};if(q.includes('sqlite_master'))return flags.registry?{type:'table',sql:flags.schemaBad?'bad':EPOCH_RESERVATION_SCHEMA}:null;if(q.includes('FROM clock_epoch_reservation'))return flags.reserved?{singleton:1,epoch:flags.reserved}:null;throw Error(q);}};
 const db={inTransaction:()=>tx||flags.worldBusy,exec(q){writes.push(q);if(q==='BEGIN'){if(tx)throw Error('busy');tx=true;}else if(q==='COMMIT')tx=false;else if(q==='ROLLBACK'){if(flags.rollbackFail)throw Error('rollback');tx=false;}else throw Error('unexpected write');},get(q){if(q==='PRAGMA query_only')return {query_only:flags.queryOnly};if(q==='PRAGMA database_list')return {name:'main',file:flags.foreign?'/wrong/'+ids[mode].name:'/data/'+ids[mode].name};if(q==='PRAGMA application_id')return {application_id:ids[mode].appId};if(q==='PRAGMA user_version')return {user_version:flags.schema};if(q.includes('FROM preview_pending_v3'))return {generation:flags.owner?1:0,revision:flags.owner?1:0,owner:flags.owner,bytes:null};throw Error(q);}};
 const make=new Function('readMigratedWorldRows','readTerminalIndex','TERMINAL_VERSION','createPendingActionJournal','previewIdentity','createNarrativePlayerFlow','resolveClockAdmissionEpoch','projectMigratedSlotSummary',src.replace(/^import .*;\n/gm,'').replace(/^export /gm,'')+'\nreturn inspectTrustedV4MenuSlot;');
 const inspect=make((d,o,v)=>{reads.push({epoch:o.expectedEpoch,fixture:o.fixture?.version,version:v});if(flags.readFail)throw Error('read failure');return {profile:flags.profile}},()=>({byId:new Map()}),4,()=>{throw Error('unexpected pending decode')},m=>ids[m],()=>{throw Error('unexpected flow')},resolveClockAdmissionEpoch,projectMigratedSlotSummary);
 return {flags,reads,writes,db,lockDb,run:(override={})=>inspect({lockDb,db:flags.present?db:null,worldMode:mode,exists:p=>{if(/-(journal|wal|shm)$/.test(p))return flags.sidecar;probes++;return flags.mutatePresence&&probes>1?!flags.present:flags.present;},readLegacyRaw:()=>flags.legacyRaw,assertExclusive:()=>flags.authority,fixture:{version:'npc-m1a-synthetic-v0.2'},freshFixture:{version:'npc-m1a-synthetic-v0.3'},allowHistoricalClock:flags.allowHistoricalClock,...override})};
}
const unavailable=f=>assert.equal(f.run().state,'unavailable');
test('fresh scope derives only from registry and uses fresh fixture',()=>{const f=fixture();assert.equal(f.run().state,'ready');assert.deepEqual(f.reads,[{epoch,fixture:'npc-m1a-synthetic-v0.3',version:4}]);assert.deepEqual(f.writes,['BEGIN','COMMIT']);});
test('historical Clock requires policy and historical fixture',()=>{const f=fixture();f.flags.registry=false;assert.equal(f.run().state,'ready');assert.equal(f.reads[0].epoch,'E1');assert.equal(f.reads[0].fixture,'npc-m1a-synthetic-v0.2');f.flags.allowHistoricalClock=false;unavailable(f);});
test('legacy stays E1 when Clock reservation exists',()=>{const f=fixture('legacy');assert.equal(f.run().state,'ready');assert.equal(f.reads[0].epoch,'E1');});
test('empty unreserved slot allows menu creation; reserved missing slot blocks',()=>{const f=fixture();f.flags.present=false;const a=f.run();assert.equal(a.state,'unavailable');f.flags.reserved=null;const b=f.run();assert.equal(b.state,'absent');assert.equal(canCreatePreview({legacy:b,clock:b},'clock'),true);assert.equal(canCreatePreview({legacy:b,clock:a},'clock'),false);assert.deepEqual(f.writes,[]);});
test('orphan sidecars and unknown probe refuse absence and existing slot',()=>{for(const present of [true,false])for(const sidecar of [true,undefined]){const f=fixture();Object.assign(f.flags,{present,sidecar,reserved:null});unavailable(f);assert.equal(f.writes.length,0);}});
test('legacy pending bytes and unknown journal refuse inspection',()=>{for(const legacyRaw of ['pending',undefined,{}]){const f=fixture();f.flags.legacyRaw=legacyRaw;unavailable(f);assert.equal(f.reads.length,0);}});
test('non-read-only or foreign world cannot be inspected',()=>{for(const flags of [{queryOnly:0},{foreign:true},{schema:2},{schema:3},{worldBusy:true}]){const f=fixture();Object.assign(f.flags,flags);unavailable(f);assert.equal(f.writes.length,0);}});
test('invalid lock and malformed registry refuse even absent slot',()=>{for(const flags of [{held:false},{authority:false},{lockPath:'/wrong.db'},{schemaBad:true}]){const f=fixture();Object.assign(f.flags,{...flags,present:false});unavailable(f);}});
test('occupied or missing-profile slot cannot be admitted',()=>{const f=fixture();f.flags.owner='H';const a=f.run();assert.equal(a.state,'occupied');f.flags.owner=null;f.flags.profile=null;const b=f.run();assert.equal(b.state,'profile-required');assert.equal(canOpenMigratedPreview({legacy:{state:'absent'},clock:a},'clock'),false);assert.equal(canOpenMigratedPreview({legacy:{state:'absent'},clock:b},'clock'),false);});
test('read failure rolls back; unresolved rollback not classified ready',()=>{const f=fixture();f.flags.readFail=true;unavailable(f);assert.deepEqual(f.writes,['BEGIN','ROLLBACK']);const g=fixture();Object.assign(g.flags,{readFail:true,rollbackFail:true});unavailable(g);assert.equal(g.db.inTransaction(),true);});
test('changed file presence after inspection fails closed',()=>{for(const present of [true,false]){const f=fixture();Object.assign(f.flags,{present,reserved:null,mutatePresence:true});unavailable(f);}});

const sdkKv='/data/SQLite/ExpoSQLiteStorage',legacyPath='/data/'+ids.legacy.name,clockPath='/data/'+ids.clock.name;
function cleanInstall(mode,{clock=false,registered=false,extra=[],kv=false}={}){
 const f=fixture(mode);Object.assign(f.flags,{present:mode==='clock'&&clock,registry:registered,reserved:registered?epoch:null});
 const files=new Set([...extra,...clock?[clockPath]:[],...kv?[sdkKv]:[]]);let rawReads=0;
 const opts={legacyKvPath:sdkKv,exists:p=>files.has(p),readLegacyRaw:()=>{rawReads++;if(!files.has(sdkKv))throw Error('missing KV must not be opened');return f.flags.legacyRaw;}};
 return {f,files,opts,run:patch=>f.run({...opts,...patch}),rawReads:()=>rawReads};
}
test('clean installation proves both absent slots without creating KV',()=>{
 const a=cleanInstall('legacy'),b=cleanInstall('clock');const saves={legacy:a.run(),clock:b.run()};
 assert.equal(saves.legacy.state,'absent');assert.equal(saves.clock.state,'absent');assert.equal(canCreatePreview(saves,'clock'),true);assert.equal(a.rawReads()+b.rawReads(),0);assert.deepEqual(b.f.writes,[]);
});
test('fresh registered V4 Clock and absent Legacy allow cold Continue without KV',()=>{
 const a=cleanInstall('legacy',{clock:true,registered:true}),b=cleanInstall('clock',{clock:true,registered:true});const saves={legacy:a.run(),clock:b.run()};
 assert.equal(saves.legacy.state,'absent');assert.equal(saves.clock.state,'ready');assert.equal(canOpenMigratedPreview(saves,'clock'),true);assert.equal(b.f.reads[0].epoch,epoch);assert.equal(a.rawReads()+b.rawReads(),0);
});
test('missing KV never authorizes historical world or unresolved reservation',()=>{
 for(const mode of ['legacy','clock'])for(const options of [{clock:true},{registered:true},{extra:[legacyPath]},{extra:[legacyPath+'-wal']},{extra:[clockPath+'-journal']},{extra:[sdkKv+'-shm']}]){
  const f=cleanInstall(mode,options);assert.equal(f.run().state,'unavailable');assert.equal(f.rawReads(),0);
 }
});
test('missing KV requires explicit canonical SDK path and verified boolean probes',()=>{
 const f=cleanInstall('clock');for(const patch of [{legacyKvPath:null},{legacyKvPath:'/else/SQLite/ExpoSQLiteStorage'},{exists:p=>p===sdkKv?undefined:false}])assert.equal(f.run(patch).state,'unavailable');
});
test('existing KV retains real reader and rejects pending bytes',()=>{
 const f=cleanInstall('clock',{clock:true,registered:true,kv:true});assert.equal(f.run().state,'ready');assert.equal(f.rawReads(),2);f.f.flags.legacyRaw='pending';assert.equal(f.run().state,'unavailable');assert.equal(f.rawReads(),3);
});
test('late file or sidecar appearance during read-only audit is unavailable',()=>{
 for(const late of [sdkKv,sdkKv+'-wal',legacyPath,legacyPath+'-journal',clockPath+'-shm']){
  const f=cleanInstall('clock',{clock:true,registered:true});
  const result=f.run({exists:p=>f.files.has(p)||f.f.reads.length>0&&p===late});assert.equal(result.state,'unavailable');assert.equal(f.rawReads(),0);
 }
});
test('KV loss or clock presence change during audit does not classify ready',()=>{
 const a=cleanInstall('clock',{clock:true,registered:true,kv:true});assert.equal(a.run({exists:p=>a.files.has(p)&&!(p===sdkKv&&a.f.reads.length>0)}).state,'unavailable');
 const b=cleanInstall('clock',{clock:true,registered:true});assert.equal(b.run({exists:p=>b.files.has(p)&&!(p===clockPath&&b.f.reads.length>0)}).state,'unavailable');
});
test('fresh missing KV still requires real V4 profile and query-only audit',()=>{
 for(const flags of [{schema:3},{queryOnly:0},{foreign:true},{profile:null},{owner:'H'}]){
  const f=cleanInstall('clock',{clock:true,registered:true});Object.assign(f.f.flags,flags);
  const result=f.run();assert.equal(canOpenMigratedPreview({legacy:{state:'absent'},clock:result},'clock'),false);
 }
});
