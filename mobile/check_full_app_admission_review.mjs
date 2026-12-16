// Full-path review gate. Only disposable Node SQLite files and real game modules.
// Expo-shaped file/SQLite wrappers and isolated test retirement authority are NOT Android proof.
import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,mkdirSync,existsSync,openSync,closeSync,readFileSync,writeFileSync,rmSync,statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {createHash,randomUUID} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {createNativeMenuInspection} from './native_menu_inspection_candidate.mjs';
import {createP02UiController} from './p02_ui_controller.mjs';
import {reviewScopeEvidence,isolatedReviewScope} from './p02_review_scope.mjs';
import {createUiPreferencesBootstrap} from './ui_preferences_bootstrap_candidate.mjs';
import {UI_SETTINGS_DB,UI_PREF_KEY} from './ui_preferences_import_candidate.mjs';
import {GUIDE_KEY} from './opening_guide.mjs';
import {nativeInspectionFileInfo} from './readonly_snapshot_candidate.mjs';
import {novelPassage} from './b2_novel.mjs';
import {createNarrativeSetup} from './narrative_setup_review.mjs';
import {projectApprovedStatus} from './approved_status_model.mjs';
import {normalizeClockFeatureReview} from './clock_feature_review_options.mjs';
import {createSkeletonFeatureReview,createSkeletonNarrativeDiscoveryReview} from './skeleton_feature_review.mjs';
import {previewIdentity} from './preview_store.mjs';
import {createNativeHostConnections} from './native_host_connections_candidate.mjs';
import {createPlatformComposition} from './platform_composition_candidate.mjs';
import {openUnifiedPreviewHostCandidate,prepareHostLockCandidate,HOST_LOCK_FILENAME} from './unified_preview_host_candidate.mjs';
import {newAgeFreeDraft,ageFreeProfileFromDraft,submitAgeFreeCreation} from './age_free_creation.mjs';
import {canCreatePreview,canOpenMigratedPreview,openFreshMigratedPreview,openExistingMigratedPreview} from './saved_previews.mjs';
const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const fixture=load('../data/npcs/m1a_synthetic.json'),freshFixture=load('../data/npcs/m1a_synthetic_agefree.review.json'),routeCatalog=load('../data/world/local_route_design.json');
const digest=b=>createHash('sha256').update(b).digest('hex');
const definition=load('../data/abilities/meteorite_encounter_v01.review.json');
const catalog=load('../data/abilities/contact_bias_playtest_catalog_v01.review.json');
const policy=load('../data/abilities/contact_bias_playtest_mastery_v01.review.json');
const healthPolicy=load('../data/health/h1_synthetic_policy.review.json');
const encounterDefinition=load('../data/combat/m3_sparring_fixture.review.json');
// Execute the actual Expo binding body with explicit SDK-shaped ports; no Expo runtime claim.
const nativeSource=readFileSync(new URL('./native_platform_composition_candidate.js',import.meta.url),'utf8');
const nativeFactory=new Function('SQLite','File','Paths','randomUUID','sha256','previewIdentity','prepareHostLockCandidate','openUnifiedPreviewHostCandidate','createPlatformComposition','createNativeHostConnections','createNativeMenuInspection','nativeInspectionFileInfo','novelPassage','fixture','freshFixture','routeCatalog','normalizeClockFeatureReview','createSkeletonFeatureReview','definition','catalog','policy','healthPolicy','encounterDefinition',nativeSource.replace(/^import .*;\n/gm,'').replace(/^export /gm,'')+'\nreturn createAndroidPlatformComposition;');
const draft={...newAgeFreeDraft(),name:'Rowan',background:'family',allocation:{'0:0':6},alignment:'Undefined'},profile=ageFreeProfileFromDraft(draft);
// Node 22 has no deserialize API. Use real Python SQLite memory deserialization
// for each query against identical captured bytes; transaction/SDK handle semantics are injected.
const PY_MEMORY=`import sqlite3,sys,json,base64
q=json.load(sys.stdin)
c=sqlite3.connect(':memory:')
try:
 c.deserialize(base64.b64decode(q['bytes']))
 c.row_factory=sqlite3.Row
 c.execute('PRAGMA query_only=ON')
 c.execute('PRAGMA trusted_schema=OFF')
 print(json.dumps([dict(r) for r in c.execute(q['sql'],q['params']).fetchall()]))
finally:
 c.close()
`;
function memoryPort(bytes,options){
 assert.equal(options.useNewConnection,true);const encoded=Buffer.from(bytes).toString('base64');let tx=false,closed=false,configured=false;
 const query=(sql,...params)=>{assert.ok(!closed&&configured);const p=spawnSync('python3',['-c',PY_MEMORY],{input:JSON.stringify({bytes:encoded,sql,params}),encoding:'utf8',maxBuffer:16*1024*1024});assert.equal(p.status,0,p.stderr);return JSON.parse(p.stdout);};
 return {execSync(sql){assert.ok(!closed);if(sql==='PRAGMA query_only=ON; PRAGMA trusted_schema=OFF'){configured=true;return;}if(sql==='BEGIN'){assert.equal(tx,false);tx=true;}else if(sql==='COMMIT'||sql==='ROLLBACK'){assert.equal(tx,true);tx=false;}else throw Error('unexpected snapshot SQL');},getFirstSync:(s,...p)=>query(s,...p)[0]??null,getAllSync:query,isInTransactionSync:()=>tx,closeSync(){assert.equal(tx,false);closed=true;}};
}
function setup(t,withKv){
 const dir=mkdtempSync(join(tmpdir(),'gs-full-app-')),directory=join(dir,'SQLite'),kvPath=join(directory,'ExpoSQLiteStorage'),worldPath=join(dir,previewIdentity('clock').name),lockPath=join(dir,HOST_LOCK_FILENAME),handles=[];
 mkdirSync(directory);let creates=0,retirement=true,race=false,probeFault=null,byteHook=null;const opens=[],lifecycle=[];let closeFault=null;
 const held=()=>handles.some(h=>!h.closed&&h.path===lockPath&&h.db.isTransaction);
 const dbOpen=(path,readOnly=false,tracked=false)=>{const db=new DatabaseSync(path,{readOnly});const h={db,closed:false,path};handles.push(h);const close=()=>{if(tracked){lifecycle.push({op:'close',path,held:held()});if(closeFault===path)throw Error('injected physical close acknowledgement loss');}db.close();h.closed=true;};return {db,close,exec:s=>db.exec(s),get:(s,...p)=>db.prepare(s).get(...p)??null,run:(s,...p)=>db.prepare(s).run(...p),inTransaction:()=>db.isTransaction,execSync:s=>db.exec(s),getFirstSync:(s,...p)=>db.prepare(s).get(...p)??null,getAllSync:(s,...p)=>db.prepare(s).all(...p),runSync:(s,...p)=>db.prepare(s).run(...p),isInTransactionSync:()=>db.isTransaction,closeSync:close};};
 t.after(()=>{for(const h of handles.reverse()){if(h.closed)continue;if(h.db.isTransaction)h.db.exec('ROLLBACK');h.db.close();}rmSync(dir,{recursive:true,force:true});});
 // This fixture never instantiates a legacy gameplay writer. Not a production retirement mechanism.
 const retired=()=>retirement;
 const sqlite={defaultDatabaseDirectory:directory,openDatabaseSync(name,options,uri){assert.equal(options.useNewConnection,true);if(uri!==undefined)assert.equal(uri,pathToFileURL(dir).href);opens.push(name);const path=join(uri===undefined?directory:dir,name);lifecycle.push({op:'open',path,held:held()});return dbOpen(path,false,true);},deserializeDatabaseSync:memoryPort};
 const prefs=value=>{const p=dbOpen(kvPath);try{p.run('INSERT INTO storage VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value','godseed-ui-preferences-v1',value);}finally{p.close();}};
 if(withKv){const p=dbOpen(kvPath);try{p.exec('PRAGMA user_version=1; CREATE TABLE storage(key TEXT PRIMARY KEY NOT NULL,value TEXT);');}finally{p.close();}prefs('before');}
 const Paths={document:{uri:pathToFileURL(dir).href}};
 class File {
  constructor(base,name){this.path=typeof base==='string'?fileURLToPath(base):join(fileURLToPath(base.uri),name);}
  // Reproduce SDK exists versus info semantics, using disposable real files.
  get exists(){return existsSync(this.path)&&statSync(this.path).isFile()&&probeFault?.(this.path,creates)!=='denied';}
  info(){const fault=probeFault?.(this.path,creates);if(fault==='denied')throw Error('native read permission denied');if(fault==='malformed')return {exists:undefined};if(existsSync(this.path)&&!statSync(this.path).isFile())throw Error('native file type mismatch');return {exists:existsSync(this.path),uri:pathToFileURL(this.path).href,...existsSync(this.path)?{size:statSync(this.path).size}:{}};}
  bytesSync(){const bytes=readFileSync(this.path);byteHook?.(this.path);return bytes;}
  create(options){assert.deepEqual(options,{overwrite:false,intermediates:false});assert.equal(this.path,worldPath);if(race)writeFileSync(this.path,'preserve rival bytes',{flag:'wx'});closeSync(openSync(this.path,'wx'));creates++;}
 }
 const createAndroid=nativeFactory(sqlite,File,Paths,randomUUID,b=>createHash('sha256').update(b).digest(),previewIdentity,prepareHostLockCandidate,openUnifiedPreviewHostCandidate,createPlatformComposition,createNativeHostConnections,createNativeMenuInspection,nativeInspectionFileInfo,novelPassage,fixture,freshFixture,routeCatalog,normalizeClockFeatureReview,createSkeletonFeatureReview,definition,catalog,policy,healthPolicy,encounterDefinition);
 const platform=(preparePreferences=null,enableSkeletonFeatureReview=false,featureReview=null)=>createAndroid({assertLegacyRetired:retired,preparePreferences,enableSkeletonFeatureReview,featureReview});
 const appSource=readFileSync(new URL('./native_p02_review_app.js',import.meta.url),'utf8');
 const createApp=new Function('Platform','Paths','SQLite','isolatedReviewScope','reviewScopeEvidence','proveReviewDocumentUri','createAndroidPlatformComposition','createAndroidUiPreferences','createP02UiController','__DEV__',appSource.replace(/^import .*;\n/gm,'').replace(/^export /gm,'')+'\nreturn getP02ReviewApp;');
 const settings=opts=>createUiPreferencesBootstrap({sqlite,documentUri:opts.documentUri,fileFor:path=>({info:()=>new File(pathToFileURL(path).href).info(),bytesSync:()=>readFileSync(path),create:o=>{assert.equal(path,join(directory,UI_SETTINGS_DB));assert.deepEqual(o,{overwrite:false,intermediates:false});closeSync(openSync(path,'wx'));}}),directoryFor:path=>({info:()=>({exists:existsSync(path),uri:pathToFileURL(path).href})}),...opts});
 const makeApp=()=>createApp({OS:'android'},Paths,sqlite,()=>retired(),reviewScopeEvidence,()=>retired()?Paths.document.uri:null,createAndroid,settings,createP02UiController,false);
 // Test-only split: authenticate the fixed synthetic Android evidence using
 // the real JS scope and entrypoint. Map only that proved URI at the injected
 // composition/settings ports to the existing disposable physical directory.
 // No file or SQLite operation ever targets an Android package directory.
 const makeScopedApp=(mixed=false)=>{
  const root='/data/user/0/com.godseed.skeletonreview/files',documentUri='file://'+root+'/';
  const scopedPaths={document:{uri:documentUri}};
  const scopedSqlite={defaultDatabaseDirectory:(mixed?'/data/user/0/com.godseed.p02review/files':root)+'/SQLite'};
  const mapUri=uri=>{assert.ok(uri===documentUri||uri===null,'unexpected synthetic proof URI');return uri===null?null:Paths.document.uri;};
  const mapCompose=opts=>createAndroid({...opts,documentUri:mapUri(opts.documentUri)});
  const mapSettings=opts=>settings({...opts,documentUri:mapUri(opts.documentUri)});
  return createApp({OS:'android'},scopedPaths,scopedSqlite,isolatedReviewScope,reviewScopeEvidence,()=>retired()?documentUri:null,mapCompose,mapSettings,createP02UiController,false);
 };
 const record=()=>{const p=dbOpen(worldPath,true);try{return p.get('SELECT revision,bytes,digest FROM preview_record WHERE singleton=1');}finally{p.close();}};
 return {platform,makeApp,makeScopedApp,record,prefs,kvPath,worldPath,lockPath,creates:()=>creates,dir,opens,lifecycle,held,failClose:path=>{closeFault=path;},denyRetirement:()=>{retirement=false;},raceCreation:()=>{race=true;},faultProbe:fn=>{probeFault=fn;},onBytes:fn=>{byteHook=fn;}};
}
for(const withKv of [false,true])test('full native Clock admission, committed WAIT and cold Continue; SDK KV '+(withKv?'present':'absent'),async t=>{
 const f=setup(t,withKv),platform=f.platform(),saves=platform.inspectAll();assert.deepEqual(f.opens,[HOST_LOCK_FILENAME]);assert.equal(saves.legacy.state,'absent');assert.equal(saves.clock.state,'absent');assert.equal(canCreatePreview(saves,'clock'),true);
 const activeRef={current:null};
 const request=()=>submitAgeFreeCreation({profile,draft,operation:'create',mode:'clock',screen:'preview',busy:false,pending:false,canCreate:mode=>canCreatePreview(saves,mode),openFresh:p=>openFreshMigratedPreview({platform,activeRef,profile:p,inspectAll:platform.inspectAll})});
 const opened=await request();assert.equal(opened.status,'open');assert.deepEqual(opened.profile,profile);assert.equal(opened.model.view.revision,0);assert.equal(opened.model.recoveryRequired,false);
 await assert.rejects(request);assert.equal(f.creates(),1);
 if(withKv)f.prefs('during');
 const game=activeRef.current.session,choice=opened.model.view.choices.find(c=>c.id==='WAIT-0');assert.ok(choice,'real WAIT choice required');const initial=JSON.parse(f.record().bytes);
 const selected=game.select(choice.id);assert.equal(selected.selected,choice.id);assert.equal(selected.pending,false);assert.deepEqual(JSON.parse(f.record().bytes),initial,'selection must not commit');const state=await game.continue();assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,1);
 const committed=f.record(),root=JSON.parse(committed.bytes),epoch=initial.world.epoch_id;assert.match(epoch,/^E-[a-f0-9]{32}$/);assert.equal(root.world.epoch_id,epoch);assert.equal(root.receipts.length,1);assert.equal(root.world.now_ms,initial.world.now_ms+5000,'WAIT must advance exactly five fictional seconds');assert.equal(root.receipts[0].choice_id,choice.id);assert.equal(root.receipts[0].receipt.source_row_id,'WAIT');assert.equal(root.receipts[0].receipt.start_ms,initial.world.now_ms);assert.equal(root.receipts[0].receipt.end_ms,root.world.now_ms);assert.equal(root.receipts[0].receipt.epoch_id,epoch);
 platform.close();assert.equal(platform.state(),'idle');assert.throws(()=>game.state());
 const next=f.platform(),ref={current:null};const beforeWorld=readFileSync(f.worldPath),beforeKv=withKv?readFileSync(f.kvPath):null,openCount=f.opens.length;
 const cold=next.inspectAll();assert.equal(cold.clock.state,'ready');assert.equal(canOpenMigratedPreview(cold,'clock'),true);assert.deepEqual(f.opens.slice(openCount),[HOST_LOCK_FILENAME]);assert.deepEqual(readFileSync(f.worldPath),beforeWorld);if(withKv)assert.deepEqual(readFileSync(f.kvPath),beforeKv);
 const reopened=await openExistingMigratedPreview({platform:next,activeRef:ref,targetMode:'clock',inspectAll:next.inspectAll});assert.equal(reopened.status,'open');assert.deepEqual(reopened.profile,profile);assert.equal(reopened.model.view.revision,1);assert.deepEqual(reopened.model.passages,state.passages);assert.deepEqual(f.record(),committed);next.close();assert.equal(f.creates(),1);
 assert.equal(existsSync(join(f.dir,previewIdentity('legacy').name)),false);assert.equal(existsSync(f.kvPath),withKv);
 if(withKv){const db=new DatabaseSync(f.kvPath,{readOnly:true});try{assert.equal(db.prepare('SELECT value FROM storage WHERE key=?').get('godseed-ui-preferences-v1').value,'during');}finally{db.close();}}
});
test('native factory refuses creation without verified retirement before touching world or lock',async t=>{const f=setup(t,false);f.denyRetirement();const p=f.platform();await assert.rejects(()=>p.createFreshClock(profile),/legacy retirement lost/);assert.equal(p.state(),'quarantined');assert.equal(existsSync(f.worldPath),false);assert.equal(existsSync(f.lockPath),false);assert.equal(f.creates(),0);});
test('native factory refuses competing file creation without replacing rival bytes',async t=>{const f=setup(t,false);f.raceCreation();const p=f.platform();await assert.rejects(()=>p.createFreshClock(profile));assert.equal(p.state(),'quarantined');assert.equal(readFileSync(f.worldPath,'utf8'),'preserve rival bytes');assert.equal(f.creates(),0);});

for(const [label,suffix,fault,pattern] of [
 ['denied main','','denied',/native read permission denied/],
 ['denied sidecar','-wal','denied',/native read permission denied/],
 ['malformed main','','malformed',/unverified native file presence/],
 ['malformed sidecar','-shm','malformed',/unverified native file presence/]
])test('native strict probe: '+label+' cannot authorize fresh allocation',async t=>{
 const f=setup(t,false);f.faultProbe(path=>path===f.worldPath+suffix?fault:null);
 const p=f.platform();await assert.rejects(()=>p.createFreshClock(profile),pattern);
 assert.equal(p.state(),'quarantined');assert.equal(existsSync(f.worldPath),false);assert.equal(existsSync(f.lockPath),false);assert.equal(f.creates(),0);
});
test('native strict probe: directory at world path is not an absent file',async t=>{
 const f=setup(t,false);mkdirSync(f.worldPath);const p=f.platform();
 await assert.rejects(()=>p.createFreshClock(profile),/native file type mismatch/);
 assert.equal(p.state(),'quarantined');assert.ok(statSync(f.worldPath).isDirectory());assert.equal(existsSync(f.lockPath),false);assert.equal(f.creates(),0);
});
test('native strict probe: uncertain post-create info preserves file and reservation',async t=>{
 const f=setup(t,false);f.faultProbe((path,creates)=>path===f.worldPath&&creates>0?'malformed':null);
 const p=f.platform();await assert.rejects(()=>p.createFreshClock(profile),/unverified native file presence/);
 assert.equal(p.state(),'quarantined');assert.equal(f.creates(),1);assert.equal(readFileSync(f.worldPath).length,0);
 const db=new DatabaseSync(f.lockPath,{readOnly:true});try{assert.match(db.prepare('SELECT epoch FROM clock_epoch_reservation WHERE singleton=1').get().epoch,/^E-[a-f0-9]{32}$/);}finally{db.close();}
});

test('native menu blocks orphan sidecars without opening or changing source files',t=>{
 for(const suffix of ['-journal','-wal','-shm']){
  const f=setup(t,false),path=f.worldPath+suffix;writeFileSync(path,'preserve sidecar');const p=f.platform();
  assert.equal(p.inspectAll().clock.state,'unavailable');assert.deepEqual(f.opens,[]);assert.deepEqual(p.menuDiagnostic(),{primary:'source-presence',cleanup:null,outcome:'unavailable'});assert.equal(readFileSync(path,'utf8'),'preserve sidecar');assert.equal(existsSync(f.lockPath),false);
 }
});
test('native menu preserves historical world without dedicated lock',t=>{
 const f=setup(t,false);writeFileSync(f.worldPath,'historical evidence');const p=f.platform();
 assert.equal(p.inspectAll().clock.state,'unavailable');assert.deepEqual(f.opens,[]);assert.equal(readFileSync(f.worldPath,'utf8'),'historical evidence');assert.equal(existsSync(f.lockPath),false);
});
test('native menu rejects missing retirement before opening any file',t=>{
 const f=setup(t,false);f.denyRetirement();const p=f.platform();assert.equal(p.inspectAll().clock.state,'unavailable');assert.equal(p.state(),'quarantined');assert.deepEqual(f.opens,[]);assert.deepEqual(p.menuDiagnostic(),{primary:'scope',cleanup:'cleanup-authority',outcome:'quarantined'});
});
test('native menu rejects changed source bytes after valid snapshot and never opens source SQLite',async t=>{
 const f=setup(t,false),p=f.platform();assert.equal(p.inspectAll().clock.state,'absent');await p.createFreshClock(profile);p.close();
 const before=readFileSync(f.worldPath);let reads=0;f.onBytes(path=>{if(path===f.worldPath&&++reads===1){const changed=Buffer.from(before);changed[changed.length-1]^=1;writeFileSync(path,changed);}});
 const count=f.opens.length,menu=f.platform();assert.equal(menu.inspectAll().clock.state,'unavailable');assert.deepEqual(f.opens.slice(count),[HOST_LOCK_FILENAME]);assert.notDeepEqual(readFileSync(f.worldPath),before);
});
test('native menu rejects pending legacy KV and preserves original bytes',t=>{
 const f=setup(t,true),id=previewIdentity('clock'),db=new DatabaseSync(f.kvPath);try{db.prepare('INSERT INTO storage VALUES(?,?)').run('godseed-pending:'+id.name+':'+id.seed,'pending review bytes');}finally{db.close();}
 const bytes=readFileSync(f.kvPath),p=f.platform();assert.equal(p.inspectAll().clock.state,'unavailable');assert.deepEqual(f.opens,[HOST_LOCK_FILENAME]);assert.deepEqual(readFileSync(f.kvPath),bytes);
});

test('native menu authenticates dedicated lock before reading any world snapshot',async t=>{
 const f=setup(t,false),p=f.platform();assert.equal(p.inspectAll().clock.state,'absent');await p.createFreshClock(profile);p.close();
 const lock=new DatabaseSync(f.lockPath);try{lock.exec('PRAGMA application_id=42');}finally{lock.close();}
 const beforeWorld=readFileSync(f.worldPath),beforeLock=readFileSync(f.lockPath),count=f.opens.length;let reads=0;f.onBytes(()=>{reads++;});
 const menu=f.platform();assert.equal(menu.inspectAll().clock.state,'unavailable');assert.deepEqual(menu.menuDiagnostic(),{primary:'lock-registry',cleanup:null,outcome:'unavailable'});assert.equal(reads,0);assert.deepEqual(f.opens.slice(count),[HOST_LOCK_FILENAME]);
 assert.deepEqual(readFileSync(f.worldPath),beforeWorld);assert.deepEqual(readFileSync(f.lockPath),beforeLock);
});

test('native existing admission rejects rival lock before opening either writable source',async t=>{
 const f=setup(t,true),p=f.platform();assert.equal(p.inspectAll().clock.state,'absent');await p.createFreshClock(profile);p.close();
 const world=readFileSync(f.worldPath),kv=readFileSync(f.kvPath),rival=new DatabaseSync(f.lockPath);try{
  rival.exec('BEGIN IMMEDIATE');const start=f.opens.length,next=f.platform();await assert.rejects(()=>next.open('clock'),/locked|busy/i);
  assert.deepEqual(f.opens.slice(start),[HOST_LOCK_FILENAME]);assert.deepEqual(readFileSync(f.worldPath),world);assert.deepEqual(readFileSync(f.kvPath),kv);assert.equal(rival.isTransaction,true);
 }finally{rival.exec('ROLLBACK');rival.close();}
});
test('fresh and existing writable sources open and physically close only while dedicated lock held',async t=>{
 const f=setup(t,true),p=f.platform();assert.equal(p.inspectAll().clock.state,'absent');await p.createFreshClock(profile);p.close();const next=f.platform();await next.open('clock');next.close();
 const source=f.lifecycle.filter(e=>e.path===f.worldPath||e.path===f.kvPath);assert.ok(source.filter(e=>e.op==='open').length>=5);assert.ok(source.filter(e=>e.op==='close').length>=5);
 assert.ok(source.every(e=>e.held),JSON.stringify(source));assert.equal(f.held(),false);
});
test('failed physical world close preserves retained lock and blocks competing admission',async t=>{
 const f=setup(t,true),p=f.platform();assert.equal(p.inspectAll().clock.state,'absent');await p.createFreshClock(profile);f.failClose(f.worldPath);assert.throws(()=>p.close(),/physical close acknowledgement loss/);assert.equal(p.state(),'quarantined');assert.equal(f.held(),true);
 const rival=new DatabaseSync(f.lockPath);try{rival.exec('PRAGMA busy_timeout=0');assert.throws(()=>rival.exec('BEGIN IMMEDIATE'));}finally{rival.close();}
 await assert.rejects(()=>p.open('clock'));assert.equal(f.held(),true);
});
test('failed physical KV close preserves retained lock and world connection',async t=>{
 const f=setup(t,true),p=f.platform();assert.equal(p.inspectAll().clock.state,'absent');await p.createFreshClock(profile);const start=f.lifecycle.length;f.failClose(f.kvPath);assert.throws(()=>p.close(),/physical close acknowledgement loss/);
 assert.equal(p.state(),'quarantined');assert.equal(f.held(),true);assert.equal(f.lifecycle.slice(start).some(e=>e.op==='close'&&e.path===f.worldPath),false);
});

for(const withKv of [false,true])test('converged app caller: named settings and retained UI session survive close and cold Continue; legacy KV '+(withKv?'present':'absent'),async t=>{
 const f=setup(t,withKv),original=JSON.stringify({version:1,textSize:16,alignment:'justify',motion:true}),updated=JSON.stringify({version:1,textSize:24,alignment:'left',motion:false});
 if(withKv)f.prefs(original);
 const legacy=withKv?readFileSync(f.kvPath):null,getApp=f.makeApp(),app=getApp(),controller=app.controller;
 assert.equal(getApp(),app);assert.equal(getApp().controller,controller);assert.equal(controller.availability(),'missing');assert.deepEqual(app.platform.menuDiagnostic(),{primary:null,cleanup:null,outcome:'classified'});
 const settings=app.settings();assert.ok(settings);assert.equal(settings.getItemSync(UI_PREF_KEY),withKv?original:null);
 assert.deepEqual(f.opens,[HOST_LOCK_FILENAME,UI_SETTINGS_DB]);assert.equal(f.lifecycle.find(x=>x.path.endsWith(UI_SETTINGS_DB)).held,true);
 settings.setItemSync(UI_PREF_KEY,updated);settings.setItemSync(GUIDE_KEY,'dismissed');
 const opened=await controller.create(profile,draft);assert.equal(opened.status,'open');assert.equal(controller.retained(),true);
 const game=controller.session();assert.equal((await controller.open()).status,'resume');game.select('WAIT-0');const committed=await game.continue();assert.equal(committed.view.revision,1);
 assert.equal(controller.close(),true);assert.equal(controller.retained(),false);assert.equal(controller.availability(),'present');assert.equal(settings.getItemSync(UI_PREF_KEY),updated);
 const after=f.record();settings.close();const cold=f.makeApp()(),again=cold.controller;assert.equal(again.availability(),'present');assert.equal(cold.settings().getItemSync(UI_PREF_KEY),updated);assert.equal(cold.settings().getItemSync(GUIDE_KEY),'dismissed');
 const reopened=await again.open();assert.equal(reopened.status,'open');assert.deepEqual(reopened.model.passages,committed.passages);assert.deepEqual(f.record(),after);again.close();cold.settings().close();
 assert.equal(existsSync(f.kvPath),withKv);if(withKv)assert.deepEqual(readFileSync(f.kvPath),legacy);
});
test('converged app invalid UI preference import blocks only settings, not world creation',async t=>{
 const f=setup(t,true),before=readFileSync(f.kvPath),app=f.makeApp()();assert.equal(app.controller.availability(),'missing');assert.equal(app.settings(),null);assert.ok(app.settingsError());
 const opened=await app.controller.create(profile,draft);assert.equal(opened.status,'open');app.controller.close();assert.deepEqual(readFileSync(f.kvPath),before);
});
test('converged app denied authority never opens settings or world',t=>{
 const f=setup(t,false);f.denyRetirement();const app=f.makeApp()();assert.equal(app.controller.availability(),'blocked');assert.equal(app.settings(),null);assert.deepEqual(f.opens,[]);assert.match(app.startupDiagnosticText(),/primary=scope; cleanup=cleanup-authority; first-denied-scope=os=android;release=yes;document=other;sqlite=other;agreement=yes; last-scope=/);assert.ok(!app.startupDiagnosticText().includes(f.dir));assert.equal(app.nativeIdentityDiagnosticText(),'Native identity proof: first-denied=unverified; last=unverified; retained=no');
});

test('diagnostic path labels never authorize mixed aliases or reveal arbitrary paths',()=>{
 const root='/data/user/0/com.godseed.p02review/files',alias='/data/data/com.godseed.p02review/files';
 const matching={os:'android',development:false,documentUri:'file://'+root,databaseDirectory:root+'/SQLite'};
 const mixed={...matching,databaseDirectory:alias+'/SQLite'};
 assert.equal(isolatedReviewScope(matching),true);assert.equal(isolatedReviewScope(mixed),false);
 assert.match(reviewScopeEvidence(mixed),/document=user-zero;sqlite=data-alias;agreement=no$/);
 const foreign={...matching,documentUri:'file:///PRIVATE-FIXTURE-SECRET'};
 assert.equal(isolatedReviewScope(foreign),false);assert.ok(!reviewScopeEvidence(foreign).includes('PRIVATE-FIXTURE-SECRET'));
});
test('menu lock close fault retains quarantine diagnostic without reporting successful menu',t=>{
 const f=setup(t,false),p=f.platform();f.failClose(f.lockPath);
 assert.equal(p.inspectAll().clock.state,'unavailable');assert.equal(p.state(),'quarantined');
 assert.deepEqual(p.menuDiagnostic(),{primary:null,cleanup:'lock-close',outcome:'quarantined'});
 const count=f.opens.length;assert.equal(p.inspectAll().clock.state,'unavailable');assert.equal(f.opens.length,count);
});

// Disposable full-host opt-in; never operate on owner saves.
test('explicit pinned feature review: fresh roots, WAIT, read-only menu and cold reopen',async t=>{
 const f=setup(t,false),platform=f.platform(null,true),ref={current:null};
 assert.equal(platform.inspectAll().clock.state,'absent');
 const opened=await openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll});
 assert.equal(opened.status,'open');assert.equal(opened.model.view.revision,0);
 const root=JSON.parse(f.record().bytes);
 for(const key of ['economy','awakening','health','encounter'])assert.ok(root.world[key],key);
 const game=ref.current.session,choice=opened.model.view.choices.find(c=>c.id==='WAIT-0');
 assert.ok(choice);const initial=f.record();game.select(choice.id);assert.deepEqual(f.record(),initial);
 const state=await game.continue();assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,1);
 const committed=f.record();platform.close();
 const before=readFileSync(f.worldPath);
 const ordinary=f.platform();assert.equal(ordinary.inspectAll().clock.state,'unavailable');assert.deepEqual(readFileSync(f.worldPath),before);
 const cold=f.platform(null,true),ref2={current:null};assert.equal(cold.inspectAll().clock.state,'ready');assert.deepEqual(readFileSync(f.worldPath),before);
 const reopened=await openExistingMigratedPreview({platform:cold,activeRef:ref2,targetMode:'clock',inspectAll:cold.inspectAll});
 assert.equal(reopened.status,'open');assert.equal(reopened.model.view.revision,1);assert.deepEqual(reopened.model.passages,state.passages);assert.deepEqual(f.record(),committed);cold.close();
});
test('feature review must not reinterpret prior default Clock save',async t=>{
 const f=setup(t,false),old=f.platform();await old.createFreshClock(profile);old.close();
 const before=readFileSync(f.worldPath),newMode=f.platform(null,true);
 assert.equal(newMode.inspectAll().clock.state,'unavailable');assert.deepEqual(readFileSync(f.worldPath),before);
});

 // Unlike the platform(true) case above, the real app entrypoint must choose
 // feature admission from proved package scope, and the controller must reopen it.
test('proved skeleton app entrypoint selects pinned features and cold Continue',async t=>{
 const f=setup(t,false),getApp=f.makeScopedApp(),app=getApp(),controller=app.controller;
 assert.equal(app.scope(),true);assert.equal(controller.availability(),'missing');
 assert.match(app.nativeIdentityDiagnosticText(),/last=verified; retained=yes/);
 const opened=await controller.create(profile,draft);assert.equal(opened.status,'open');assert.equal(opened.model.view.revision,0);
 const initial=f.record(),root=JSON.parse(initial.bytes);
 for(const key of ['economy','awakening','health','encounter'])assert.ok(root.world[key],key);
 const game=controller.session();game.select('WAIT-0');assert.deepEqual(f.record(),initial);
 const state=await game.continue();assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,1);
 const committed=f.record();assert.equal(controller.close(),true);app.settings()?.close();
 const before=readFileSync(f.worldPath),cold=f.makeScopedApp()(),again=cold.controller;
 assert.equal(again.availability(),'present');assert.deepEqual(readFileSync(f.worldPath),before);
 const reopened=await again.open();assert.equal(reopened.status,'open');assert.equal(reopened.model.view.revision,1);
 assert.deepEqual(reopened.model.passages,state.passages);assert.deepEqual(f.record(),committed);
 assert.equal(again.close(),true);cold.settings()?.close();
 assert.equal(f.creates(),1);
});
test('mixed synthetic package scope denies app admission without touching disposable storage',t=>{
 const f=setup(t,false),app=f.makeScopedApp(true)();
 assert.equal(app.scope(),false);assert.equal(app.controller.availability(),'blocked');assert.equal(app.settings(),null);
 assert.deepEqual(f.opens,[]);assert.equal(f.creates(),0);
 assert.equal(existsSync(f.worldPath),false);assert.equal(existsSync(f.lockPath),false);
});

test('explicit V4 employment reapplication review: actual expiry, wages, purchase, cold reopen and wrong policy denial',async t=>{
 const f=setup(t,false);
 const features=createSkeletonFeatureReview({definition,catalog,policy,healthPolicy,encounterDefinition},digest);
 const reviewed=normalizeClockFeatureReview({...features,employmentReapplicationReview:true});
 const platform=f.platform(null,false,reviewed),ref={current:null};
 assert.equal(platform.inspectAll().clock.state,'absent');
 let opened=await openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll});
 assert.equal(opened.status,'open');
 const game=ref.current.session;
 let state=opened.model;
 const initial=JSON.parse(f.record().bytes);
 assert.match(initial.world.epoch_id,/^E-[a-f0-9]{32}$/);
 assert.equal(initial.world.employment_reapplication_review,true);
 assert.equal(initial.revision,0);
 const act=async(row,session=game)=>{
  const rev=state.view.revision,c=state.view.choices.find(x=>x.id===row+'-'+rev);
  assert.ok(c,'missing '+row);const before=f.record();session.select(c.id);assert.deepEqual(f.record(),before);
  state=await session.continue();assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,rev+1);
  return JSON.parse(f.record().bytes).receipts.at(-1).receipt;
 };
 for(const row of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME'])await act(row);
 const first=await act('APPLY_JOB'),old=JSON.parse(f.record().bytes).world.economy.jobOffer;
 assert.ok(state.view.choices.some(c=>c.id.startsWith('ACCEPT_JOB-')));
 for(const row of ['RETURN','RESUME','RESUME','RETURN','RESUME','REST_HOME','TRAVEL','RESUME','TRAVEL','RESUME','RESUME'])await act(row);
 assert.ok(!state.view.choices.some(c=>c.id.startsWith('ACCEPT_JOB-')));
 assert.ok(state.view.choices.some(c=>c.label==='Reapply for the maintenance job'));
 const renewed=await act('APPLY_JOB');
 assert.deepEqual(renewed.own_effects,first.own_effects);
 const economy=JSON.parse(f.record().bytes).world.economy;
 assert.equal(economy.employment_history.length,1);
 assert.deepEqual(economy.employment_history[0].offer,old);
 assert.notEqual(economy.jobOffer.id,old.id);
 await act('ACCEPT_JOB');await act('WORK_SHIFT');await act('BUY_SUPPLY');
 const committed=f.record(),root=JSON.parse(committed.bytes);
 assert.equal(root.world.economy.worker.agreement.paid_minor,30);
 assert.equal(root.world.economy.worker.accounts.worker.lots.reduce((n,l)=>n+l.amount_minor,0),10);
 assert.equal(root.world.economy.shop.inventory[0].quantity,1);
 assert.equal(root.world.epoch_id,initial.world.epoch_id);
 const passages=state.passages;platform.close();
 const file=readFileSync(f.worldPath),wrong=f.platform(null,true);
 assert.equal(wrong.inspectAll().clock.state,'unavailable');assert.deepEqual(readFileSync(f.worldPath),file);
 const cold=f.platform(null,false,reviewed),ref2={current:null};
 assert.equal(cold.inspectAll().clock.state,'ready');assert.deepEqual(readFileSync(f.worldPath),file);
 const reopened=await openExistingMigratedPreview({platform:cold,activeRef:ref2,targetMode:'clock',inspectAll:cold.inspectAll});
 assert.equal(reopened.status,'open');assert.deepEqual(reopened.model.passages,passages);assert.deepEqual(f.record(),committed);
 state=reopened.model;await act('WAIT',ref2.current.session);
 assert.equal(state.view.revision,root.revision+1);cold.close();assert.equal(f.creates(),1);
 console.log('V4 employment review: '+root.revision+' committed actions, wage30/purchase20/balance10; cold reopen and wrong-policy denial');
});

test('explicit V4 opening finance review: initial balance, expiry, wages, purchase and cold reopen',async t=>{
 const f=setup(t,false);
 const features=createSkeletonFeatureReview({definition,catalog,policy,healthPolicy,encounterDefinition},digest);
 const finance={version:1,policy_id:'TEST-OPEN-FUNDS',amount_minor:50};
 const reviewed=normalizeClockFeatureReview({...features,employmentReapplicationReview:true,openingFinanceReview:finance});
 const platform=f.platform(null,false,reviewed),ref={current:null};
 assert.equal(platform.inspectAll().clock.state,'absent');
 let opened=await openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll});
 assert.equal(opened.status,'open');
 const game=ref.current.session;
 let state=opened.model;
 const initial=JSON.parse(f.record().bytes);
 assert.match(initial.world.epoch_id,/^E-[a-f0-9]{32}$/);
 assert.equal(initial.world.employment_reapplication_review,true);
 assert.equal(initial.revision,0);
 assert.equal(initial.world.economy.worker.accounts.worker.lots[0].amount_minor,50);
 assert.equal(initial.world.economy.opening_finance.epoch_id,initial.world.epoch_id);
 assert.equal(initial.world.economy.opening_finance.policy_id,finance.policy_id);
 const act=async(row,session=game)=>{
  const rev=state.view.revision,c=state.view.choices.find(x=>x.id===row+'-'+rev);
  assert.ok(c,'missing '+row);const before=f.record();session.select(c.id);assert.deepEqual(f.record(),before);
  state=await session.continue();assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,rev+1);
  return JSON.parse(f.record().bytes).receipts.at(-1).receipt;
 };
 for(const row of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME'])await act(row);
 await act('BUY_SUPPLY');
 assert.equal(JSON.parse(f.record().bytes).world.economy.worker.accounts.worker.lots.reduce((n,l)=>n+l.amount_minor,0),30);
 const first=await act('APPLY_JOB'),old=JSON.parse(f.record().bytes).world.economy.jobOffer;
 assert.ok(state.view.choices.some(c=>c.id.startsWith('ACCEPT_JOB-')));
 for(const row of ['RETURN','RESUME','RESUME','RETURN','RESUME','REST_HOME','TRAVEL','RESUME','TRAVEL','RESUME','RESUME'])await act(row);
 assert.ok(!state.view.choices.some(c=>c.id.startsWith('ACCEPT_JOB-')));
 assert.ok(state.view.choices.some(c=>c.label==='Reapply for the maintenance job'));
 const renewed=await act('APPLY_JOB');
 assert.deepEqual(renewed.own_effects,first.own_effects);
 const economy=JSON.parse(f.record().bytes).world.economy;
 assert.equal(economy.employment_history.length,1);
 assert.deepEqual(economy.employment_history[0].offer,old);
 assert.notEqual(economy.jobOffer.id,old.id);
 await act('ACCEPT_JOB');await act('WORK_SHIFT');
 const committed=f.record(),root=JSON.parse(committed.bytes);
 assert.equal(root.world.economy.worker.agreement.paid_minor,30);
 assert.equal(root.world.economy.worker.accounts.worker.lots.reduce((n,l)=>n+l.amount_minor,0),60);
 assert.equal(root.world.economy.shop.inventory[0].quantity,1);
 assert.equal(root.world.epoch_id,initial.world.epoch_id);
 const passages=state.passages;platform.close();
 const file=readFileSync(f.worldPath),wrong=f.platform(null,false,normalizeClockFeatureReview({...features,employmentReapplicationReview:true,openingFinanceReview:{...finance,amount_minor:51}}));
 assert.equal(wrong.inspectAll().clock.state,'unavailable');assert.deepEqual(readFileSync(f.worldPath),file);
 const cold=f.platform(null,false,reviewed),ref2={current:null};
 assert.equal(cold.inspectAll().clock.state,'ready');assert.deepEqual(readFileSync(f.worldPath),file);
 const reopened=await openExistingMigratedPreview({platform:cold,activeRef:ref2,targetMode:'clock',inspectAll:cold.inspectAll});
 assert.equal(reopened.status,'open');assert.deepEqual(reopened.model.passages,passages);assert.deepEqual(f.record(),committed);
 state=reopened.model;await act('WAIT',ref2.current.session);
 assert.equal(state.view.revision,root.revision+1);cold.close();assert.equal(f.creates(),1);
 console.log('V4 opening finance review: '+root.revision+' committed actions, opening50/wage30/purchase20/balance60; cold reopen and wrong-policy denial');
});

test('explicit V4 natural Balance: committed practice, Character projection and cold reopen',async t=>{
 const f=setup(t,false),features=createSkeletonFeatureReview({definition,catalog,policy,healthPolicy,encounterDefinition},digest);
 const policyReview={version:1,policy_id:'BALANCE-VERTICAL-REVIEW',initial_value:7,sessions_per_point:2};
 const reviewed=normalizeClockFeatureReview({...features,naturalBalanceReview:policyReview}),platform=f.platform(null,false,reviewed),ref={current:null};
 let opened=await openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll});assert.equal(opened.status,'open');
 let state=opened.model;const game=ref.current.session;
 const sheet=()=>projectApprovedStatus(state.view,profile);
 const balance=()=>sheet().attributes.find(x=>x.id==='balance');
 const record=()=>JSON.parse(f.record().bytes);
 assert.equal(balance().value,7);assert.equal(balance().training,'0 / 2 sessions');
 assert.ok(sheet().attributes.filter(x=>x.id!=='balance').every(x=>x.value===null));
 assert.equal(sheet().level,null);assert.equal(sheet().availablePoints,null);
 assert.equal(record().world.natural_balance.epoch_id,record().world.epoch_id);
 const act=async(row,session=game)=>{const rev=state.view.revision,c=state.view.choices.find(x=>x.id===row+'-'+rev);assert.ok(c,row);const before=f.record();session.select(c.id);assert.deepEqual(f.record(),before);state=await session.continue();assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,rev+1);return record().receipts.at(-1).receipt;};
 for(let i=0;i<3;i++)await act('TRAIN_BALANCE');
 assert.equal(balance().value,7);assert.equal(balance().training,'0 / 2 sessions');
 await act('TRAIN_CONTROL');assert.equal(balance().value,7);assert.equal(balance().training,'1 / 2 sessions');
 assert.ok(!state.view.choices.some(x=>x.id.startsWith('TRAIN_CONTROL-')));
 await act('WAIT_MINUTE');assert.equal(balance().training,'1 / 2 sessions');
 await act('TRAIN_CONTROL');assert.equal(balance().value,8);assert.equal(balance().training,'0 / 2 sessions');
 assert.equal(record().world.natural_balance.value,8);assert.equal(record().world.natural_balance.revision,6);
 assert.ok(sheet().attributes.filter(x=>x.id!=='balance').every(x=>x.value===null));
 const committed=f.record(),passages=state.passages;platform.close();
 const file=readFileSync(f.worldPath),wrong=f.platform(null,false,normalizeClockFeatureReview({...features,naturalBalanceReview:{...policyReview,initial_value:8}}));
 assert.equal(wrong.inspectAll().clock.state,'unavailable');assert.deepEqual(readFileSync(f.worldPath),file);
 const absent=f.platform(null,false,normalizeClockFeatureReview(features));assert.equal(absent.inspectAll().clock.state,'unavailable');assert.deepEqual(readFileSync(f.worldPath),file);
 const cold=f.platform(null,false,reviewed),ref2={current:null};
 assert.equal(cold.inspectAll().clock.state,'ready');assert.deepEqual(readFileSync(f.worldPath),file);
 const reopened=await openExistingMigratedPreview({platform:cold,activeRef:ref2,targetMode:'clock',inspectAll:cold.inspectAll});assert.equal(reopened.status,'open');state=reopened.model;
 assert.deepEqual(state.passages,passages);assert.deepEqual(f.record(),committed);assert.equal(balance().value,8);
 await act('WAIT',ref2.current.session);assert.equal(balance().value,8);assert.equal(balance().training,'0 / 2 sessions');cold.close();assert.equal(f.creates(),1);
 console.log('V4 natural Balance: 6 committed actions, actual Character 7 -> 8, exact cold reopen, wrong policy denied; 27 other attributes unavailable');
});

test('combined V4 registry-backed gameplay: awakening, opening finance, reapplication, tactical rollback and cold Continue',async t=>{
 const f=setup(t,false);
 const features=createSkeletonFeatureReview({definition,catalog,policy,healthPolicy,encounterDefinition},digest);
 const tactical=load('../data/combat/m3_tactical_native_fixture.review.json');
 const finance={version:1,policy_id:'TEST-COMBINED-FUNDS',amount_minor:50};
 const review=normalizeClockFeatureReview({...features,encounterReview:tactical,employmentReapplicationReview:true,openingFinanceReview:finance});
 let platform=f.platform(null,false,review),ref={current:null};
 assert.equal(platform.inspectAll().clock.state,'absent');
 let opened=await openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll});
 assert.equal(opened.status,'open');
 let state=opened.model,game=ref.current.session;
 const root=()=>JSON.parse(f.record().bytes);
 const epoch=root().world.epoch_id;
 const registry=()=>{const db=new DatabaseSync(f.lockPath,{readOnly:true});try{return db.prepare('SELECT epoch FROM clock_epoch_reservation WHERE singleton=1').get().epoch;}finally{db.close();}};
 assert.match(epoch,/^E-[a-f0-9]{32}$/);assert.equal(registry(),epoch);
 assert.equal(root().revision,0);assert.equal(root().world.economy.opening_finance.epoch_id,epoch);
 const act=async(row,rollback=false)=>{
  const rev=state.view.revision,c=state.view.choices.find(x=>x.id===row+'-'+rev);assert.ok(c,'missing '+row+' at '+rev+' choices '+state.view.choices.map(c=>c.id).join(','));
  const before=f.record();game.select(c.id);assert.deepEqual(f.record(),before);
  if(rollback){const d=new DatabaseSync(f.worldPath);try{d.exec("CREATE TRIGGER combined_fail BEFORE UPDATE ON preview_record BEGIN SELECT RAISE(ABORT,'injected world rollback'); END");}finally{d.close();}}
  state=await game.continue();
  if(rollback){assert.equal(state.pending,true);assert.deepEqual(f.record(),before);const d=new DatabaseSync(f.worldPath);try{d.exec('DROP TRIGGER combined_fail');}finally{d.close();}state=await game.refresh();}
  assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,rev+1);
  const receipt=root().receipts.at(-1).receipt;assert.equal(receipt.source_row_id,row);assert.equal(receipt.epoch_id,epoch);return receipt;
 };
 const reopen=async()=>{
  const before=f.record(),passages=state.passages;platform.close();
  const bytes=readFileSync(f.worldPath);
  const wrong=f.platform(null,false,normalizeClockFeatureReview({...review,openingFinanceReview:{...finance,amount_minor:51}}));
  assert.equal(wrong.inspectAll().clock.state,'unavailable');assert.deepEqual(readFileSync(f.worldPath),bytes);
  platform=f.platform(null,false,review);ref={current:null};assert.equal(platform.inspectAll().clock.state,'ready');
  opened=await openExistingMigratedPreview({platform,activeRef:ref,targetMode:'clock',inspectAll:platform.inspectAll});assert.equal(opened.status,'open');
  state=opened.model;game=ref.current.session;assert.deepEqual(state.passages,passages);assert.deepEqual(f.record(),before);assert.equal(registry(),epoch);
 };
 for(const row of ['TRAVEL','RESUME','M2_INSPECT','M2_CLAIM','M2_ACTIVATE','TRAVEL','RESUME','RESUME'])await act(row);
 const first=await act('APPLY_JOB'),old=root().world.economy.jobOffer;
 for(const row of ['RETURN','RESUME','RESUME','RETURN','RESUME'])await act(row);
 for(let i=0;i<6;i++)await act('REST_HOME');
 for(const row of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME'])await act(row);
 assert.ok(!state.view.choices.some(c=>c.id.startsWith('ACCEPT_JOB-')));
 assert.deepEqual((await act('APPLY_JOB')).own_effects,first.own_effects);assert.deepEqual(root().world.economy.employment_history[0].offer,old);
 await act('ACCEPT_JOB');await act('WORK_SHIFT');await act('BUY_SUPPLY');
 const economy=root().world.economy;assert.equal(economy.worker.agreement.paid_minor,30);assert.equal(economy.worker.accounts.worker.lots.reduce((n,l)=>n+l.amount_minor,0),60);
 assert.equal(economy.shop.inventory[0].quantity,1);assert.equal(root().world.awakening.acquisition.fragments['M2-REVIEW-FRAGMENT-01'].inert,true);
 for(let i=0;i<24&&!state.view.choices.some(c=>c.id.startsWith('M3_TACTICAL_ENTER-'));i++)await act('WAIT');
 await act('M3_TACTICAL_ENTER');assert.ok(!state.view.choices.some(c=>c.id.startsWith('WORK_SHIFT-')));
 const strike=await act('M3_TACTICAL_STRIKE',true);assert.equal(strike.own_effects[0].own_hp_lost,1);
 await reopen();await act('M3_TACTICAL_GUARD');const finish=await act('M3_TACTICAL_STRIKE');assert.equal(finish.own_effects[0].ending,'completed');
 assert.deepEqual(root().world.economy,economy);assert.equal(root().world.awakening.acquisition.fragments['M2-REVIEW-FRAGMENT-01'].inert,true);
 const final=root(),record=f.record();assert.equal(final.world.health.actors.find(a=>a.actor_id==='FIX-P').current_hp,9);
 assert.equal(final.receipts.filter(x=>x.receipt.source_row_id==='M2_ACTIVATE').length,1);
 assert.equal(final.receipts.filter(x=>x.receipt.source_row_id==='BUY_SUPPLY').length,1);
 assert.equal(new Set(final.receipts.map(x=>x.command_id)).size,final.revision);
 await reopen();assert.deepEqual(f.record(),record);await act('WAIT');platform.close();assert.equal(f.creates(),1);
 console.log('COMBINED_V4_RESULT '+JSON.stringify({actions:final.revision,registryMatched:true,coldReopens:2,rollbackRecovered:true,opening:50,wage:30,purchase:20,balance:60,health:9,oneCore:true,inertStone:true}));
});

test('combined V4 Character status: Balance, employment, awakening, economy, tactical rollback and cold Continue',async t=>{
 const f=setup(t,false);
 const features=createSkeletonFeatureReview({definition,catalog,policy,healthPolicy,encounterDefinition},digest);
 const tactical=load('../data/combat/m3_tactical_native_fixture.review.json');
 const finance={version:1,policy_id:'TEST-COMBINED-FUNDS',amount_minor:50};
 const balancePolicy={version:1,policy_id:'BALANCE-VERTICAL-REVIEW',initial_value:7,sessions_per_point:2};
 const review=normalizeClockFeatureReview({...features,encounterReview:tactical,employmentReapplicationReview:true,openingFinanceReview:finance,naturalBalanceReview:balancePolicy});
 let platform=f.platform(null,false,review),ref={current:null};
 assert.equal(platform.inspectAll().clock.state,'absent');
 let opened=await openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll});
 assert.equal(opened.status,'open');
 let state=opened.model,game=ref.current.session;
 const root=()=>JSON.parse(f.record().bytes);
 const epoch=root().world.epoch_id;
 const sheet=()=>projectApprovedStatus(state.view,profile,{busy:state.busy,pending:state.pending||state.recoveryRequired});
 const balance=()=>sheet().attributes.find(a=>a.id==='balance');
 assert.equal(balance().value,7);assert.equal(sheet().occupation,'Not employed');
 const registry=()=>{const db=new DatabaseSync(f.lockPath,{readOnly:true});try{return db.prepare('SELECT epoch FROM clock_epoch_reservation WHERE singleton=1').get().epoch;}finally{db.close();}};
 assert.match(epoch,/^E-[a-f0-9]{32}$/);assert.equal(registry(),epoch);
 assert.equal(root().revision,0);assert.equal(root().world.economy.opening_finance.epoch_id,epoch);
 const act=async(row,rollback=false)=>{
  const rev=state.view.revision,c=state.view.choices.find(x=>x.id===row+'-'+rev);assert.ok(c,'missing '+row+' at '+rev+' choices '+state.view.choices.map(c=>c.id).join(','));
  const before=f.record();game.select(c.id);assert.deepEqual(f.record(),before);
  if(rollback){const d=new DatabaseSync(f.worldPath);try{d.exec("CREATE TRIGGER combined_fail BEFORE UPDATE ON preview_record BEGIN SELECT RAISE(ABORT,'injected world rollback'); END");}finally{d.close();}}
  state=await game.continue();
  if(rollback){assert.equal(state.pending,true);assert.deepEqual(f.record(),before);assert.equal(balance().value,null);assert.equal(sheet().occupation,null);const d=new DatabaseSync(f.worldPath);try{d.exec('DROP TRIGGER combined_fail');}finally{d.close();}state=await game.refresh();}
  assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,rev+1);
  const receipt=root().receipts.at(-1).receipt;assert.equal(receipt.source_row_id,row);assert.equal(receipt.epoch_id,epoch);return receipt;
 };
 const reopen=async()=>{
  const before=f.record(),passages=state.passages;platform.close();
  const bytes=readFileSync(f.worldPath);
  const wrong=f.platform(null,false,normalizeClockFeatureReview({...review,openingFinanceReview:{...finance,amount_minor:51}}));
  assert.equal(wrong.inspectAll().clock.state,'unavailable');assert.deepEqual(readFileSync(f.worldPath),bytes);
  platform=f.platform(null,false,review);ref={current:null};assert.equal(platform.inspectAll().clock.state,'ready');
  opened=await openExistingMigratedPreview({platform,activeRef:ref,targetMode:'clock',inspectAll:platform.inspectAll});assert.equal(opened.status,'open');
  state=opened.model;game=ref.current.session;assert.deepEqual(state.passages,passages);assert.deepEqual(f.record(),before);assert.equal(registry(),epoch);assert.equal(balance().value,8);assert.equal(sheet().occupation,'Maintenance worker');assert.ok(sheet().attributes.filter(a=>a.id!=='balance').every(a=>a.value===null));
 };
 for(let i=0;i<3;i++)await act('TRAIN_BALANCE');
 assert.equal(balance().value,7);await act('TRAIN_CONTROL');assert.equal(balance().training,'1 / 2 sessions');
 await act('WAIT_MINUTE');await act('TRAIN_CONTROL',true);assert.equal(balance().value,8);assert.equal(balance().training,'0 / 2 sessions');
 for(const row of ['TRAVEL','RESUME','M2_INSPECT','M2_CLAIM','M2_ACTIVATE','TRAVEL','RESUME','RESUME'])await act(row);
 const first=await act('APPLY_JOB'),old=root().world.economy.jobOffer;
 for(const row of ['RETURN','RESUME','RESUME','RETURN','RESUME'])await act(row);
 for(let i=0;i<6;i++)await act('REST_HOME');
 for(const row of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME'])await act(row);
 assert.ok(!state.view.choices.some(c=>c.id.startsWith('ACCEPT_JOB-')));
 assert.deepEqual((await act('APPLY_JOB')).own_effects,first.own_effects);assert.deepEqual(root().world.economy.employment_history[0].offer,old);
 assert.equal(sheet().occupation,'Not employed');await act('ACCEPT_JOB');assert.equal(sheet().occupation,'Maintenance worker');await act('WORK_SHIFT');await act('BUY_SUPPLY');
 const economy=root().world.economy;assert.equal(economy.worker.agreement.paid_minor,30);assert.equal(economy.worker.accounts.worker.lots.reduce((n,l)=>n+l.amount_minor,0),60);
 assert.equal(economy.shop.inventory[0].quantity,1);assert.equal(root().world.awakening.acquisition.fragments['M2-REVIEW-FRAGMENT-01'].inert,true);
 for(let i=0;i<24&&!state.view.choices.some(c=>c.id.startsWith('M3_TACTICAL_ENTER-'));i++)await act('WAIT');
 await act('M3_TACTICAL_ENTER');assert.ok(!state.view.choices.some(c=>c.id.startsWith('WORK_SHIFT-')));
 const strike=await act('M3_TACTICAL_STRIKE',true);assert.equal(strike.own_effects[0].own_hp_lost,1);
 await reopen();await act('M3_TACTICAL_GUARD');const finish=await act('M3_TACTICAL_STRIKE');assert.equal(finish.own_effects[0].ending,'completed');
 assert.deepEqual(root().world.economy,economy);assert.equal(root().world.awakening.acquisition.fragments['M2-REVIEW-FRAGMENT-01'].inert,true);
 const final=root(),record=f.record();assert.equal(final.world.natural_balance.value,8);assert.equal(balance().value,8);assert.equal(sheet().occupation,'Maintenance worker');assert.equal(sheet().level,null);assert.equal(final.world.health.actors.find(a=>a.actor_id==='FIX-P').current_hp,9);
 assert.equal(final.receipts.filter(x=>x.receipt.source_row_id==='M2_ACTIVATE').length,1);
 assert.equal(final.receipts.filter(x=>x.receipt.source_row_id==='BUY_SUPPLY').length,1);
 assert.equal(new Set(final.receipts.map(x=>x.command_id)).size,final.revision);
 await reopen();assert.deepEqual(f.record(),record);await act('WAIT');assert.equal(balance().value,8);assert.equal(sheet().occupation,'Maintenance worker');platform.close();assert.equal(f.creates(),1);
 console.log('COMBINED_CHARACTER_RESULT '+JSON.stringify({actions:final.revision,registryMatched:true,coldReopens:2,rollbackRecovered:true,opening:50,wage:30,purchase:20,balance:60,health:9,oneCore:true,inertStone:true,naturalBalance:8,occupation:'Maintenance worker'}));
});

test('full natural sheet V4: 28 attributes, employment, awakening, tactical rollback and cold Continue',async t=>{
 const f=setup(t,false);
 const features=createSkeletonFeatureReview({definition,catalog,policy,healthPolicy,encounterDefinition},digest);
 const tactical=load('../data/combat/m3_tactical_native_fixture.review.json');
 const finance={version:1,policy_id:'TEST-COMBINED-FUNDS',amount_minor:50};
 // Synthetic calibration only; never a default production character.
 const ids=["strength","agility","endurance","movement_speed","durability","dexterity","flexibility","coordination","balance","recovery","intelligence","perception","willpower","awareness","composure","memory","concentration","reasoning","creativity","adaptability","charisma","persuasion","empathy","leadership","deception","intimidation","negotiation","social_awareness"];
 const initialValues=Object.fromEntries(ids.map((id,i)=>[id,6+i%6]));
 initialValues.balance=7;initialValues.flexibility=0;initialValues.recovery=20;
 const balancePolicy={version:2,policy_id:'NATURAL-SHEET-REVIEW',initial_value:7,sessions_per_point:2,initial_values:initialValues};
 const review=normalizeClockFeatureReview({...features,encounterReview:tactical,employmentReapplicationReview:true,openingFinanceReview:finance,naturalBalanceReview:balancePolicy});
 let platform=f.platform(null,false,review),ref={current:null};
 assert.equal(platform.inspectAll().clock.state,'absent');
 let opened=await openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll});
 assert.equal(opened.status,'open');
 let state=opened.model,game=ref.current.session;
 const root=()=>JSON.parse(f.record().bytes);
 const epoch=root().world.epoch_id;
 const sheet=()=>projectApprovedStatus(state.view,profile,{busy:state.busy,pending:state.pending||state.recoveryRequired});
 const balance=()=>sheet().attributes.find(a=>a.id==='balance');
 const statValues=()=>Object.fromEntries(sheet().attributes.map(a=>[a.id,a.value]));
 const checkSheet=value=>{assert.deepEqual(statValues(),{...initialValues,balance:value});assert.deepEqual(root().world.natural_balance.policy.initial_values,initialValues);};
 assert.equal(balance().value,7);assert.equal(sheet().occupation,'Not employed');checkSheet(7);
 const registry=()=>{const db=new DatabaseSync(f.lockPath,{readOnly:true});try{return db.prepare('SELECT epoch FROM clock_epoch_reservation WHERE singleton=1').get().epoch;}finally{db.close();}};
 assert.match(epoch,/^E-[a-f0-9]{32}$/);assert.equal(registry(),epoch);
 assert.equal(root().revision,0);assert.equal(root().world.economy.opening_finance.epoch_id,epoch);
 const act=async(row,rollback=false)=>{
  const rev=state.view.revision,c=state.view.choices.find(x=>x.id===row+'-'+rev);assert.ok(c,'missing '+row+' at '+rev+' choices '+state.view.choices.map(c=>c.id).join(','));
  const before=f.record();game.select(c.id);assert.deepEqual(f.record(),before);
  if(rollback){const d=new DatabaseSync(f.worldPath);try{d.exec("CREATE TRIGGER combined_fail BEFORE UPDATE ON preview_record BEGIN SELECT RAISE(ABORT,'injected world rollback'); END");}finally{d.close();}}
  state=await game.continue();
  if(rollback){assert.equal(state.pending,true);assert.deepEqual(f.record(),before);assert.ok(sheet().attributes.every(a=>a.value===null));assert.equal(sheet().occupation,null);const d=new DatabaseSync(f.worldPath);try{d.exec('DROP TRIGGER combined_fail');}finally{d.close();}state=await game.refresh();}
  assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,rev+1);
  const receipt=root().receipts.at(-1).receipt;assert.equal(receipt.source_row_id,row);assert.equal(receipt.epoch_id,epoch);checkSheet(root().world.natural_balance.value);return receipt;
 };
 const reopen=async()=>{
  const before=f.record(),passages=state.passages;platform.close();
  const bytes=readFileSync(f.worldPath);
  for(const changed of [{...balancePolicy,initial_values:{...initialValues,strength:initialValues.strength+1}},{version:1,policy_id:'BALANCE-VERTICAL-REVIEW',initial_value:7,sessions_per_point:2}]){
   const wrong=f.platform(null,false,normalizeClockFeatureReview({...review,naturalBalanceReview:changed}));
   assert.equal(wrong.inspectAll().clock.state,'unavailable');assert.deepEqual(readFileSync(f.worldPath),bytes);
  }
  platform=f.platform(null,false,review);ref={current:null};assert.equal(platform.inspectAll().clock.state,'ready');
  opened=await openExistingMigratedPreview({platform,activeRef:ref,targetMode:'clock',inspectAll:platform.inspectAll});assert.equal(opened.status,'open');
  state=opened.model;game=ref.current.session;assert.deepEqual(state.passages,passages);assert.deepEqual(f.record(),before);assert.equal(registry(),epoch);assert.equal(balance().value,8);assert.equal(sheet().occupation,'Maintenance worker');checkSheet(8);
 };
 for(let i=0;i<3;i++)await act('TRAIN_BALANCE');
 assert.equal(balance().value,7);await act('TRAIN_CONTROL');assert.equal(balance().training,'1 / 2 sessions');
 await act('WAIT_MINUTE');await act('TRAIN_CONTROL',true);assert.equal(balance().value,8);assert.equal(balance().training,'0 / 2 sessions');
 for(const row of ['TRAVEL','RESUME','M2_INSPECT','M2_CLAIM','M2_ACTIVATE','TRAVEL','RESUME','RESUME'])await act(row);
 const first=await act('APPLY_JOB'),old=root().world.economy.jobOffer;
 for(const row of ['RETURN','RESUME','RESUME','RETURN','RESUME'])await act(row);
 for(let i=0;i<6;i++)await act('REST_HOME');
 for(const row of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME'])await act(row);
 assert.ok(!state.view.choices.some(c=>c.id.startsWith('ACCEPT_JOB-')));
 assert.deepEqual((await act('APPLY_JOB')).own_effects,first.own_effects);assert.deepEqual(root().world.economy.employment_history[0].offer,old);
 assert.equal(sheet().occupation,'Not employed');await act('ACCEPT_JOB');assert.equal(sheet().occupation,'Maintenance worker');await act('WORK_SHIFT');await act('BUY_SUPPLY');
 const economy=root().world.economy;assert.equal(economy.worker.agreement.paid_minor,30);assert.equal(economy.worker.accounts.worker.lots.reduce((n,l)=>n+l.amount_minor,0),60);
 assert.equal(economy.shop.inventory[0].quantity,1);assert.equal(root().world.awakening.acquisition.fragments['M2-REVIEW-FRAGMENT-01'].inert,true);
 for(let i=0;i<24&&!state.view.choices.some(c=>c.id.startsWith('M3_TACTICAL_ENTER-'));i++)await act('WAIT');
 await act('M3_TACTICAL_ENTER');assert.ok(!state.view.choices.some(c=>c.id.startsWith('WORK_SHIFT-')));
 const strike=await act('M3_TACTICAL_STRIKE',true);assert.equal(strike.own_effects[0].own_hp_lost,1);
 await reopen();await act('M3_TACTICAL_GUARD');const finish=await act('M3_TACTICAL_STRIKE');assert.equal(finish.own_effects[0].ending,'completed');
 assert.deepEqual(root().world.economy,economy);assert.equal(root().world.awakening.acquisition.fragments['M2-REVIEW-FRAGMENT-01'].inert,true);
 const final=root(),record=f.record();assert.equal(final.world.natural_balance.value,8);assert.equal(balance().value,8);assert.equal(sheet().occupation,'Maintenance worker');assert.equal(sheet().level,null);assert.equal(final.world.health.actors.find(a=>a.actor_id==='FIX-P').current_hp,9);
 assert.equal(final.receipts.filter(x=>x.receipt.source_row_id==='M2_ACTIVATE').length,1);
 assert.equal(final.receipts.filter(x=>x.receipt.source_row_id==='BUY_SUPPLY').length,1);
 assert.equal(new Set(final.receipts.map(x=>x.command_id)).size,final.revision);
 await reopen();assert.deepEqual(f.record(),record);await act('WAIT');assert.equal(balance().value,8);assert.equal(sheet().occupation,'Maintenance worker');platform.close();assert.equal(f.creates(),1);
 console.log('FULL_NATURAL_SHEET_RESULT '+JSON.stringify({actions:final.revision,registryMatched:true,coldReopens:2,rollbackRecovered:true,naturalAttributes:28,naturalBalance:8,allOtherValuesPreserved:true,wrongAttributePolicyDenied:true,opening:50,wage:30,purchase:20,balance:60,health:9,oneCore:true,inertStone:true,occupation:'Maintenance worker'}));
});

 // Partial finance vertical: actual narrative selection determines opening policy;
 // remaining setup intents are deliberately NOT admitted as complete character genesis.
test('A02 narrative personal finance choice maps to two distinct V4 SQLite worlds',async t=>{
 const mapping={version:1,policy_id:'A02-TEST',personal_minor:{scarce:0,savings:50,stable:90}};
 const flow=createNarrativeSetup(catalog.abilities.map(a=>({id:a.id,name:a.name,description:a.activation})),null,mapping);
 const answers={name:'Rowan',upbringing:'parents',familyNow:'apart',siblings:'none',familyFinance:'wealthy',personalFinance:'scarce',obligations:'none',housing:'rent',background:'machinery',mastery:'confirm',occupation:'seek',aliasMode:'none',alignment:'Undefined',abilityIntent:catalog.abilities[0].id,discovery:'reports',begin:'begin'};
 const completed=personalFinance=>{
  let d=flow.start();while(flow.current(d)){const s=flow.current(d);if(s.kind==='allocation')for(let i=0;i<s.budget;i++)d=flow.adjustMastery(d,'0:0',1);d=flow.choose(d,{...answers,personalFinance}[s.id]);}return d;
 };
 const features=createSkeletonFeatureReview({definition,catalog,policy,healthPolicy,encounterDefinition},digest);
 const epochs=[];
 for(const [choice,amount] of [['scarce',0],['stable',90]]){
  const d=completed(choice),prepared=flow.prepare(d),openingFinanceReview=flow.prepareOpeningFinance(d);
  assert.equal(prepared.readyForWorld,false);
  assert.equal(prepared.genesisIntent.finances.familyHistory,'wealthy');
  const f=setup(t,false),reviewed=normalizeClockFeatureReview({...features,openingFinanceReview});
  const platform=f.platform(null,false,reviewed),ref={current:null};
  const opened=await openFreshMigratedPreview({platform,activeRef:ref,profile:prepared.profile,inspectAll:platform.inspectAll});
  assert.equal(opened.status,'open');const initial=JSON.parse(f.record().bytes);
  assert.equal(initial.revision,0);epochs.push(initial.world.epoch_id);
  assert.equal(initial.world.economy.opening_finance.policy_id,'A02-TEST-'+choice);
  assert.equal(initial.world.economy.worker.accounts.worker.lots.reduce((n,l)=>n+l.amount_minor,0),amount);
  let state=opened.model;
  for(const row of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME']){
   const c=state.view.choices.find(x=>x.id===row+'-'+state.view.revision);assert.ok(c);
   ref.current.session.select(c.id);state=await ref.current.session.continue();assert.equal(state.recoveryRequired,false);
  }
  assert.equal(state.view.choices.some(x=>x.id.startsWith('BUY_SUPPLY-')),amount>=20);
  if(amount>=20){const c=state.view.choices.find(x=>x.id.startsWith('BUY_SUPPLY-'));ref.current.session.select(c.id);state=await ref.current.session.continue();assert.equal(state.recoveryRequired,false);}
  const committed=f.record(),root=JSON.parse(committed.bytes);assert.equal(root.world.economy.worker.accounts.worker.lots.reduce((n,l)=>n+l.amount_minor,0),amount>=20?amount-20:amount);
  platform.close();const file=readFileSync(f.worldPath);
  const other=flow.prepareOpeningFinance(completed(choice==='scarce'?'stable':'scarce'));
  const wrong=f.platform(null,false,normalizeClockFeatureReview({...features,openingFinanceReview:other}));
  assert.equal(wrong.inspectAll().clock.state,'unavailable');assert.deepEqual(readFileSync(f.worldPath),file);
  const cold=f.platform(null,false,reviewed),ref2={current:null};
  assert.equal(cold.inspectAll().clock.state,'ready');
  const reopened=await openExistingMigratedPreview({platform:cold,activeRef:ref2,targetMode:'clock',inspectAll:cold.inspectAll});
  assert.equal(reopened.status,'open');assert.deepEqual(f.record(),committed);assert.deepEqual(reopened.model.passages,state.passages);
  cold.close();assert.equal(f.creates(),1);
 }
 assert.notEqual(epochs[0],epochs[1]);
 console.log('A02 finance choices: opening 0 vs 90, purchase denial vs purchase20, balances 0 vs 70; both cold reopen, wrong choice denied');
});

test('A02 finance choice and V4 natural tactical policy: one persistent world',async t=>{
 const f=setup(t,false);
 const features=createSkeletonFeatureReview({definition,catalog,policy,healthPolicy,encounterDefinition},digest);
 const tactical=load('../data/combat/m3_tactical_native_fixture.review.json');
 const mapping={version:1,policy_id:'A02-TEST',personal_minor:{scarce:0,savings:50,stable:90}};
 const flow=createNarrativeSetup(catalog.abilities.map(a=>({id:a.id,name:a.name,description:a.activation})),null,mapping);
 const answers={name:'Rowan',upbringing:'parents',familyNow:'apart',siblings:'none',familyFinance:'wealthy',personalFinance:'stable',obligations:'none',housing:'rent',background:'machinery',mastery:'confirm',occupation:'seek',aliasMode:'none',alignment:'Undefined',abilityIntent:catalog.abilities[0].id,discovery:'reports',begin:'begin'};
 let d=flow.start();while(flow.current(d)){const s=flow.current(d);if(s.kind==='allocation')for(let i=0;i<s.budget;i++)d=flow.adjustMastery(d,'0:0',1);d=flow.choose(d,answers[s.id]);}
 const prepared=flow.prepare(d),finance=flow.prepareOpeningFinance(d),profile=prepared.profile;
 assert.equal(prepared.readyForWorld,false);assert.equal(finance.amount_minor,90);assert.equal(prepared.genesisIntent.finances.familyHistory,'wealthy');
 // Synthetic calibration only; never a default production character.
 const ids=["strength","agility","endurance","movement_speed","durability","dexterity","flexibility","coordination","balance","recovery","intelligence","perception","willpower","awareness","composure","memory","concentration","reasoning","creativity","adaptability","charisma","persuasion","empathy","leadership","deception","intimidation","negotiation","social_awareness"];
 const initialValues=Object.fromEntries(ids.map((id,i)=>[id,6+i%6]));
 initialValues.balance=7;initialValues.flexibility=0;initialValues.recovery=20;initialValues.agility=7;initialValues.movement_speed=8;
 const balancePolicy={version:4,policy_id:'NATURAL-TACTICAL-REVIEW',initial_value:7,sessions_per_point:2,initial_values:initialValues,walking_rates_mm_per_s:Array.from({length:21},(_,i)=>i===0?0:600+i*50),controlled_strike_min:{quick_agility:8,heavy_balance:8}};
 const review=normalizeClockFeatureReview({...features,encounterReview:tactical,employmentReapplicationReview:true,openingFinanceReview:finance,naturalBalanceReview:balancePolicy});
 let platform=f.platform(null,false,review),ref={current:null};
 assert.equal(platform.inspectAll().clock.state,'absent');
 let opened=await openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll});
 assert.equal(opened.status,'open');
 let state=opened.model,game=ref.current.session;
 const root=()=>JSON.parse(f.record().bytes);
 const epoch=root().world.epoch_id;
 const sheet=()=>projectApprovedStatus(state.view,profile,{busy:state.busy,pending:state.pending||state.recoveryRequired});
 const balance=()=>sheet().attributes.find(a=>a.id==='balance');
 const statValues=()=>Object.fromEntries(sheet().attributes.map(a=>[a.id,a.value]));
 const checkSheet=value=>{assert.deepEqual(statValues(),{...initialValues,balance:value});assert.deepEqual(root().world.natural_balance.policy.initial_values,initialValues);};
 assert.equal(balance().value,7);assert.equal(sheet().occupation,'Not employed');checkSheet(7);
 const registry=()=>{const db=new DatabaseSync(f.lockPath,{readOnly:true});try{return db.prepare('SELECT epoch FROM clock_epoch_reservation WHERE singleton=1').get().epoch;}finally{db.close();}};
 assert.match(epoch,/^E-[a-f0-9]{32}$/);assert.equal(registry(),epoch);
 assert.equal(root().revision,0);assert.equal(root().world.economy.opening_finance.epoch_id,epoch);assert.equal(root().world.economy.opening_finance.policy_id,finance.policy_id);assert.equal(root().world.economy.worker.accounts.worker.lots.reduce((n,l)=>n+l.amount_minor,0),90);
 const act=async(row,rollback=false)=>{
  const rev=state.view.revision,c=state.view.choices.find(x=>x.id===row+'-'+rev);assert.ok(c,'missing '+row+' at '+rev+' choices '+state.view.choices.map(c=>c.id).join(','));
  const before=f.record();game.select(c.id);assert.deepEqual(f.record(),before);
  if(rollback){const d=new DatabaseSync(f.worldPath);try{d.exec("CREATE TRIGGER combined_fail BEFORE UPDATE ON preview_record BEGIN SELECT RAISE(ABORT,'injected world rollback'); END");}finally{d.close();}}
  state=await game.continue();
  if(rollback){assert.equal(state.pending,true);assert.deepEqual(f.record(),before);assert.ok(sheet().attributes.every(a=>a.value===null));assert.equal(sheet().occupation,null);const d=new DatabaseSync(f.worldPath);try{d.exec('DROP TRIGGER combined_fail');}finally{d.close();}state=await game.refresh();}
  assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,rev+1);
  const receipt=root().receipts.at(-1).receipt;assert.equal(receipt.source_row_id,row);assert.equal(receipt.epoch_id,epoch);checkSheet(root().world.natural_balance.value);return receipt;
 };
 const reopen=async()=>{
  const before=f.record(),passages=state.passages;platform.close();
  const bytes=readFileSync(f.worldPath);
  for(const changed of [{...balancePolicy,controlled_strike_min:{quick_agility:7,heavy_balance:8}},{version:1,policy_id:'BALANCE-VERTICAL-REVIEW',initial_value:7,sessions_per_point:2}]){
   const wrong=f.platform(null,false,normalizeClockFeatureReview({...review,naturalBalanceReview:changed}));
   assert.equal(wrong.inspectAll().clock.state,'unavailable');assert.deepEqual(readFileSync(f.worldPath),bytes);
  }
  const wrongFinance=f.platform(null,false,normalizeClockFeatureReview({...review,openingFinanceReview:{...finance,amount_minor:50}}));assert.equal(wrongFinance.inspectAll().clock.state,'unavailable');assert.deepEqual(readFileSync(f.worldPath),bytes);
  platform=f.platform(null,false,review);ref={current:null};assert.equal(platform.inspectAll().clock.state,'ready');
  opened=await openExistingMigratedPreview({platform,activeRef:ref,targetMode:'clock',inspectAll:platform.inspectAll});assert.equal(opened.status,'open');
  state=opened.model;game=ref.current.session;assert.deepEqual(state.passages,passages);assert.deepEqual(f.record(),before);assert.equal(registry(),epoch);assert.equal(balance().value,8);assert.equal(sheet().occupation,'Maintenance worker');checkSheet(8);
 };
 for(let i=0;i<3;i++)await act('TRAIN_BALANCE');
 assert.equal(balance().value,7);await act('TRAIN_CONTROL');assert.equal(balance().training,'1 / 2 sessions');
 await act('WAIT_MINUTE');await act('TRAIN_CONTROL',true);assert.equal(balance().value,8);assert.equal(balance().training,'0 / 2 sessions');
 for(const row of ['TRAVEL','RESUME','M2_INSPECT','M2_CLAIM','M2_ACTIVATE','TRAVEL','RESUME','RESUME'])await act(row);
 const first=await act('APPLY_JOB'),old=root().world.economy.jobOffer;
 for(const row of ['RETURN','RESUME','RESUME','RETURN','RESUME'])await act(row);
 for(let i=0;i<6;i++)await act('REST_HOME');
 for(const row of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME'])await act(row);
 assert.ok(!state.view.choices.some(c=>c.id.startsWith('ACCEPT_JOB-')));
 assert.deepEqual((await act('APPLY_JOB')).own_effects,first.own_effects);assert.deepEqual(root().world.economy.employment_history[0].offer,old);
 assert.equal(sheet().occupation,'Not employed');await act('ACCEPT_JOB');assert.equal(sheet().occupation,'Maintenance worker');await act('WORK_SHIFT');await act('BUY_SUPPLY');
 const economy=root().world.economy;assert.equal(economy.worker.agreement.paid_minor,30);assert.equal(economy.worker.accounts.worker.lots.reduce((n,l)=>n+l.amount_minor,0),100);
 assert.equal(economy.shop.inventory[0].quantity,1);assert.equal(root().world.awakening.acquisition.fragments['M2-REVIEW-FRAGMENT-01'].inert,true);
 for(let i=0;i<24&&!state.view.choices.some(c=>c.id.startsWith('M3_TACTICAL_ENTER-'));i++)await act('WAIT');
 await act('M3_TACTICAL_ENTER');assert.ok(!state.view.choices.some(c=>c.id.startsWith('WORK_SHIFT-')));
 assert.ok(!state.view.choices.some(c=>c.id.startsWith('M3_TACTICAL_STRIKE-')),'agility7 denies quick exchange');await act('M3_TACTICAL_GUARD');assert.ok(state.view.choices.some(c=>c.id.startsWith('M3_TACTICAL_STRIKE-')),'trained Balance8 permits heavy exchange');
 const strike=await act('M3_TACTICAL_STRIKE',true);assert.equal(strike.own_effects[0].own_hp_lost,3);assert.equal(strike.own_effects[0].own_injury_added,true);
 await reopen();const finish=await act('M3_TACTICAL_STRIKE');assert.equal(finish.own_effects[0].ending,'completed');
 assert.deepEqual(root().world.economy,economy);assert.equal(root().world.awakening.acquisition.fragments['M2-REVIEW-FRAGMENT-01'].inert,true);
 const final=root(),record=f.record();assert.equal(final.world.natural_balance.value,8);assert.equal(balance().value,8);assert.equal(sheet().occupation,'Maintenance worker');assert.equal(sheet().level,null);assert.equal(final.world.health.actors.find(a=>a.actor_id==='FIX-P').current_hp,7);
 assert.equal(final.receipts.filter(x=>x.receipt.source_row_id==='M2_ACTIVATE').length,1);
 assert.equal(final.receipts.filter(x=>x.receipt.source_row_id==='BUY_SUPPLY').length,1);
 assert.equal(new Set(final.receipts.map(x=>x.command_id)).size,final.revision);
 await reopen();assert.deepEqual(f.record(),record);await act('WAIT');assert.equal(balance().value,8);assert.equal(sheet().occupation,'Maintenance worker');platform.close();assert.equal(f.creates(),1);
 console.log('A02_NATURAL_TACTICAL_RESULT '+JSON.stringify({actions:final.revision,registryMatched:true,coldReopens:2,rollbackRecovered:true,naturalAttributes:28,naturalBalance:8,allOtherValuesPreserved:true,wrongAttributePolicyDenied:true,opening:90,wage:30,purchase:20,balance:100,health:7,agility:7,heavyExchangeQualified:true,oneCore:true,inertStone:true,occupation:'Maintenance worker'}));
});

test('A02 selected discovery binds actual pinned V4 route without automatic awakening',async t=>{
 const f=setup(t,false);
 const defs={definition,catalog,policy,healthPolicy,encounterDefinition};
 const component=createSkeletonNarrativeDiscoveryReview(defs,digest);
 const flow=component.setup,answers={name:'Rowan',upbringing:'unstable',familyNow:'unsettled',siblings:'none',familyFinance:'tight',personalFinance:'scarce',obligations:'none',housing:'rent',background:'machinery',mastery:'confirm',occupation:'seek',aliasMode:'none',alignment:'Undefined',abilityIntent:'AB-00001',discovery:'reports',discoveryScenario:definition.sceneId,begin:'begin'};
 assert.throws(()=>component.prepareDiscovery(flow.start()));
 let d=flow.start();
 while(flow.current(d)){
  const s=flow.current(d);
  if(s.kind==='allocation')for(let i=0;i<s.budget;i++)d=flow.adjustMastery(d,'0:0',1);
  if(s.id==='abilityIntent')assert.throws(()=>flow.choose(d,'AB-99999'));
  if(s.id==='discoveryScenario')assert.throws(()=>flow.choose(d,'OTHER-SCENE'));
  d=flow.choose(d,answers[s.id]);
 }
 const missing=JSON.parse(JSON.stringify(d));delete missing.answers.discoveryScenario;
 assert.throws(()=>component.prepareDiscovery(missing));
 const wrong=JSON.parse(JSON.stringify(d));wrong.answers.discoveryScenario='OTHER-SCENE';
 assert.throws(()=>component.prepareDiscovery(wrong));
 assert.throws(()=>component.prepareDiscovery(d,{core:'AB-99999'}));
 assert.throws(()=>createSkeletonNarrativeDiscoveryReview({...defs,definition:{...definition,sceneId:'OTHER-SCENE'}},digest));
 const prepared=component.prepareDiscovery(d);
 assert.equal(prepared.readyForWorld,false);
 assert.equal(prepared.genesisIntent.ability.intendedId,'AB-00001');
 assert.equal(prepared.genesisIntent.ability.scenario.sceneId,definition.sceneId);
 assert.equal(prepared.genesisIntent.family.upbringing,'unstable');
 const review=normalizeClockFeatureReview(prepared.featureReview);
 let platform=f.platform(null,false,review),ref={current:null};
 let opened=await openFreshMigratedPreview({platform,activeRef:ref,profile:prepared.profile,inspectAll:platform.inspectAll});
 assert.equal(opened.status,'open');
 let state=opened.model,game=ref.current.session;
 const root=()=>JSON.parse(f.record().bytes);
 const actor=()=>root().world.awakening.acquisition.actors['FIX-P'];
 const fragment=()=>root().world.awakening.acquisition.fragments[definition.initialAllocation.fragmentId];
 assert.equal(root().revision,0);assert.equal(actor().core,null);assert.equal(fragment().core,'AB-00001');assert.equal(fragment().custodian,null);assert.equal(fragment().inert,false);
 assert.ok(!state.view.choices.some(c=>c.id.startsWith('M2_ACTIVATE-')));
 async function act(row){
  const rev=state.view.revision,c=state.view.choices.find(x=>x.id===row+'-'+rev);
  assert.ok(c,'missing '+row);
  const before=f.record();game.select(c.id);assert.deepEqual(f.record(),before);
  state=await game.continue();assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,rev+1);
 }
 await act('TRAVEL');await act('RESUME');await act('M2_INSPECT');assert.equal(actor().core,null);
 await act('M2_CLAIM');assert.equal(actor().core,null);assert.equal(fragment().custodian,'FIX-P');
 const before=f.record(),passages=state.passages;platform.close();
 platform=f.platform(null,false,review);ref={current:null};
 opened=await openExistingMigratedPreview({platform,activeRef:ref,targetMode:'clock',inspectAll:platform.inspectAll});
 assert.equal(opened.status,'open');state=opened.model;game=ref.current.session;assert.deepEqual(f.record(),before);assert.deepEqual(state.passages,passages);assert.equal(actor().core,null);
 await act('M2_ACTIVATE');assert.equal(actor().core,prepared.genesisIntent.ability.intendedId);assert.equal(fragment().inert,true);
 const committed=f.record();assert.equal(root().receipts.filter(x=>x.receipt.source_row_id==='M2_ACTIVATE').length,1);
 platform.close();platform=f.platform(null,false,review);ref={current:null};
 opened=await openExistingMigratedPreview({platform,activeRef:ref,targetMode:'clock',inspectAll:platform.inspectAll});
 assert.equal(opened.status,'open');assert.deepEqual(f.record(),committed);assert.equal(actor().core,'AB-00001');assert.equal(fragment().inert,true);assert.ok(!opened.model.view.choices.some(c=>c.id.startsWith('M2_ACTIVATE-')));
 platform.close();assert.equal(f.creates(),1);
 console.log('A02_DISCOVERY_V4_RESULT '+JSON.stringify({actions:root().revision,core:actor().core,inert:true,coldReopens:2,automaticGrant:false,completeSetup:false}));
});

test('A02 V5 recovery and maintenance convergence: one persistent world',async t=>{
 const f=setup(t,false);
 
 const tactical=load('../data/combat/m3_tactical_native_fixture.review.json');
 const mapping={version:1,policy_id:'A02-TEST',personal_minor:{scarce:0,savings:50,stable:90}};
 const component=createSkeletonNarrativeDiscoveryReview({definition,catalog,policy,healthPolicy,encounterDefinition},digest,mapping),flow=component.setup;
 const answers={name:'Rowan',upbringing:'parents',familyNow:'apart',siblings:'none',familyFinance:'wealthy',personalFinance:'stable',obligations:'none',housing:'rent',background:'machinery',mastery:'confirm',occupation:'seek',aliasMode:'none',alignment:'Undefined',abilityIntent:catalog.abilities[0].id,discovery:'reports',discoveryScenario:definition.sceneId,begin:'begin'};
 let d=flow.start();while(flow.current(d)){const s=flow.current(d);if(s.kind==='allocation')for(let i=0;i<s.budget;i++)d=flow.adjustMastery(d,'0:0',1);d=flow.choose(d,answers[s.id]);}
 const prepared=component.prepareDiscovery(d),finance=flow.prepareOpeningFinance(d),profile=prepared.profile;
 assert.equal(prepared.readyForWorld,false);assert.equal(finance.amount_minor,90);assert.equal(prepared.genesisIntent.finances.familyHistory,'wealthy');
 // Synthetic calibration only; never a default production character.
 const ids=["strength","agility","endurance","movement_speed","durability","dexterity","flexibility","coordination","balance","recovery","intelligence","perception","willpower","awareness","composure","memory","concentration","reasoning","creativity","adaptability","charisma","persuasion","empathy","leadership","deception","intimidation","negotiation","social_awareness"];
 const initialValues=Object.fromEntries(ids.map((id,i)=>[id,6+i%6]));
 initialValues.balance=7;initialValues.flexibility=0;initialValues.recovery=8;initialValues.agility=7;initialValues.movement_speed=8;initialValues.strength=8;initialValues.endurance=8;
 const balancePolicy={version:5,policy_id:'NATURAL-RECOVERY-REVIEW',initial_value:7,sessions_per_point:2,initial_values:initialValues,walking_rates_mm_per_s:Array.from({length:21},(_,i)=>i===0?0:600+i*50),controlled_strike_min:{quick_agility:8,heavy_balance:8},hp_recovery_periods_ms:Array.from({length:21},(_,i)=>i===0?0:Math.max(15000,120000-i*7500))};
 const maintenance={version:1,policy_id:'MAINTENANCE-QUALIFICATION-REVIEW',minimum_strength:8,minimum_endurance:8};
 const review=normalizeClockFeatureReview({...prepared.featureReview,encounterReview:tactical,employmentReapplicationReview:true,openingFinanceReview:finance,naturalBalanceReview:balancePolicy,maintenanceQualificationReview:maintenance});
 let platform=f.platform(null,false,review),ref={current:null};
 assert.equal(platform.inspectAll().clock.state,'absent');
 let opened=await openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll});
 assert.equal(opened.status,'open');
 let state=opened.model,game=ref.current.session;
 const root=()=>JSON.parse(f.record().bytes);
 const epoch=root().world.epoch_id;
 const sheet=()=>projectApprovedStatus(state.view,profile,{busy:state.busy,pending:state.pending||state.recoveryRequired});
 const balance=()=>sheet().attributes.find(a=>a.id==='balance');
 const statValues=()=>Object.fromEntries(sheet().attributes.map(a=>[a.id,a.value]));
 const checkSheet=value=>{assert.deepEqual(statValues(),{...initialValues,balance:value});assert.deepEqual(root().world.natural_balance.policy.initial_values,initialValues);};
 assert.equal(balance().value,7);assert.equal(sheet().occupation,'Not employed');checkSheet(7);
 const registry=()=>{const db=new DatabaseSync(f.lockPath,{readOnly:true});try{return db.prepare('SELECT epoch FROM clock_epoch_reservation WHERE singleton=1').get().epoch;}finally{db.close();}};
 assert.match(epoch,/^E-[a-f0-9]{32}$/);assert.equal(registry(),epoch);
 assert.equal(root().revision,0);assert.equal(root().world.economy.opening_finance.epoch_id,epoch);assert.equal(root().world.economy.opening_finance.policy_id,finance.policy_id);assert.deepEqual(root().world.maintenance_qualification_review,maintenance);assert.equal(root().world.awakening.acquisition.actors['FIX-P'].core,null);assert.equal(root().world.economy.worker.accounts.worker.lots.reduce((n,l)=>n+l.amount_minor,0),90);
 const act=async(row,rollback=false)=>{
  const rev=state.view.revision,c=state.view.choices.find(x=>x.id===row+'-'+rev);assert.ok(c,'missing '+row+' at '+rev+' choices '+state.view.choices.map(c=>c.id).join(','));
  const before=f.record();game.select(c.id);assert.deepEqual(f.record(),before);
  if(rollback){const d=new DatabaseSync(f.worldPath);try{d.exec("CREATE TRIGGER combined_fail BEFORE UPDATE ON preview_record BEGIN SELECT RAISE(ABORT,'injected world rollback'); END");}finally{d.close();}}
  state=await game.continue();
  if(rollback){assert.equal(state.pending,true);assert.deepEqual(f.record(),before);assert.ok(sheet().attributes.every(a=>a.value===null));assert.equal(sheet().occupation,null);const d=new DatabaseSync(f.worldPath);try{d.exec('DROP TRIGGER combined_fail');}finally{d.close();}state=await game.refresh();}
  assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,rev+1);
  const receipt=root().receipts.at(-1).receipt;assert.equal(receipt.source_row_id,row);assert.equal(receipt.epoch_id,epoch);checkSheet(root().world.natural_balance.value);return receipt;
 };
 const reopen=async()=>{
  const before=f.record(),passages=state.passages;platform.close();
  const bytes=readFileSync(f.worldPath);
  // V1 has no Strength/Endurance: this combination fails configuration admission.
  const legacy={version:1,policy_id:'BALANCE-VERTICAL-REVIEW',initial_value:7,sessions_per_point:2};
  assert.throws(()=>normalizeClockFeatureReview({...review,naturalBalanceReview:legacy}),/invalid maintenance qualification review/);
  assert.deepEqual(readFileSync(f.worldPath),bytes);
  const {maintenanceQualificationReview:omitted,...withoutMaintenance}=review;
  const v2={version:2,policy_id:'NATURAL-SHEET-REVIEW',initial_value:7,sessions_per_point:2,initial_values:initialValues};
  const mismatches=[
   {...review,naturalBalanceReview:{...balancePolicy,controlled_strike_min:{quick_agility:7,heavy_balance:8}}},
   {...review,naturalBalanceReview:v2},
   {...withoutMaintenance,naturalBalanceReview:legacy},
   withoutMaintenance
  ];
  for(const changed of mismatches){
   const wrong=f.platform(null,false,normalizeClockFeatureReview(changed));
   assert.equal(wrong.inspectAll().clock.state,'unavailable');assert.deepEqual(readFileSync(f.worldPath),bytes);
  }
  const wrongFinance=f.platform(null,false,normalizeClockFeatureReview({...review,openingFinanceReview:{...finance,amount_minor:50}}));assert.equal(wrongFinance.inspectAll().clock.state,'unavailable');assert.deepEqual(readFileSync(f.worldPath),bytes);
  const wrongJob=f.platform(null,false,normalizeClockFeatureReview({...review,maintenanceQualificationReview:{...maintenance,minimum_strength:9}}));assert.equal(wrongJob.inspectAll().clock.state,'unavailable');assert.deepEqual(readFileSync(f.worldPath),bytes);
  platform=f.platform(null,false,review);ref={current:null};assert.equal(platform.inspectAll().clock.state,'ready');
  opened=await openExistingMigratedPreview({platform,activeRef:ref,targetMode:'clock',inspectAll:platform.inspectAll});assert.equal(opened.status,'open');
  state=opened.model;game=ref.current.session;assert.deepEqual(state.passages,passages);assert.deepEqual(f.record(),before);assert.equal(registry(),epoch);assert.equal(balance().value,8);assert.equal(sheet().occupation,'Maintenance worker');checkSheet(8);
 };
 for(let i=0;i<3;i++)await act('TRAIN_BALANCE');
 assert.equal(balance().value,7);await act('TRAIN_CONTROL');assert.equal(balance().training,'1 / 2 sessions');
 await act('WAIT_MINUTE');await act('TRAIN_CONTROL',true);assert.equal(balance().value,8);assert.equal(balance().training,'0 / 2 sessions');
 for(const row of ['TRAVEL','RESUME','M2_INSPECT','M2_CLAIM','M2_ACTIVATE','TRAVEL','RESUME','RESUME'])await act(row);
 const first=await act('APPLY_JOB'),old=root().world.economy.jobOffer;
 for(const row of ['RETURN','RESUME','RESUME','RETURN','RESUME'])await act(row);
 for(let i=0;i<6;i++)await act('REST_HOME');
 for(const row of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME'])await act(row);
 assert.ok(!state.view.choices.some(c=>c.id.startsWith('ACCEPT_JOB-')));
 assert.deepEqual((await act('APPLY_JOB')).own_effects,first.own_effects);assert.deepEqual(root().world.economy.employment_history[0].offer,old);
 assert.equal(sheet().occupation,'Not employed');await act('ACCEPT_JOB');assert.equal(sheet().occupation,'Maintenance worker');await act('WORK_SHIFT');await act('BUY_SUPPLY');
 const economy=root().world.economy;assert.equal(economy.worker.agreement.paid_minor,30);assert.equal(economy.worker.accounts.worker.lots.reduce((n,l)=>n+l.amount_minor,0),100);
 assert.equal(economy.shop.inventory[0].quantity,1);assert.equal(root().world.awakening.acquisition.fragments['M2-REVIEW-FRAGMENT-01'].inert,true);
 for(let i=0;i<24&&!state.view.choices.some(c=>c.id.startsWith('M3_TACTICAL_ENTER-'));i++)await act('WAIT');
 await act('M3_TACTICAL_ENTER');assert.ok(!state.view.choices.some(c=>c.id.startsWith('WORK_SHIFT-')));
 assert.ok(!state.view.choices.some(c=>c.id.startsWith('M3_TACTICAL_STRIKE-')),'agility7 denies quick exchange');await act('M3_TACTICAL_GUARD');assert.ok(state.view.choices.some(c=>c.id.startsWith('M3_TACTICAL_STRIKE-')),'trained Balance8 permits heavy exchange');
 const strike=await act('M3_TACTICAL_STRIKE',true);assert.equal(strike.own_effects[0].own_hp_lost,3);assert.equal(strike.own_effects[0].own_injury_added,true);
 await reopen();const finish=await act('M3_TACTICAL_STRIKE');assert.equal(finish.own_effects[0].ending,'completed');
 assert.deepEqual(root().world.economy,economy);assert.equal(root().world.awakening.acquisition.fragments['M2-REVIEW-FRAGMENT-01'].inert,true);
 assert.equal(root().world.health.actors.find(a=>a.actor_id==='FIX-P').current_hp,7);
 assert.equal(root().world.player.location_id,'LOC-0003');
 const recoveryStart=root().world.now_ms;
 // Minute wait is home-only. Use actual available lobby waits, not a bypass.
 for(let i=0;i<12;i++)await act('WAIT');
 assert.equal(root().world.now_ms-recoveryStart,60000);assert.equal(root().world.health.actors.find(a=>a.actor_id==='FIX-P').current_hp,8);
 const final=root(),record=f.record();assert.equal(final.world.natural_balance.value,8);assert.equal(balance().value,8);assert.equal(sheet().occupation,'Maintenance worker');assert.equal(sheet().level,null);assert.equal(final.world.health.actors.find(a=>a.actor_id==='FIX-P').current_hp,8);
 assert.equal(final.receipts.filter(x=>x.receipt.source_row_id==='M2_ACTIVATE').length,1);
 assert.equal(final.receipts.filter(x=>x.receipt.source_row_id==='BUY_SUPPLY').length,1);
 assert.equal(new Set(final.receipts.map(x=>x.command_id)).size,final.revision);
 await reopen();assert.deepEqual(f.record(),record);await act('WAIT');assert.equal(balance().value,8);assert.equal(sheet().occupation,'Maintenance worker');platform.close();assert.equal(f.creates(),1);
 console.log('A02_V5_CONVERGENCE_RESULT '+JSON.stringify({actions:final.revision,registryMatched:true,coldReopens:2,rollbackRecovered:true,naturalAttributes:28,naturalBalance:8,allOtherValuesPreserved:true,wrongAttributePolicyDenied:true,opening:90,wage:30,purchase:20,balance:100,health:8,agility:7,recovery:8,maintenanceQualified:true,selectedDiscovery:true,heavyExchangeQualified:true,oneCore:true,inertStone:true,occupation:'Maintenance worker'}));
});

test('A02 V6 work conditioning and guarded genesis: one persistent world',async t=>{
 const f=setup(t,false);
 
 const tactical=load('../data/combat/m3_tactical_native_fixture.review.json');
 const mapping={version:1,policy_id:'A02-TEST',personal_minor:{scarce:0,savings:50,stable:90}};
 const component=createSkeletonNarrativeDiscoveryReview({definition,catalog,policy,healthPolicy,encounterDefinition},digest,mapping),flow=component.setup;
 const answers={name:'Rowan',upbringing:'parents',familyNow:'apart',siblings:'none',familyFinance:'wealthy',personalFinance:'stable',obligations:'none',housing:'rent',background:'machinery',mastery:'confirm',occupation:'seek',aliasMode:'none',alignment:'Undefined',abilityIntent:catalog.abilities[0].id,discovery:'reports',discoveryScenario:definition.sceneId,begin:'begin'};
 let d=flow.start();while(flow.current(d)){const s=flow.current(d);if(s.kind==='allocation')for(let i=0;i<s.budget;i++)d=flow.adjustMastery(d,'0:0',1);d=flow.choose(d,answers[s.id]);}
 const prepared=component.prepareDiscovery(d),finance=flow.prepareOpeningFinance(d),profile=prepared.profile;
 assert.equal(prepared.readyForWorld,false);assert.equal(finance.amount_minor,90);assert.equal(prepared.genesisIntent.finances.familyHistory,'wealthy');
 // Synthetic calibration only; never a default production character.
 const ids=["strength","agility","endurance","movement_speed","durability","dexterity","flexibility","coordination","balance","recovery","intelligence","perception","willpower","awareness","composure","memory","concentration","reasoning","creativity","adaptability","charisma","persuasion","empathy","leadership","deception","intimidation","negotiation","social_awareness"];
 const initialValues=Object.fromEntries(ids.map((id,i)=>[id,6+i%6]));
 initialValues.balance=7;initialValues.flexibility=0;initialValues.recovery=8;initialValues.agility=7;initialValues.movement_speed=8;initialValues.strength=8;initialValues.endurance=8;
 const balancePolicy={version:6,policy_id:'NATURAL-WORK-CONDITIONING-REVIEW',initial_value:7,sessions_per_point:2,initial_values:initialValues,walking_rates_mm_per_s:Array.from({length:21},(_,i)=>i===0?0:600+i*50),controlled_strike_min:{quick_agility:8,heavy_balance:8},hp_recovery_periods_ms:Array.from({length:21},(_,i)=>i===0?0:Math.max(15000,120000-i*7500)),endurance_work_ms_per_point:120000};
 const maintenance={version:1,policy_id:'MAINTENANCE-QUALIFICATION-REVIEW',minimum_strength:8,minimum_endurance:8};
 const review=normalizeClockFeatureReview({...prepared.featureReview,encounterReview:tactical,employmentReapplicationReview:true,openingFinanceReview:finance,naturalBalanceReview:balancePolicy,maintenanceQualificationReview:maintenance});
 let platform=f.platform(null,false,review),ref={current:null};
 assert.equal(platform.inspectAll().clock.state,'absent');
 await assert.rejects(()=>openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll,genesisIntent:prepared.genesisIntent,readyForWorld:prepared.readyForWorld}),/unsupported fresh genesis request/);
 assert.equal(f.creates(),0);assert.equal(ref.current,null);assert.equal(platform.inspectAll().clock.state,'absent');
 let opened=await openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll});
 assert.equal(opened.status,'open');
 let state=opened.model,game=ref.current.session;
 const root=()=>JSON.parse(f.record().bytes);
 const epoch=root().world.epoch_id;
 const sheet=()=>projectApprovedStatus(state.view,profile,{busy:state.busy,pending:state.pending||state.recoveryRequired});
 const balance=()=>sheet().attributes.find(a=>a.id==='balance');
 const statValues=()=>Object.fromEntries(sheet().attributes.map(a=>[a.id,a.value]));
 const checkSheet=value=>{const completedWork=root().receipts.filter(x=>x.receipt.source_row_id==='WORK_SHIFT').length;const expectedEndurance=Math.min(20,8+Math.floor(completedWork/2));assert.deepEqual(statValues(),{...initialValues,balance:value,endurance:expectedEndurance});assert.equal(root().world.natural_balance.endurance_value,expectedEndurance);assert.equal(root().world.natural_balance.endurance_toward_next_ms,completedWork%2*60000);assert.deepEqual(root().world.natural_balance.policy.initial_values,initialValues);};
 assert.equal(balance().value,7);assert.equal(sheet().occupation,'Not employed');checkSheet(7);
 const registry=()=>{const db=new DatabaseSync(f.lockPath,{readOnly:true});try{return db.prepare('SELECT epoch FROM clock_epoch_reservation WHERE singleton=1').get().epoch;}finally{db.close();}};
 assert.match(epoch,/^E-[a-f0-9]{32}$/);assert.equal(registry(),epoch);
 assert.equal(root().revision,0);assert.equal(root().world.economy.opening_finance.epoch_id,epoch);assert.equal(root().world.economy.opening_finance.policy_id,finance.policy_id);assert.deepEqual(root().world.maintenance_qualification_review,maintenance);assert.equal(root().world.awakening.acquisition.actors['FIX-P'].core,null);assert.equal(root().world.economy.worker.accounts.worker.lots.reduce((n,l)=>n+l.amount_minor,0),90);
 const act=async(row,rollback=false)=>{
  const rev=state.view.revision,c=state.view.choices.find(x=>x.id===row+'-'+rev);assert.ok(c,'missing '+row+' at '+rev+' choices '+state.view.choices.map(c=>c.id).join(','));
  const before=f.record();game.select(c.id);assert.deepEqual(f.record(),before);
  if(rollback){const d=new DatabaseSync(f.worldPath);try{d.exec("CREATE TRIGGER combined_fail BEFORE UPDATE ON preview_record BEGIN SELECT RAISE(ABORT,'injected world rollback'); END");}finally{d.close();}}
  state=await game.continue();
  if(rollback){assert.equal(state.pending,true);assert.deepEqual(f.record(),before);assert.ok(sheet().attributes.every(a=>a.value===null));assert.equal(sheet().occupation,null);const d=new DatabaseSync(f.worldPath);try{d.exec('DROP TRIGGER combined_fail');}finally{d.close();}state=await game.refresh();}
  assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,rev+1);
  const receipt=root().receipts.at(-1).receipt;assert.equal(receipt.source_row_id,row);assert.equal(receipt.epoch_id,epoch);checkSheet(root().world.natural_balance.value);return receipt;
 };
 const reopen=async()=>{
  const before=f.record(),passages=state.passages;platform.close();
  const bytes=readFileSync(f.worldPath);
  const {endurance_work_ms_per_point:omitted,...prior}=balancePolicy;
  for(const wrongPolicy of [{...balancePolicy,endurance_work_ms_per_point:180000},{...prior,version:5,policy_id:'NATURAL-RECOVERY-REVIEW'}]){
   const wrong=f.platform(null,false,normalizeClockFeatureReview({...review,naturalBalanceReview:wrongPolicy}));
   assert.equal(wrong.inspectAll().clock.state,'unavailable');assert.deepEqual(readFileSync(f.worldPath),bytes);
  }
  platform=f.platform(null,false,review);ref={current:null};assert.equal(platform.inspectAll().clock.state,'ready');
  opened=await openExistingMigratedPreview({platform,activeRef:ref,targetMode:'clock',inspectAll:platform.inspectAll});assert.equal(opened.status,'open');
  state=opened.model;game=ref.current.session;assert.deepEqual(state.passages,passages);assert.deepEqual(f.record(),before);assert.equal(registry(),epoch);checkSheet(root().world.natural_balance.value);
 };
 // Keep V5's entire separate acceptance unchanged. This shorter vertical
 // specifically proves work progression and the exact fresh-entry boundary.
 for(const row of ['TRAVEL','RESUME','M2_INSPECT','M2_CLAIM','M2_ACTIVATE','TRAVEL','RESUME','RESUME'])await act(row);
 assert.equal(root().world.awakening.acquisition.fragments['M2-REVIEW-FRAGMENT-01'].inert,true);
 await act('APPLY_JOB');await act('ACCEPT_JOB');assert.equal(sheet().occupation,'Maintenance worker');
 const first=await act('WORK_SHIFT');assert.equal(first.own_effects[0].paid_minor,30);assert.equal(statValues().endurance,8);assert.equal(root().world.natural_balance.endurance_toward_next_ms,60000);
 await reopen();assert.equal(statValues().endurance,8);await act('WAIT');assert.equal(root().world.natural_balance.endurance_toward_next_ms,60000);
 const second=await act('WORK_SHIFT',true);assert.equal(second.own_effects[0].paid_minor,30);assert.equal(statValues().endurance,9);
 await act('BUY_SUPPLY');assert.equal(root().world.economy.worker.agreement.paid_minor,60);assert.equal(root().world.economy.worker.accounts.worker.lots.reduce((n,l)=>n+l.amount_minor,0),130);
 const final=root(),record=f.record();await reopen();assert.deepEqual(f.record(),record);assert.equal(statValues().endurance,9);assert.equal(sheet().occupation,'Maintenance worker');
 await act('WAIT');assert.equal(statValues().endurance,9);assert.equal(root().world.natural_balance.endurance_toward_next_ms,0);
 assert.equal(final.receipts.filter(x=>x.receipt.source_row_id==='M2_ACTIVATE').length,1);
 assert.equal(new Set(final.receipts.map(x=>x.command_id)).size,final.revision);
 platform.close();assert.equal(f.creates(),1);
 console.log('A02_V6_CONVERGENCE_RESULT '+JSON.stringify({actions:final.revision,registryMatched:true,coldReopens:2,rollbackRecovered:true,naturalAttributes:28,endurance:9,balance:7,opening:90,wage:60,purchase:20,credits:130,genesisEnvelopeDenied:true,selectedDiscovery:true,oneCore:true,inertStone:true,occupation:'Maintenance worker'}));
});


test('A02 V7 walking conditioning unlocks employment: one persistent world',async t=>{
 const f=setup(t,false);
 
 const tactical=load('../data/combat/m3_tactical_native_fixture.review.json');
 const mapping={version:1,policy_id:'A02-TEST',personal_minor:{scarce:0,savings:50,stable:90}};
 const component=createSkeletonNarrativeDiscoveryReview({definition,catalog,policy,healthPolicy,encounterDefinition},digest,mapping),flow=component.setup;
 const answers={name:'Rowan',upbringing:'parents',familyNow:'apart',siblings:'none',familyFinance:'wealthy',personalFinance:'stable',obligations:'none',housing:'rent',background:'machinery',mastery:'confirm',occupation:'seek',aliasMode:'none',alignment:'Undefined',abilityIntent:catalog.abilities[0].id,discovery:'reports',discoveryScenario:definition.sceneId,begin:'begin'};
 let d=flow.start();while(flow.current(d)){const s=flow.current(d);if(s.kind==='allocation')for(let i=0;i<s.budget;i++)d=flow.adjustMastery(d,'0:0',1);d=flow.choose(d,answers[s.id]);}
 const prepared=component.prepareDiscovery(d),finance=flow.prepareOpeningFinance(d),profile=prepared.profile;
 assert.equal(prepared.readyForWorld,false);assert.equal(finance.amount_minor,90);assert.equal(prepared.genesisIntent.finances.familyHistory,'wealthy');
 // Synthetic calibration only; never a default production character.
 const ids=["strength","agility","endurance","movement_speed","durability","dexterity","flexibility","coordination","balance","recovery","intelligence","perception","willpower","awareness","composure","memory","concentration","reasoning","creativity","adaptability","charisma","persuasion","empathy","leadership","deception","intimidation","negotiation","social_awareness"];
 const initialValues=Object.fromEntries(ids.map((id,i)=>[id,6+i%6]));
 initialValues.balance=7;initialValues.flexibility=0;initialValues.recovery=8;initialValues.agility=7;initialValues.movement_speed=8;initialValues.strength=8;initialValues.endurance=7;
 const balancePolicy={version:7,policy_id:'NATURAL-WALK-CONDITIONING-REVIEW',initial_value:7,sessions_per_point:2,initial_values:initialValues,walking_rates_mm_per_s:Array.from({length:21},(_,i)=>i===0?0:600+i*50),controlled_strike_min:{quick_agility:8,heavy_balance:8},hp_recovery_periods_ms:Array.from({length:21},(_,i)=>i===0?0:Math.max(15000,120000-i*7500)),endurance_conditioning_ms_per_point:60000};
 const maintenance={version:1,policy_id:'MAINTENANCE-QUALIFICATION-REVIEW',minimum_strength:8,minimum_endurance:8};
 const review=normalizeClockFeatureReview({...prepared.featureReview,encounterReview:tactical,employmentReapplicationReview:true,openingFinanceReview:finance,naturalBalanceReview:balancePolicy,maintenanceQualificationReview:maintenance});
 let platform=f.platform(null,false,review),ref={current:null};
 assert.equal(platform.inspectAll().clock.state,'absent');
 await assert.rejects(()=>openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll,genesisIntent:prepared.genesisIntent,readyForWorld:prepared.readyForWorld}),/unsupported fresh genesis request/);
 assert.equal(f.creates(),0);assert.equal(ref.current,null);assert.equal(platform.inspectAll().clock.state,'absent');
 let opened=await openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll});
 assert.equal(opened.status,'open');
 let state=opened.model,game=ref.current.session;
 const root=()=>JSON.parse(f.record().bytes);
 const epoch=root().world.epoch_id;
 const sheet=()=>projectApprovedStatus(state.view,profile,{busy:state.busy,pending:state.pending||state.recoveryRequired});
 const balance=()=>sheet().attributes.find(a=>a.id==='balance');
 const statValues=()=>Object.fromEntries(sheet().attributes.map(a=>[a.id,a.value]));
 const checkSheet=value=>{const elapsed=root().receipts.reduce((n,x)=>{const r=x.receipt;return n+(['TRAVEL','RETURN','RESUME','WORK_SHIFT'].includes(r.source_row_id)?r.end_ms-r.start_ms:0);},0);const expectedEndurance=Math.min(20,7+Math.floor(elapsed/60000));assert.deepEqual(statValues(),{...initialValues,balance:value,endurance:expectedEndurance});assert.equal(root().world.natural_balance.endurance_value,expectedEndurance);assert.equal(root().world.natural_balance.endurance_toward_next_ms,expectedEndurance===20?0:elapsed%60000);assert.deepEqual(root().world.natural_balance.policy.initial_values,initialValues);};
 assert.equal(balance().value,7);assert.equal(sheet().occupation,'Not employed');checkSheet(7);
 const registry=()=>{const db=new DatabaseSync(f.lockPath,{readOnly:true});try{return db.prepare('SELECT epoch FROM clock_epoch_reservation WHERE singleton=1').get().epoch;}finally{db.close();}};
 assert.match(epoch,/^E-[a-f0-9]{32}$/);assert.equal(registry(),epoch);
 assert.equal(root().revision,0);assert.equal(root().world.economy.opening_finance.epoch_id,epoch);assert.equal(root().world.economy.opening_finance.policy_id,finance.policy_id);assert.deepEqual(root().world.maintenance_qualification_review,maintenance);assert.equal(root().world.awakening.acquisition.actors['FIX-P'].core,null);assert.equal(root().world.economy.worker.accounts.worker.lots.reduce((n,l)=>n+l.amount_minor,0),90);
 const act=async(row,rollback=false)=>{
  const rev=state.view.revision,c=state.view.choices.find(x=>x.id===row+'-'+rev);assert.ok(c,'missing '+row+' at '+rev+' choices '+state.view.choices.map(c=>c.id).join(','));
  const before=f.record();game.select(c.id);assert.deepEqual(f.record(),before);
  if(rollback){const d=new DatabaseSync(f.worldPath);try{d.exec("CREATE TRIGGER combined_fail BEFORE UPDATE ON preview_record BEGIN SELECT RAISE(ABORT,'injected world rollback'); END");}finally{d.close();}}
  state=await game.continue();
  if(rollback){assert.equal(state.pending,true);assert.deepEqual(f.record(),before);assert.ok(sheet().attributes.every(a=>a.value===null));assert.equal(sheet().occupation,null);const d=new DatabaseSync(f.worldPath);try{d.exec('DROP TRIGGER combined_fail');}finally{d.close();}state=await game.refresh();}
  assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,rev+1);
  const receipt=root().receipts.at(-1).receipt;assert.equal(receipt.source_row_id,row);assert.equal(receipt.epoch_id,epoch);checkSheet(root().world.natural_balance.value);return receipt;
 };
 const reopen=async()=>{
  const before=f.record(),passages=state.passages;platform.close();
  const bytes=readFileSync(f.worldPath);
  const {endurance_conditioning_ms_per_point:omitted,...prior}=balancePolicy;
  for(const wrongPolicy of [{...balancePolicy,endurance_conditioning_ms_per_point:120000},{...prior,version:6,policy_id:'NATURAL-WORK-CONDITIONING-REVIEW',endurance_work_ms_per_point:120000}]){
   const wrong=f.platform(null,false,normalizeClockFeatureReview({...review,naturalBalanceReview:wrongPolicy}));
   assert.equal(wrong.inspectAll().clock.state,'unavailable');assert.deepEqual(readFileSync(f.worldPath),bytes);
  }
  platform=f.platform(null,false,review);ref={current:null};assert.equal(platform.inspectAll().clock.state,'ready');
  opened=await openExistingMigratedPreview({platform,activeRef:ref,targetMode:'clock',inspectAll:platform.inspectAll});assert.equal(opened.status,'open');
  state=opened.model;game=ref.current.session;assert.deepEqual(state.passages,passages);assert.deepEqual(f.record(),before);assert.equal(registry(),epoch);checkSheet(root().world.natural_balance.value);
 };
 // Walk the actual two admitted routes, including partial slices and arrivals.
 const forward=['TRAVEL','RESUME','TRAVEL','RESUME','RESUME'],back=['RETURN','RESUME','RESUME','RETURN','RESUME'];
 for(const row of forward)await act(row);
 assert.equal(statValues().endurance,7);assert.equal(root().world.natural_balance.endurance_toward_next_ms,15000);
 assert.ok(!state.view.choices.some(c=>c.id.startsWith('APPLY_JOB-')));assert.equal(sheet().occupation,'Not employed');
 await act('WAIT');assert.equal(root().world.natural_balance.endurance_toward_next_ms,15000);
 await reopen();assert.equal(statValues().endurance,7);
 for(const rows of [back,forward,back])for(const row of rows)await act(row,rows===back&&row==='RETURN');
 assert.equal(statValues().endurance,8);assert.equal(root().world.natural_balance.endurance_toward_next_ms,0);
 // Same selected discovery, still no ability before deliberate activation.
 await act('TRAVEL');await act('RESUME');await act('M2_INSPECT');await act('M2_CLAIM');assert.equal(root().world.awakening.acquisition.actors['FIX-P'].core,null);
 await act('M2_ACTIVATE');for(const row of ['TRAVEL','RESUME','RESUME'])await act(row);
 assert.ok(state.view.choices.some(c=>c.id.startsWith('APPLY_JOB-')));await act('APPLY_JOB');await act('ACCEPT_JOB');assert.equal(sheet().occupation,'Maintenance worker');
 const work=await act('WORK_SHIFT',true);assert.equal(work.own_effects[0].paid_minor,30);assert.equal(statValues().endurance,9);assert.equal(root().world.natural_balance.endurance_toward_next_ms,15000);
 await act('BUY_SUPPLY');assert.equal(root().world.economy.worker.accounts.worker.lots.reduce((n,l)=>n+l.amount_minor,0),100);
 const final=root(),record=f.record();await reopen();assert.deepEqual(f.record(),record);assert.equal(statValues().endurance,9);assert.equal(sheet().occupation,'Maintenance worker');
 await act('WAIT');assert.equal(root().world.natural_balance.endurance_toward_next_ms,15000);
 assert.equal(final.receipts.filter(x=>x.receipt.source_row_id==='M2_ACTIVATE').length,1);assert.equal(new Set(final.receipts.map(x=>x.command_id)).size,final.revision);
 platform.close();assert.equal(f.creates(),1);
 console.log('A02_V7_WALK_RESULT '+JSON.stringify({actions:final.revision,registryMatched:true,coldReopens:2,rollbackRecovered:true,endurance:9,walkQualification:true,opening:90,wage:30,purchase:20,credits:100,genesisEnvelopeDenied:true,oneCore:true}));
});


test('A02 V8 strength and walking unlock employment: one persistent world',async t=>{
 const f=setup(t,false);
 
 const tactical=load('../data/combat/m3_tactical_native_fixture.review.json');
 const mapping={version:1,policy_id:'A02-TEST',personal_minor:{scarce:0,savings:50,stable:90}};
 const component=createSkeletonNarrativeDiscoveryReview({definition,catalog,policy,healthPolicy,encounterDefinition},digest,mapping),flow=component.setup;
 const answers={name:'Rowan',upbringing:'parents',familyNow:'apart',siblings:'none',familyFinance:'wealthy',personalFinance:'stable',obligations:'none',housing:'rent',background:'machinery',mastery:'confirm',occupation:'seek',aliasMode:'none',alignment:'Undefined',abilityIntent:catalog.abilities[0].id,discovery:'reports',discoveryScenario:definition.sceneId,begin:'begin'};
 let d=flow.start();while(flow.current(d)){const s=flow.current(d);if(s.kind==='allocation')for(let i=0;i<s.budget;i++)d=flow.adjustMastery(d,'0:0',1);d=flow.choose(d,answers[s.id]);}
 const prepared=component.prepareDiscovery(d),finance=flow.prepareOpeningFinance(d),profile=prepared.profile;
 assert.equal(prepared.readyForWorld,false);assert.equal(finance.amount_minor,90);assert.equal(prepared.genesisIntent.finances.familyHistory,'wealthy');
 // Synthetic calibration only; never a default production character.
 const ids=["strength","agility","endurance","movement_speed","durability","dexterity","flexibility","coordination","balance","recovery","intelligence","perception","willpower","awareness","composure","memory","concentration","reasoning","creativity","adaptability","charisma","persuasion","empathy","leadership","deception","intimidation","negotiation","social_awareness"];
 const initialValues=Object.fromEntries(ids.map((id,i)=>[id,6+i%6]));
 initialValues.balance=7;initialValues.flexibility=0;initialValues.recovery=8;initialValues.agility=7;initialValues.movement_speed=8;initialValues.strength=7;initialValues.endurance=7;
 const balancePolicy={version:8,policy_id:'NATURAL-STRENGTH-PRACTICE-REVIEW',initial_value:7,sessions_per_point:2,initial_values:initialValues,walking_rates_mm_per_s:Array.from({length:21},(_,i)=>i===0?0:600+i*50),controlled_strike_min:{quick_agility:8,heavy_balance:8},hp_recovery_periods_ms:Array.from({length:21},(_,i)=>i===0?0:Math.max(15000,120000-i*7500)),endurance_conditioning_ms_per_point:60000,strength_sessions_per_point:2};
 const maintenance={version:1,policy_id:'MAINTENANCE-QUALIFICATION-REVIEW',minimum_strength:8,minimum_endurance:8};
 const review=normalizeClockFeatureReview({...prepared.featureReview,encounterReview:tactical,employmentReapplicationReview:true,openingFinanceReview:finance,naturalBalanceReview:balancePolicy,maintenanceQualificationReview:maintenance});
 let platform=f.platform(null,false,review),ref={current:null};
 assert.equal(platform.inspectAll().clock.state,'absent');
 await assert.rejects(()=>openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll,genesisIntent:prepared.genesisIntent,readyForWorld:prepared.readyForWorld}),/unsupported fresh genesis request/);
 assert.equal(f.creates(),0);assert.equal(ref.current,null);assert.equal(platform.inspectAll().clock.state,'absent');
 let opened=await openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll});
 assert.equal(opened.status,'open');
 let state=opened.model,game=ref.current.session;
 const root=()=>JSON.parse(f.record().bytes);
 const epoch=root().world.epoch_id;
 const sheet=()=>projectApprovedStatus(state.view,profile,{busy:state.busy,pending:state.pending||state.recoveryRequired});
 const balance=()=>sheet().attributes.find(a=>a.id==='balance');
 const statValues=()=>Object.fromEntries(sheet().attributes.map(a=>[a.id,a.value]));
 const checkSheet=value=>{const elapsed=root().receipts.reduce((n,x)=>{const r=x.receipt;return n+(['TRAVEL','RETURN','RESUME','WORK_SHIFT'].includes(r.source_row_id)?r.end_ms-r.start_ms:0);},0);const expectedEndurance=Math.min(20,7+Math.floor(elapsed/60000));const sessions=root().receipts.filter(x=>x.receipt.source_row_id==='TRAIN_STRENGTH').length;const expectedStrength=Math.min(20,7+Math.floor(sessions/2));assert.deepEqual(statValues(),{...initialValues,balance:value,endurance:expectedEndurance,strength:expectedStrength});assert.equal(root().world.natural_balance.strength_value,expectedStrength);assert.equal(root().world.natural_balance.strength_toward_next,expectedStrength===20?0:sessions%2);assert.equal(root().world.natural_balance.endurance_value,expectedEndurance);assert.equal(root().world.natural_balance.endurance_toward_next_ms,expectedEndurance===20?0:elapsed%60000);assert.deepEqual(root().world.natural_balance.policy.initial_values,initialValues);};
 assert.equal(balance().value,7);assert.equal(sheet().occupation,'Not employed');checkSheet(7);
 const registry=()=>{const db=new DatabaseSync(f.lockPath,{readOnly:true});try{return db.prepare('SELECT epoch FROM clock_epoch_reservation WHERE singleton=1').get().epoch;}finally{db.close();}};
 assert.match(epoch,/^E-[a-f0-9]{32}$/);assert.equal(registry(),epoch);
 assert.equal(root().revision,0);assert.equal(root().world.economy.opening_finance.epoch_id,epoch);assert.equal(root().world.economy.opening_finance.policy_id,finance.policy_id);assert.deepEqual(root().world.maintenance_qualification_review,maintenance);assert.equal(root().world.awakening.acquisition.actors['FIX-P'].core,null);assert.equal(root().world.economy.worker.accounts.worker.lots.reduce((n,l)=>n+l.amount_minor,0),90);
 const act=async(row,rollback=false)=>{
  const rev=state.view.revision,c=state.view.choices.find(x=>x.id===row+'-'+rev);assert.ok(c,'missing '+row+' at '+rev+' choices '+state.view.choices.map(c=>c.id).join(','));
  const before=f.record();game.select(c.id);assert.deepEqual(f.record(),before);
  if(rollback){const d=new DatabaseSync(f.worldPath);try{d.exec("CREATE TRIGGER combined_fail BEFORE UPDATE ON preview_record BEGIN SELECT RAISE(ABORT,'injected world rollback'); END");}finally{d.close();}}
  state=await game.continue();
  if(rollback){assert.equal(state.pending,true);assert.deepEqual(f.record(),before);assert.ok(sheet().attributes.every(a=>a.value===null));assert.equal(sheet().occupation,null);const d=new DatabaseSync(f.worldPath);try{d.exec('DROP TRIGGER combined_fail');}finally{d.close();}state=await game.refresh();}
  assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,rev+1);
  const receipt=root().receipts.at(-1).receipt;assert.equal(receipt.source_row_id,row);assert.equal(receipt.epoch_id,epoch);checkSheet(root().world.natural_balance.value);return receipt;
 };
 const reopen=async()=>{
  const before=f.record(),passages=state.passages;platform.close();
  const bytes=readFileSync(f.worldPath);
  const {strength_sessions_per_point:omitted,...prior}=balancePolicy;
  for(const wrongPolicy of [{...balancePolicy,strength_sessions_per_point:3},{...balancePolicy,endurance_conditioning_ms_per_point:120000},{...prior,version:7,policy_id:'NATURAL-WALK-CONDITIONING-REVIEW'}]){
   const wrong=f.platform(null,false,normalizeClockFeatureReview({...review,naturalBalanceReview:wrongPolicy}));
   assert.equal(wrong.inspectAll().clock.state,'unavailable');assert.deepEqual(readFileSync(f.worldPath),bytes);
  }
  platform=f.platform(null,false,review);ref={current:null};assert.equal(platform.inspectAll().clock.state,'ready');
  opened=await openExistingMigratedPreview({platform,activeRef:ref,targetMode:'clock',inspectAll:platform.inspectAll});assert.equal(opened.status,'open');
  state=opened.model;game=ref.current.session;assert.deepEqual(state.passages,passages);assert.deepEqual(f.record(),before);assert.equal(registry(),epoch);checkSheet(root().world.natural_balance.value);
 };
 // Walk the actual two admitted routes, including partial slices and arrivals.
 const forward=['TRAVEL','RESUME','TRAVEL','RESUME','RESUME'],back=['RETURN','RESUME','RESUME','RETURN','RESUME'];
 for(const row of forward)await act(row);
 assert.equal(statValues().endurance,7);assert.equal(root().world.natural_balance.endurance_toward_next_ms,15000);
 assert.ok(!state.view.choices.some(c=>c.id.startsWith('APPLY_JOB-')));assert.equal(sheet().occupation,'Not employed');
 await act('WAIT');assert.equal(root().world.natural_balance.endurance_toward_next_ms,15000);
 await reopen();assert.equal(statValues().endurance,7);
 for(const rows of [back,forward,back])for(const row of rows)await act(row,rows===back&&row==='RETURN');
 assert.equal(statValues().endurance,8);assert.equal(root().world.natural_balance.endurance_toward_next_ms,0);
 // Confirm the independent Strength restriction even when Endurance qualifies.
 for(const row of forward)await act(row);
 assert.equal(statValues().endurance,8);assert.equal(statValues().strength,7);assert.ok(!state.view.choices.some(c=>c.id.startsWith('APPLY_JOB-')));
 assert.ok(!state.view.choices.some(c=>c.id.startsWith('TRAIN_STRENGTH-')));
 for(const row of back)await act(row);
 await act('TRAIN_STRENGTH');assert.equal(statValues().strength,7);assert.equal(root().world.natural_balance.strength_toward_next,1);assert.ok(!state.view.choices.some(c=>c.id.startsWith('TRAIN_STRENGTH-')));
 await act('WAIT_MINUTE');assert.equal(root().world.natural_balance.strength_toward_next,1);
 await act('TRAIN_STRENGTH',true);assert.equal(statValues().strength,8);assert.equal(root().world.natural_balance.strength_toward_next,0);
 assert.equal(root().world.natural_balance.value,7);assert.equal(root().world.natural_balance.toward_next,0);
 // Same selected discovery, still no ability before deliberate activation.
 await act('TRAVEL');await act('RESUME');await act('M2_INSPECT');await act('M2_CLAIM');assert.equal(root().world.awakening.acquisition.actors['FIX-P'].core,null);
 await act('M2_ACTIVATE');for(const row of ['TRAVEL','RESUME','RESUME'])await act(row);
 assert.ok(state.view.choices.some(c=>c.id.startsWith('APPLY_JOB-')));await act('APPLY_JOB');await act('ACCEPT_JOB');assert.equal(sheet().occupation,'Maintenance worker');
 const work=await act('WORK_SHIFT',true);assert.equal(work.own_effects[0].paid_minor,30);assert.equal(statValues().endurance,9);assert.equal(root().world.natural_balance.endurance_toward_next_ms,45000);
 await act('BUY_SUPPLY');assert.equal(root().world.economy.worker.accounts.worker.lots.reduce((n,l)=>n+l.amount_minor,0),100);
 const final=root(),record=f.record();await reopen();assert.deepEqual(f.record(),record);assert.equal(statValues().endurance,9);assert.equal(sheet().occupation,'Maintenance worker');
 await act('WAIT');assert.equal(root().world.natural_balance.endurance_toward_next_ms,45000);assert.equal(statValues().strength,8);assert.equal(root().receipts.filter(x=>x.receipt.source_row_id==='TRAIN_STRENGTH').length,2);
 assert.equal(final.receipts.filter(x=>x.receipt.source_row_id==='M2_ACTIVATE').length,1);assert.equal(new Set(final.receipts.map(x=>x.command_id)).size,final.revision);
 platform.close();assert.equal(f.creates(),1);
 console.log('A02_V8_STRENGTH_WALK_RESULT '+JSON.stringify({actions:final.revision,registryMatched:true,coldReopens:2,rollbackRecovered:true,endurance:9,strength:8,strengthQualification:true,walkQualification:true,opening:90,wage:30,purchase:20,credits:100,genesisEnvelopeDenied:true,oneCore:true}));
});

test('V8 batched clinic and Chronicle: persistent round trip',async t=>{
 const f=setup(t,false);
 
 const tactical=load('../data/combat/m3_tactical_native_fixture.review.json');
 const mapping={version:1,policy_id:'A02-TEST',personal_minor:{scarce:0,savings:50,stable:90}};
 const component=createSkeletonNarrativeDiscoveryReview({definition,catalog,policy,healthPolicy,encounterDefinition},digest,mapping),flow=component.setup;
 const answers={name:'Rowan',upbringing:'parents',familyNow:'apart',siblings:'none',familyFinance:'wealthy',personalFinance:'stable',obligations:'none',housing:'rent',background:'machinery',mastery:'confirm',occupation:'seek',aliasMode:'none',alignment:'Undefined',abilityIntent:catalog.abilities[0].id,discovery:'reports',discoveryScenario:definition.sceneId,begin:'begin'};
 let d=flow.start();while(flow.current(d)){const s=flow.current(d);if(s.kind==='allocation')for(let i=0;i<s.budget;i++)d=flow.adjustMastery(d,'0:0',1);d=flow.choose(d,answers[s.id]);}
 const prepared=component.prepareDiscovery(d),finance=flow.prepareOpeningFinance(d),profile=prepared.profile;
 assert.equal(prepared.readyForWorld,false);assert.equal(finance.amount_minor,90);assert.equal(prepared.genesisIntent.finances.familyHistory,'wealthy');
 // Synthetic calibration only; never a default production character.
 const ids=["strength","agility","endurance","movement_speed","durability","dexterity","flexibility","coordination","balance","recovery","intelligence","perception","willpower","awareness","composure","memory","concentration","reasoning","creativity","adaptability","charisma","persuasion","empathy","leadership","deception","intimidation","negotiation","social_awareness"];
 const initialValues=Object.fromEntries(ids.map((id,i)=>[id,6+i%6]));
 initialValues.balance=7;initialValues.flexibility=0;initialValues.recovery=8;initialValues.agility=7;initialValues.movement_speed=8;initialValues.strength=7;initialValues.endurance=7;
 const balancePolicy={version:8,policy_id:'NATURAL-STRENGTH-PRACTICE-REVIEW',initial_value:7,sessions_per_point:2,initial_values:initialValues,walking_rates_mm_per_s:Array.from({length:21},(_,i)=>i===0?0:600+i*50),controlled_strike_min:{quick_agility:8,heavy_balance:8},hp_recovery_periods_ms:Array.from({length:21},(_,i)=>i===0?0:Math.max(15000,120000-i*7500)),endurance_conditioning_ms_per_point:120000,strength_sessions_per_point:2};
 const maintenance={version:1,policy_id:'MAINTENANCE-QUALIFICATION-REVIEW',minimum_strength:8,minimum_endurance:8};
 const review=normalizeClockFeatureReview({...prepared.featureReview,encounterReview:tactical,employmentReapplicationReview:true,openingFinanceReview:finance,naturalBalanceReview:balancePolicy,maintenanceQualificationReview:maintenance,clinicApproachReview:true,clinicBatchedWalkingReview:true});
 let platform=f.platform(null,false,review),ref={current:null};
 assert.equal(platform.inspectAll().clock.state,'absent');
 await assert.rejects(()=>openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll,genesisIntent:prepared.genesisIntent,readyForWorld:prepared.readyForWorld}),/unsupported fresh genesis request/);
 assert.equal(f.creates(),0);assert.equal(ref.current,null);assert.equal(platform.inspectAll().clock.state,'absent');
 let opened=await openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll});
 assert.equal(opened.status,'open');
 let state=opened.model,game=ref.current.session;
 const root=()=>JSON.parse(f.record().bytes);
 const epoch=root().world.epoch_id;
 const sheet=()=>projectApprovedStatus(state.view,profile,{busy:state.busy,pending:state.pending||state.recoveryRequired});
 const balance=()=>sheet().attributes.find(a=>a.id==='balance');
 const statValues=()=>Object.fromEntries(sheet().attributes.map(a=>[a.id,a.value]));
 const checkSheet=value=>{const elapsed=root().receipts.reduce((n,x)=>{const r=x.receipt;return n+(['TRAVEL','RETURN','RESUME','WORK_SHIFT'].includes(r.source_row_id)?r.end_ms-r.start_ms:0);},0);const expectedEndurance=Math.min(20,7+Math.floor(elapsed/120000));const sessions=root().receipts.filter(x=>x.receipt.source_row_id==='TRAIN_STRENGTH').length;const expectedStrength=Math.min(20,7+Math.floor(sessions/2));assert.deepEqual(statValues(),{...initialValues,balance:value,endurance:expectedEndurance,strength:expectedStrength});assert.equal(root().world.natural_balance.strength_value,expectedStrength);assert.equal(root().world.natural_balance.strength_toward_next,expectedStrength===20?0:sessions%2);assert.equal(root().world.natural_balance.endurance_value,expectedEndurance);assert.equal(root().world.natural_balance.endurance_toward_next_ms,expectedEndurance===20?0:elapsed%120000);assert.deepEqual(root().world.natural_balance.policy.initial_values,initialValues);};
 assert.equal(balance().value,7);assert.equal(sheet().occupation,'Not employed');checkSheet(7);
 const registry=()=>{const db=new DatabaseSync(f.lockPath,{readOnly:true});try{return db.prepare('SELECT epoch FROM clock_epoch_reservation WHERE singleton=1').get().epoch;}finally{db.close();}};
 assert.match(epoch,/^E-[a-f0-9]{32}$/);assert.equal(registry(),epoch);
 assert.equal(root().revision,0);assert.equal(root().world.economy.opening_finance.epoch_id,epoch);assert.equal(root().world.economy.opening_finance.policy_id,finance.policy_id);assert.deepEqual(root().world.maintenance_qualification_review,maintenance);assert.equal(root().world.awakening.acquisition.actors['FIX-P'].core,null);assert.equal(root().world.economy.worker.accounts.worker.lots.reduce((n,l)=>n+l.amount_minor,0),90);
 const act=async(row,rollback=false)=>{
  const rev=state.view.revision,c=state.view.choices.find(x=>x.id===row+'-'+rev);assert.ok(c,'missing '+row+' at '+rev+' choices '+state.view.choices.map(c=>c.id).join(','));
  const before=f.record();game.select(c.id);assert.deepEqual(f.record(),before);
  if(rollback){const d=new DatabaseSync(f.worldPath);try{d.exec("CREATE TRIGGER combined_fail BEFORE UPDATE ON preview_record BEGIN SELECT RAISE(ABORT,'injected world rollback'); END");}finally{d.close();}}
  state=await game.continue();
  if(rollback){assert.equal(state.pending,true);assert.deepEqual(f.record(),before);assert.ok(sheet().attributes.every(a=>a.value===null));assert.equal(sheet().occupation,null);const d=new DatabaseSync(f.worldPath);try{d.exec('DROP TRIGGER combined_fail');}finally{d.close();}state=await game.refresh();}
  assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,rev+1);
  const receipt=root().receipts.at(-1).receipt;assert.equal(receipt.source_row_id,row);assert.equal(receipt.epoch_id,epoch);checkSheet(root().world.natural_balance.value);return receipt;
 };
 const reopen=async()=>{
  const before=f.record(),passages=state.passages,map=state.map,journal=state.journal;platform.close();
  const bytes=readFileSync(f.worldPath);
  const {strength_sessions_per_point:omitted,...prior}=balancePolicy;
  for(const wrongPolicy of [{...balancePolicy,strength_sessions_per_point:3},{...balancePolicy,endurance_conditioning_ms_per_point:180000},{...prior,version:7,policy_id:'NATURAL-WALK-CONDITIONING-REVIEW'}]){
   const wrong=f.platform(null,false,normalizeClockFeatureReview({...review,naturalBalanceReview:wrongPolicy}));
   assert.equal(wrong.inspectAll().clock.state,'unavailable');assert.deepEqual(readFileSync(f.worldPath),bytes);
  }
  const {clinicBatchedWalkingReview:omittedBatch,...unbatched}=review;
  const wrongBatch=f.platform(null,false,normalizeClockFeatureReview(unbatched));assert.equal(wrongBatch.inspectAll().clock.state,'unavailable');assert.deepEqual(readFileSync(f.worldPath),bytes);
  platform=f.platform(null,false,review);ref={current:null};assert.equal(platform.inspectAll().clock.state,'ready');
  opened=await openExistingMigratedPreview({platform,activeRef:ref,targetMode:'clock',inspectAll:platform.inspectAll});assert.equal(opened.status,'open');
  state=opened.model;game=ref.current.session;assert.deepEqual(state.passages,passages);assert.deepEqual(state.map,map);assert.deepEqual(state.journal,journal);assert.deepEqual(f.record(),before);assert.equal(registry(),epoch);checkSheet(root().world.natural_balance.value);
 };
 const starting=root().world.now_ms,initialEconomy=root().world.economy;
 assert.deepEqual(state.map.locations.map(p=>p.id),['LOC-0001']);
 const legs=[['LOC-0002',6000,3000],['LOC-0003',9000,3000],['LOC-0004',8000,3000],['LOC-0005',100000,30000],['LOC-0006',200000,30000],['LOC-0009',80000,30000]];
 async function move(target,mm,max,direction,inject=false){
  let remaining=mm,steps=0;
  while(remaining>0){const dt=Math.min(remaining,max),r=await act(steps===0?direction:'RESUME',inject&&steps===0);
   assert.equal(r.end_ms-r.start_ms,dt);remaining-=dt;steps++;
   const effect=r.own_effects[0];assert.equal(effect.kind,remaining===0?'arrival':'travel_progress');
   if(remaining>0){assert.equal(effect.traversed_mm,dt);assert.equal(effect.remaining_mm,remaining);assert.equal(state.map.current,'In transit');assert.equal(state.map.remaining_mm,remaining);}
  }
  assert.equal(root().world.player.location_id,target);assert.ok(state.map.locations.some(p=>p.id===target));assert.ok(state.passages.at(-1).text.startsWith('You '));return steps;
 }
 for(const [target,mm,max] of legs){
  if(target==='LOC-0005'){assert.equal(state.map.locations.length,4);assert.equal(state.map.routes.length,3);}
  await move(target,mm,max,'TRAVEL',target==='LOC-0005');
 }
 assert.equal(root().revision,22);assert.equal(root().world.now_ms-starting,403000);
 assert.equal(state.map.current,'Community clinic');assert.equal(state.map.locations.length,7);assert.equal(state.map.routes.length,6);assert.equal(state.journal.entries.length,6);assert.equal(state.view.activity.walked_mm,403000);
 assert.ok(!state.view.choices.some(c=>/TREAT|BUY_SUPPLY|WORK_SHIFT/.test(c.id)));assert.equal(statValues().endurance,10);assert.equal(statValues().strength,7);
 assert.equal(root().world.awakening.acquisition.actors['FIX-P'].core,null);assert.deepEqual(root().world.economy,initialEconomy);
 await reopen();
 const targets=['LOC-0006','LOC-0005','LOC-0004','LOC-0003','LOC-0002','LOC-0001'];
 for(const [i,leg] of [...legs].reverse().entries())await move(targets[i],leg[1],leg[2],'RETURN');
 const final=root(),record=f.record();assert.equal(final.revision,44);assert.equal(final.world.now_ms-starting,806000);assert.equal(state.view.activity.walked_mm,806000);
 assert.equal(state.map.current,'Apartment B2');assert.equal(state.map.locations.length,7);assert.equal(state.journal.entries.length,6);assert.equal(statValues().endurance,13);assert.equal(final.world.natural_balance.endurance_toward_next_ms,86000);
 assert.deepEqual(final.world.economy,initialEconomy);assert.equal(final.world.health.actors.find(a=>a.actor_id==='FIX-P').current_hp,10);
 assert.equal(new Set(final.receipts.map(x=>x.command_id)).size,44);
 await reopen();assert.deepEqual(f.record(),record);await act('WAIT');assert.equal(statValues().endurance,13);assert.equal(state.view.activity.walked_mm,806000);
 platform.close();assert.equal(f.creates(),1);
 console.log('CLINIC_BATCH_SQLITE_RESULT '+JSON.stringify({actions:final.revision,walkedMm:806000,elapsedMs:806000,endurance:13,carryMs:86000,strength:7,discovered:7,firstVisits:6,coldReopens:2,registryMatched:true,rollbackRecovered:true,health:10,genesisEnvelopeDenied:true,noTreatment:true}));
});

test('RPG-first personal path: zero Credits, no job, discovery and technique mastery',async t=>{
 const f=setup(t,false),mapping={version:1,policy_id:'A02-TEST',personal_minor:{scarce:0,savings:50,stable:90}};
 const component=createSkeletonNarrativeDiscoveryReview({definition,catalog,policy,healthPolicy,encounterDefinition},digest,mapping),flow=component.setup;
 const answers={name:'Rowan',upbringing:'unstable',familyNow:'unsettled',siblings:'none',familyFinance:'tight',personalFinance:'scarce',obligations:'none',housing:'rent',background:'machinery',mastery:'confirm',occupation:'personal',aliasMode:'none',alignment:'Undefined',abilityIntent:'AB-00001',discovery:'reports',discoveryScenario:definition.sceneId,begin:'begin'};
 let d=flow.start();while(flow.current(d)){const step=flow.current(d);if(step.kind==='allocation')for(let i=0;i<step.budget;i++)d=flow.adjustMastery(d,'0:0',1);d=flow.choose(d,answers[step.id]);}
 const prepared=component.prepareDiscovery(d),finance=flow.prepareOpeningFinance(d),profile=prepared.profile;
 assert.equal(prepared.genesisIntent.occupationIntent,'personal');assert.equal(finance.amount_minor,0);assert.equal(prepared.readyForWorld,false);
 const ids=["strength","agility","endurance","movement_speed","durability","dexterity","flexibility","coordination","balance","recovery","intelligence","perception","willpower","awareness","composure","memory","concentration","reasoning","creativity","adaptability","charisma","persuasion","empathy","leadership","deception","intimidation","negotiation","social_awareness"];
 const initial_values=Object.fromEntries(ids.map(id=>[id,7]));initial_values.movement_speed=8;initial_values.recovery=8;
 const balancePolicy={version:8,policy_id:'NATURAL-STRENGTH-PRACTICE-REVIEW',initial_value:7,sessions_per_point:2,initial_values,walking_rates_mm_per_s:Array.from({length:21},(_,i)=>i===0?0:600+i*50),controlled_strike_min:{quick_agility:8,heavy_balance:8},hp_recovery_periods_ms:Array.from({length:21},(_,i)=>i===0?0:Math.max(15000,120000-i*7500)),endurance_conditioning_ms_per_point:120000,strength_sessions_per_point:2};
 const review=normalizeClockFeatureReview({...prepared.featureReview,openingFinanceReview:finance,naturalBalanceReview:balancePolicy,maintenanceQualificationReview:{version:1,policy_id:'MAINTENANCE-QUALIFICATION-REVIEW',minimum_strength:8,minimum_endurance:8}});
 let platform=f.platform(null,false,review),ref={current:null};
 await assert.rejects(()=>openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll,genesisIntent:prepared.genesisIntent,readyForWorld:prepared.readyForWorld}),/unsupported fresh genesis request/);assert.equal(f.creates(),0);
 let opened=await openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll});assert.equal(opened.status,'open');
 let state=opened.model,game=ref.current.session;
 const root=()=>JSON.parse(f.record().bytes),epoch=root().world.epoch_id,initialEconomy=root().world.economy;
 const actor=()=>root().world.awakening.acquisition.actors['FIX-P'],fragment=()=>root().world.awakening.acquisition.fragments[definition.initialAllocation.fragmentId],progress=()=>root().world.awakening.progression;
 const available=row=>state.view.choices.some(c=>c.id===row+'-'+state.view.revision);
 const sheet=()=>projectApprovedStatus(state.view,profile,{busy:state.busy,pending:state.pending||state.recoveryRequired});
 const registry=()=>{const db=new DatabaseSync(f.lockPath,{readOnly:true});try{return db.prepare('SELECT epoch FROM clock_epoch_reservation WHERE singleton=1').get().epoch;}finally{db.close();}};
 const check=()=>{assert.equal(sheet().occupation,'Not employed');assert.deepEqual(root().world.economy,initialEconomy);assert.equal(root().world.economy.worker.accounts.worker.lots.length,0);assert.equal(registry(),epoch);};
 check();assert.equal(actor().core,null);assert.ok(!available('TRAIN_CONTACT_BIAS'));assert.ok(!available('TRAIN_RELEASE_BIAS'));
 const act=async(row,fault=false)=>{
  const rev=state.view.revision,c=state.view.choices.find(x=>x.id===row+'-'+rev);assert.ok(c,'missing '+row+' at '+rev);
  const before=f.record();game.select(c.id);assert.deepEqual(f.record(),before);
  if(fault){const db=new DatabaseSync(f.worldPath);try{db.exec("CREATE TRIGGER rpg_fail BEFORE UPDATE ON preview_record BEGIN SELECT RAISE(ABORT,'injected rollback'); END");}finally{db.close();}}
  state=await game.continue();
  if(fault){assert.equal(state.pending,true);assert.deepEqual(f.record(),before);const db=new DatabaseSync(f.worldPath);try{db.exec('DROP TRIGGER rpg_fail');}finally{db.close();}state=await game.refresh();}
  assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,rev+1);check();
  const r=root().receipts.at(-1).receipt;assert.equal(r.source_row_id,row);assert.equal(r.end_ms-r.start_ms,c.expected_duration_ms);return r;
 };
 const reopen=async()=>{const before=f.record(),passages=state.passages;platform.close();platform=f.platform(null,false,review);ref={current:null};opened=await openExistingMigratedPreview({platform,activeRef:ref,targetMode:'clock',inspectAll:platform.inspectAll});assert.equal(opened.status,'open');state=opened.model;game=ref.current.session;assert.deepEqual(f.record(),before);assert.deepEqual(state.passages,passages);check();};
 await act('TRAVEL');await act('RESUME');await act('M2_INSPECT');await act('M2_CLAIM');assert.equal(actor().core,null);
 await act('M2_ACTIVATE');assert.equal(actor().core,'AB-00001');assert.equal(fragment().inert,true);
 await act('RETURN');await act('RESUME');assert.ok(available('TRAIN_CONTACT_BIAS'));assert.ok(!available('TRAIN_RELEASE_BIAS'));
 await act('WAIT');assert.equal(progress().core,0);await reopen();
 let unlock=null,drills=0,elapsed=0;
 for(let i=0;i<30&&!available('TRAIN_RELEASE_BIAS');i++){
  const before=progress().core;const r=await act('TRAIN_CONTACT_BIAS',i===0);
  assert.ok(progress().core>before);assert.equal(r.own_effects[0].mastery_delta,progress().core-before);
  drills++;elapsed+=r.end_ms-r.start_ms;if(r.own_effects[0].unlocked.includes('AB-00001-N02'))unlock=r;
 }
 assert.ok(unlock,'real mastery unlock missing');assert.ok(available('TRAIN_RELEASE_BIAS'));assert.equal(progress().available.includes('AB-00001-N02'),true);
 const beforeRelease=progress().core,r=await act('TRAIN_RELEASE_BIAS');assert.equal(r.own_effects[0].technique_id,'AB-00001-N02');assert.ok(progress().core>beforeRelease);assert.match(state.passages.at(-1).text,/Release Bias/);
 const final=root(),saved=f.record();assert.equal(final.receipts.filter(x=>x.receipt.source_row_id==='M2_ACTIVATE').length,1);assert.equal(final.receipts.filter(x=>/^(APPLY_JOB|ACCEPT_JOB|WORK_SHIFT|BUY_SUPPLY)$/.test(x.receipt.source_row_id)).length,0);assert.equal(new Set(final.receipts.map(x=>x.command_id)).size,final.revision);
 await reopen();assert.deepEqual(f.record(),saved);assert.ok(available('TRAIN_RELEASE_BIAS'));assert.equal(fragment().inert,true);
 platform.close();assert.equal(f.creates(),1);
 console.log('RPG_PERSONAL_MASTERY_RESULT '+JSON.stringify({actions:final.revision,drills,practiceMs:elapsed,coreMastery:final.world.awakening.progression.core,unlocked:'AB-00001-N02',actualTechniqueUse:true,openingCredits:0,employmentActions:0,coldReopens:2,rollbackRecovered:true,oneCore:true,completeGenesis:false}));
});

test('RPG-first counter and ability discovery: native persistent journal',async t=>{
 const f=setup(t,false),mapping={version:1,policy_id:'A02-TEST',personal_minor:{scarce:0,savings:50,stable:90}};
 const component=createSkeletonNarrativeDiscoveryReview({definition,catalog,policy,healthPolicy,encounterDefinition},digest,mapping),flow=component.setup;
 const answers={name:'Rowan',upbringing:'unstable',familyNow:'unsettled',siblings:'none',familyFinance:'tight',personalFinance:'scarce',obligations:'none',housing:'rent',background:'machinery',mastery:'confirm',occupation:'personal',aliasMode:'none',alignment:'Undefined',abilityIntent:'AB-00001',discovery:'reports',discoveryScenario:definition.sceneId,begin:'begin'};
 let d=flow.start();while(flow.current(d)){const step=flow.current(d);if(step.kind==='allocation')for(let i=0;i<step.budget;i++)d=flow.adjustMastery(d,'0:0',1);d=flow.choose(d,answers[step.id]);}
 const prepared=component.prepareDiscovery(d),finance=flow.prepareOpeningFinance(d),profile=prepared.profile;
 assert.equal(prepared.genesisIntent.occupationIntent,'personal');assert.equal(finance.amount_minor,0);assert.equal(prepared.readyForWorld,false);
 const ids=["strength","agility","endurance","movement_speed","durability","dexterity","flexibility","coordination","balance","recovery","intelligence","perception","willpower","awareness","composure","memory","concentration","reasoning","creativity","adaptability","charisma","persuasion","empathy","leadership","deception","intimidation","negotiation","social_awareness"];
 const initial_values=Object.fromEntries(ids.map(id=>[id,7]));initial_values.movement_speed=8;initial_values.recovery=8;initial_values.agility=12;initial_values.balance=8;
 const balancePolicy={version:8,policy_id:'NATURAL-STRENGTH-PRACTICE-REVIEW',initial_value:8,sessions_per_point:2,initial_values,walking_rates_mm_per_s:Array.from({length:21},(_,i)=>i===0?0:600+i*50),controlled_strike_min:{quick_agility:8,heavy_balance:8},hp_recovery_periods_ms:Array.from({length:21},(_,i)=>i===0?0:Math.max(15000,120000-i*7500)),endurance_conditioning_ms_per_point:120000,strength_sessions_per_point:2};
 const tactical=load('../data/combat/m3_tactical_counter_native_fixture.review.json');
 const review=normalizeClockFeatureReview({...prepared.featureReview,encounterReview:tactical,openingFinanceReview:finance,naturalBalanceReview:balancePolicy,maintenanceQualificationReview:{version:1,policy_id:'MAINTENANCE-QUALIFICATION-REVIEW',minimum_strength:8,minimum_endurance:8}});
 let platform=f.platform(null,false,review),ref={current:null};
 await assert.rejects(()=>openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll,genesisIntent:prepared.genesisIntent,readyForWorld:prepared.readyForWorld}),/unsupported fresh genesis request/);assert.equal(f.creates(),0);
 let opened=await openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll});assert.equal(opened.status,'open');
 let state=opened.model,game=ref.current.session;
 const root=()=>JSON.parse(f.record().bytes),epoch=root().world.epoch_id,initialEconomy=root().world.economy;
 const actor=()=>root().world.awakening.acquisition.actors['FIX-P'],fragment=()=>root().world.awakening.acquisition.fragments[definition.initialAllocation.fragmentId],progress=()=>root().world.awakening.progression;
 const available=row=>state.view.choices.some(c=>c.id===row+'-'+state.view.revision);
 const sheet=()=>projectApprovedStatus(state.view,profile,{busy:state.busy,pending:state.pending||state.recoveryRequired});
 const registry=()=>{const db=new DatabaseSync(f.lockPath,{readOnly:true});try{return db.prepare('SELECT epoch FROM clock_epoch_reservation WHERE singleton=1').get().epoch;}finally{db.close();}};
 const check=()=>{assert.equal(sheet().occupation,'Not employed');assert.deepEqual(root().world.economy,initialEconomy);assert.equal(root().world.economy.worker.accounts.worker.lots.length,0);assert.equal(registry(),epoch);};
 check();assert.equal(actor().core,null);assert.ok(!available('TRAIN_CONTACT_BIAS'));assert.ok(!available('TRAIN_RELEASE_BIAS'));
 const act=async(row,fault=false)=>{
  const rev=state.view.revision,c=state.view.choices.find(x=>x.id===row+'-'+rev);assert.ok(c,'missing '+row+' at '+rev);
  const before=f.record();game.select(c.id);assert.deepEqual(f.record(),before);
  if(fault){const db=new DatabaseSync(f.worldPath);try{db.exec("CREATE TRIGGER rpg_fail BEFORE UPDATE ON preview_record BEGIN SELECT RAISE(ABORT,'injected rollback'); END");}finally{db.close();}}
  state=await game.continue();
  if(fault){assert.equal(state.pending,true);assert.deepEqual(f.record(),before);const db=new DatabaseSync(f.worldPath);try{db.exec('DROP TRIGGER rpg_fail');}finally{db.close();}state=await game.refresh();}
  assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,rev+1);check();
  const r=root().receipts.at(-1).receipt;assert.equal(r.source_row_id,row);assert.equal(r.end_ms-r.start_ms,c.expected_duration_ms);return r;
 };
 const reopen=async()=>{const before=f.record(),passages=state.passages,journal=state.journal;platform.close();const bytes=readFileSync(f.worldPath);const wrong=f.platform(null,false,normalizeClockFeatureReview({...review,encounterReview:load('../data/combat/m3_tactical_native_fixture.review.json')}));assert.equal(wrong.inspectAll().clock.state,'unavailable');assert.deepEqual(readFileSync(f.worldPath),bytes);platform=f.platform(null,false,review);ref={current:null};opened=await openExistingMigratedPreview({platform,activeRef:ref,targetMode:'clock',inspectAll:platform.inspectAll});assert.equal(opened.status,'open');state=opened.model;game=ref.current.session;assert.deepEqual(f.record(),before);assert.deepEqual(state.passages,passages);assert.deepEqual(state.journal,journal);check();};
 const {stageChronicleAction}=await import('./chronicle_actions.mjs'),{tacticalOpportunityAction}=await import('./journal_record_actions.mjs');
 for(let i=0;i<6;i++)await act('REST_HOME');
 await act('TRAVEL');await act('RESUME');await act('M2_INSPECT');await act('M2_CLAIM');assert.equal(actor().core,null);
 await act('M2_ACTIVATE');assert.equal(actor().core,'AB-00001');assert.equal(fragment().inert,true);
 for(const row of ['TRAVEL','RESUME','RESUME'])await act(row);
 for(let i=0;i<24&&!available('M3_TACTICAL_ENTER');i++)await act('WAIT');
 assert.ok(available('M3_TACTICAL_ENTER'));assert.equal(state.journal.tacticalOpportunity.status,'available');
 const before=f.record(),a=tacticalOpportunityAction(state);assert.ok(a);assert.equal(stageChronicleAction(game,'tactical',a.id).selected,a.id);assert.deepEqual(f.record(),before);
 state=await game.continue();check();assert.equal(state.journal.tacticalOpportunity.status,'active');assert.ok(available('M3_TACTICAL_COUNTER'));
 const counter=await act('M3_TACTICAL_COUNTER',true);assert.equal(counter.content_version,'m3-tactical-counter-review-v1');assert.equal(counter.own_effects[0].landed_strike,true);assert.equal(counter.own_effects[0].own_hp_lost,0);assert.match(state.passages.at(-1).text,/land a controlled counter/);
 await reopen();assert.equal(state.journal.tacticalOpportunity.landed_strikes,1);assert.ok(!available('M3_TACTICAL_COUNTER'));
 await act('M3_TACTICAL_GUARD');await act('M3_TACTICAL_STRIKE');assert.equal(state.journal.tacticalOpportunity.status,'completed');assert.equal(state.journal.tacticalOpportunity.landed_strikes,2);assert.equal(state.journal.tacticalOpportunity.hp_lost,0);
 assert.equal(root().world.health.actors.find(a=>a.actor_id==='FIX-P').current_hp,10);
 for(const row of ['RETURN','RESUME','RESUME','RETURN','RESUME'])await act(row);
 assert.ok(available('TRAIN_CONTACT_BIAS'));const drill=await act('TRAIN_CONTACT_BIAS');assert.ok(drill.own_effects[0].mastery_delta>0);
 const final=root(),saved=f.record();assert.equal(final.receipts.filter(x=>x.receipt.source_row_id==='M2_ACTIVATE').length,1);assert.equal(final.receipts.filter(x=>/^(APPLY_JOB|ACCEPT_JOB|WORK_SHIFT|BUY_SUPPLY)$/.test(x.receipt.source_row_id)).length,0);assert.equal(new Set(final.receipts.map(x=>x.command_id)).size,final.revision);
 await reopen();assert.deepEqual(f.record(),saved);assert.equal(state.journal.tacticalOpportunity.status,'completed');assert.equal(actor().core,'AB-00001');assert.equal(fragment().inert,true);assert.ok(progress().core>0);
 platform.close();assert.equal(f.creates(),1);
 console.log('RPG_COUNTER_APP_RESULT '+JSON.stringify({actions:final.revision,credits:0,employmentActions:0,counter:true,landed:2,hpLost:0,mastery:final.world.awakening.progression.core,oneCore:true,coldReopens:2,rollbackRecovered:true,registryMatched:true,completeGenesis:false}));
});


test('RPG-first bounded practice: native registry and SQLite',async t=>{
 const f=setup(t,false),mapping={version:1,policy_id:'A02-TEST',personal_minor:{scarce:0,savings:50,stable:90}};
 const component=createSkeletonNarrativeDiscoveryReview({definition,catalog,policy,healthPolicy,encounterDefinition},digest,mapping,{practiceBlockReview:true}),flow=component.setup;
 const answers={name:'Rowan',upbringing:'unstable',familyNow:'unsettled',siblings:'none',familyFinance:'tight',personalFinance:'scarce',obligations:'none',housing:'rent',background:'machinery',mastery:'confirm',occupation:'personal',aliasMode:'none',alignment:'Undefined',abilityIntent:'AB-00001',discovery:'reports',discoveryScenario:definition.sceneId,begin:'begin'};
 let d=flow.start();while(flow.current(d)){const step=flow.current(d);if(step.kind==='allocation')for(let i=0;i<step.budget;i++)d=flow.adjustMastery(d,'0:0',1);d=flow.choose(d,answers[step.id]);}
 const prepared=component.prepareDiscovery(d),finance=flow.prepareOpeningFinance(d),profile=prepared.profile;
 assert.equal(prepared.genesisIntent.occupationIntent,'personal');assert.equal(finance.amount_minor,0);assert.equal(prepared.readyForWorld,false);
 const ids=["strength","agility","endurance","movement_speed","durability","dexterity","flexibility","coordination","balance","recovery","intelligence","perception","willpower","awareness","composure","memory","concentration","reasoning","creativity","adaptability","charisma","persuasion","empathy","leadership","deception","intimidation","negotiation","social_awareness"];
 const initial_values=Object.fromEntries(ids.map(id=>[id,7]));initial_values.movement_speed=8;initial_values.recovery=8;
 const balancePolicy={version:8,policy_id:'NATURAL-STRENGTH-PRACTICE-REVIEW',initial_value:7,sessions_per_point:2,initial_values,walking_rates_mm_per_s:Array.from({length:21},(_,i)=>i===0?0:600+i*50),controlled_strike_min:{quick_agility:8,heavy_balance:8},hp_recovery_periods_ms:Array.from({length:21},(_,i)=>i===0?0:Math.max(15000,120000-i*7500)),endurance_conditioning_ms_per_point:120000,strength_sessions_per_point:2};
 const baseline=createSkeletonFeatureReview({definition,catalog,policy,healthPolicy,encounterDefinition},digest);
 const review=normalizeClockFeatureReview({...prepared.featureReview,openingFinanceReview:finance,naturalBalanceReview:balancePolicy,maintenanceQualificationReview:{version:1,policy_id:'MAINTENANCE-QUALIFICATION-REVIEW',minimum_strength:8,minimum_endurance:8}});
 let platform=f.platform(null,false,review),ref={current:null};
 await assert.rejects(()=>openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll,genesisIntent:prepared.genesisIntent,readyForWorld:prepared.readyForWorld}),/unsupported fresh genesis request/);assert.equal(f.creates(),0);
 let opened=await openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll});assert.equal(opened.status,'open');
 let state=opened.model,game=ref.current.session;
 const root=()=>JSON.parse(f.record().bytes),epoch=root().world.epoch_id,initialEconomy=root().world.economy;
 const actor=()=>root().world.awakening.acquisition.actors['FIX-P'],fragment=()=>root().world.awakening.acquisition.fragments[definition.initialAllocation.fragmentId],progress=()=>root().world.awakening.progression;
 const available=row=>state.view.choices.some(c=>c.id===row+'-'+state.view.revision);
 const sheet=()=>projectApprovedStatus(state.view,profile,{busy:state.busy,pending:state.pending||state.recoveryRequired});
 const registry=()=>{const db=new DatabaseSync(f.lockPath,{readOnly:true});try{return db.prepare('SELECT epoch FROM clock_epoch_reservation WHERE singleton=1').get().epoch;}finally{db.close();}};
 const check=()=>{assert.equal(sheet().occupation,'Not employed');assert.deepEqual(root().world.economy,initialEconomy);assert.equal(root().world.economy.worker.accounts.worker.lots.length,0);assert.equal(registry(),epoch);};
 check();assert.equal(root().world.awakening.practiceBlockReview,true);assert.equal(actor().core,null);assert.ok(!available('TRAIN_GRIP_BIAS_BLOCK'));assert.ok(!available('TRAIN_CONTACT_BIAS'));assert.ok(!available('TRAIN_RELEASE_BIAS'));
 const act=async(row,fault=false)=>{
  const rev=state.view.revision,c=state.view.choices.find(x=>x.id===row+'-'+rev);assert.ok(c,'missing '+row+' at '+rev);
  const before=f.record();game.select(c.id);assert.deepEqual(f.record(),before);
  if(fault){const db=new DatabaseSync(f.worldPath);try{db.exec("CREATE TRIGGER rpg_fail BEFORE UPDATE ON preview_record BEGIN SELECT RAISE(ABORT,'injected rollback'); END");}finally{db.close();}}
  state=await game.continue();
  if(fault){assert.equal(state.pending,true);assert.deepEqual(f.record(),before);const db=new DatabaseSync(f.worldPath);try{db.exec('DROP TRIGGER rpg_fail');}finally{db.close();}state=await game.refresh();}
  assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,rev+1);check();
  const r=root().receipts.at(-1).receipt;assert.equal(r.source_row_id,row);assert.equal(r.end_ms-r.start_ms,c.expected_duration_ms);return r;
 };
 const reopen=async()=>{const before=f.record(),passages=state.passages;platform.close();const bytes=readFileSync(f.worldPath);const wrong=f.platform(null,false,normalizeClockFeatureReview({...review,awakeningReview:baseline.awakeningReview}));assert.equal(wrong.inspectAll().clock.state,'unavailable');assert.deepEqual(readFileSync(f.worldPath),bytes);/* unavailable inspection already retired the host */platform=f.platform(null,false,review);ref={current:null};opened=await openExistingMigratedPreview({platform,activeRef:ref,targetMode:'clock',inspectAll:platform.inspectAll});assert.equal(opened.status,'open');state=opened.model;game=ref.current.session;assert.deepEqual(f.record(),before);assert.deepEqual(state.passages,passages);check();};
 await act('TRAVEL');await act('RESUME');await act('M2_INSPECT');await act('M2_CLAIM');assert.equal(actor().core,null);
 await act('M2_ACTIVATE');assert.equal(actor().core,'AB-00001');assert.equal(fragment().inert,true);
 await act('RETURN');await act('RESUME');assert.ok(available('TRAIN_CONTACT_BIAS'));assert.ok(available('TRAIN_GRIP_BIAS_BLOCK'));assert.ok(!available('TRAIN_RELEASE_BIAS'));
 await act('WAIT');assert.equal(progress().core,0);await reopen();
 let unlock=null,drills=0,elapsed=0;
 for(let i=0;i<4&&!available('TRAIN_RELEASE_BIAS');i++){
  const before=progress().core;const r=await act('TRAIN_GRIP_BIAS_BLOCK',i===0);assert.equal(r.content_version,'m2-grip-block-review-v1');assert.equal(r.own_effects[0].qualifying_ms,150000);assert.equal(r.own_effects[0].mastery_delta,600000);assert.equal(r.end_ms-r.start_ms,300000);
  assert.ok(progress().core>before);assert.equal(r.own_effects[0].mastery_delta,progress().core-before);
  drills++;elapsed+=r.end_ms-r.start_ms;if(r.own_effects[0].unlocked.includes('AB-00001-N02'))unlock=r;
 }
 assert.equal(drills,4);assert.equal(elapsed,1200000);assert.equal(progress().core,2400000);assert.equal(root().world.awakening.masteryHistory.length,120);assert.match(state.passages.at(-1).text,/You practise Grip Bias for five minutes/);assert.equal(state.view.dailyActivity.total.ability_practice_ms,1200000);assert.ok(unlock,'real mastery unlock missing');assert.ok(available('TRAIN_RELEASE_BIAS'));assert.equal(progress().available.includes('AB-00001-N02'),true);
 const beforeRelease=progress().core,r=await act('TRAIN_RELEASE_BIAS');assert.equal(r.own_effects[0].technique_id,'AB-00001-N02');assert.ok(progress().core>beforeRelease);assert.match(state.passages.at(-1).text,/Release Bias/);
 const final=root(),saved=f.record();assert.equal(final.receipts.filter(x=>x.receipt.source_row_id==='M2_ACTIVATE').length,1);assert.equal(final.receipts.filter(x=>/^(APPLY_JOB|ACCEPT_JOB|WORK_SHIFT|BUY_SUPPLY)$/.test(x.receipt.source_row_id)).length,0);assert.equal(new Set(final.receipts.map(x=>x.command_id)).size,final.revision);
 await reopen();assert.deepEqual(f.record(),saved);assert.ok(available('TRAIN_RELEASE_BIAS'));assert.equal(fragment().inert,true);
 platform.close();assert.equal(f.creates(),1);
 console.log('RPG_BOUNDED_PRACTICE_APP_RESULT '+JSON.stringify({actions:final.revision,drills,practiceMs:elapsed,coreMastery:final.world.awakening.progression.core,unlocked:'AB-00001-N02',actualTechniqueUse:true,openingCredits:0,employmentActions:0,coldReopens:2,rollbackRecovered:true,oneCore:true,completeGenesis:false}));
});



for(const incidentRow of ['INCIDENT_GRIP_CLEAR','INCIDENT_WEDGE'])test('RPG-first handcart native SQLite '+incidentRow,async t=>{
 const f=setup(t,false),mapping={version:1,policy_id:'A02-TEST',personal_minor:{scarce:0,savings:50,stable:90}};
 const component=createSkeletonNarrativeDiscoveryReview({definition,catalog,policy,healthPolicy,encounterDefinition},digest,mapping),flow=component.setup;
 const answers={name:'Rowan',upbringing:'unstable',familyNow:'unsettled',siblings:'none',familyFinance:'tight',personalFinance:'scarce',obligations:'none',housing:'rent',background:'machinery',mastery:'confirm',occupation:'personal',aliasMode:'none',alignment:'Undefined',abilityIntent:'AB-00001',discovery:'reports',discoveryScenario:definition.sceneId,begin:'begin'};
 let d=flow.start();while(flow.current(d)){const step=flow.current(d);if(step.kind==='allocation')for(let i=0;i<step.budget;i++)d=flow.adjustMastery(d,'0:0',1);d=flow.choose(d,answers[step.id]);}
 const prepared=component.prepareDiscovery(d),finance=flow.prepareOpeningFinance(d),profile=prepared.profile;
 assert.equal(prepared.genesisIntent.occupationIntent,'personal');assert.equal(finance.amount_minor,0);assert.equal(prepared.readyForWorld,false);
 const ids=["strength","agility","endurance","movement_speed","durability","dexterity","flexibility","coordination","balance","recovery","intelligence","perception","willpower","awareness","composure","memory","concentration","reasoning","creativity","adaptability","charisma","persuasion","empathy","leadership","deception","intimidation","negotiation","social_awareness"];
 const initial_values=Object.fromEntries(ids.map(id=>[id,8]));
 const balancePolicy={version:8,policy_id:'NATURAL-STRENGTH-PRACTICE-REVIEW',initial_value:8,sessions_per_point:2,initial_values,walking_rates_mm_per_s:Array.from({length:21},(_,i)=>i===0?0:600+i*50),controlled_strike_min:{quick_agility:8,heavy_balance:8},hp_recovery_periods_ms:Array.from({length:21},(_,i)=>i===0?0:Math.max(15000,120000-i*7500)),endurance_conditioning_ms_per_point:120000,strength_sessions_per_point:2};
 const options={...prepared.featureReview,openingFinanceReview:finance,naturalBalanceReview:balancePolicy,clinicApproachReview:true,clinicBatchedWalkingReview:true,handcartReview:true};
 assert.throws(()=>normalizeClockFeatureReview({...options,handcartReview:false}));assert.throws(()=>normalizeClockFeatureReview({...options,clinicApproachReview:false}));
 const review=normalizeClockFeatureReview(options);assert.equal(review.handcartReview,true);assert.equal(typeof review.awakeningReview.createHandcart,'function');assert.equal(normalizeClockFeatureReview(review).handcartReview,true);
 let platform=f.platform(null,false,review),ref={current:null};
 await assert.rejects(()=>openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll,genesisIntent:prepared.genesisIntent,readyForWorld:prepared.readyForWorld}),/unsupported fresh genesis request/);assert.equal(f.creates(),0);
 let opened=await openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll});assert.equal(opened.status,'open');
 let state=opened.model,game=ref.current.session;
 const root=()=>JSON.parse(f.record().bytes),epoch=root().world.epoch_id,economy=root().world.economy;
 const registry=()=>{const db=new DatabaseSync(f.lockPath,{readOnly:true});try{return db.prepare('SELECT epoch FROM clock_epoch_reservation WHERE singleton=1').get().epoch;}finally{db.close();}};
 const check=()=>{assert.equal(registry(),epoch);assert.deepEqual(root().world.economy,economy);assert.equal(projectApprovedStatus(state.view,profile,{busy:state.busy,pending:state.pending||state.recoveryRequired}).occupation,'Not employed');};
 const available=row=>state.view.choices.some(c=>c.id===row+'-'+state.view.revision);
 const act=async(row,fault=false)=>{const rev=state.view.revision,c=state.view.choices.find(x=>x.id===row+'-'+rev);assert.ok(c,row);const before=f.record();game.select(c.id);assert.deepEqual(f.record(),before);
  if(fault){const db=new DatabaseSync(f.worldPath);try{db.exec("CREATE TRIGGER incident_fail BEFORE UPDATE ON preview_record BEGIN SELECT RAISE(ABORT,'injected incident rollback'); END");}finally{db.close();}}
  state=await game.continue();if(fault){assert.equal(state.pending,true);assert.deepEqual(f.record(),before);const db=new DatabaseSync(f.worldPath);try{db.exec('DROP TRIGGER incident_fail');}finally{db.close();}state=await game.refresh();}
  assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,rev+1);check();const r=root().receipts.at(-1).receipt;assert.equal(r.source_row_id,row);assert.equal(r.end_ms-r.start_ms,c.expected_duration_ms);return r;};
 const go=async(target,row)=>{for(let i=0;i<40&&root().world.player.location_id!==target;i++)await act(root().world.player.transit?'RESUME':row);assert.equal(root().world.player.location_id,target);};
 const reopen=async()=>{const before=f.record(),passages=state.passages,map=state.map,journal=state.journal;platform.close();const bytes=readFileSync(f.worldPath),{handcartReview:omitted,...without}=review;
  const wrong=f.platform(null,false,normalizeClockFeatureReview(without));assert.equal(wrong.inspectAll().clock.state,'unavailable');assert.deepEqual(readFileSync(f.worldPath),bytes);
  platform=f.platform(null,false,review);ref={current:null};opened=await openExistingMigratedPreview({platform,activeRef:ref,targetMode:'clock',inspectAll:platform.inspectAll});assert.equal(opened.status,'open');state=opened.model;game=ref.current.session;assert.deepEqual(f.record(),before);assert.deepEqual(state.passages,passages);assert.deepEqual(state.map,map);assert.deepEqual(state.journal,journal);check();};
 assert.equal(root().world.handcart,null);assert.ok(!available(incidentRow));check();
 const start=root().world.now_ms;
 await go('LOC-0002','TRAVEL');if(incidentRow==='INCIDENT_GRIP_CLEAR')for(const row of ['M2_INSPECT','M2_CLAIM','M2_ACTIVATE'])await act(row);
 for(const target of ['LOC-0003','LOC-0004','LOC-0005','LOC-0006'])await go(target,'TRAVEL');
 assert.equal(root().world.now_ms-start,323000+(incidentRow==='INCIDENT_GRIP_CLEAR'?15000:0));assert.equal(root().world.handcart.passage,'partly_obstructed');assert.ok(available(incidentRow));assert.equal(available('INCIDENT_GRIP_CLEAR'),incidentRow==='INCIDENT_GRIP_CLEAR');
 await reopen();
 const receipt=await act(incidentRow,true),effect=receipt.own_effects[0],clear=incidentRow==='INCIDENT_GRIP_CLEAR';
 assert.equal(effect.kind,'handcart_incident');assert.equal(effect.passage,clear?'clear':'fully_obstructed');assert.equal(effect.mastery_delta,clear?20000:0);assert.equal(receipt.content_version,'rpg-handcart-receipt-v1');assert.match(state.passages.at(-1).text,clear?/You move the handcart aside/:/The way to the clinic is blocked/);
 assert.equal(available('TRAVEL'),clear);assert.ok(available('RETURN'));assert.ok(!available(incidentRow));
 assert.equal(state.view.dailyActivity.total.encounter_ms,5000);assert.equal(state.map.locations.length,6);
 if(clear){assert.equal(root().world.awakening.progression.core,20000);assert.equal(root().world.awakening.acquisition.actors['FIX-P'].core,'AB-00001');await go('LOC-0009','TRAVEL');await go('LOC-0006','RETURN');}else assert.equal(root().world.awakening.acquisition.actors['FIX-P'].core,null);
 await go('LOC-0005','RETURN');await reopen();assert.equal(root().world.handcart.passage,effect.passage);assert.ok(!available(incidentRow));
 const final=root();assert.equal(final.receipts.filter(x=>x.receipt.own_effects.some(e=>e.kind==='handcart_incident')).length,1);assert.equal(final.receipts.filter(x=>/^(APPLY_JOB|ACCEPT_JOB|WORK_SHIFT|BUY_SUPPLY)$/.test(x.receipt.source_row_id)).length,0);assert.equal(new Set(final.receipts.map(x=>x.command_id)).size,final.revision);platform.close();assert.equal(f.creates(),1);
 console.log('HANDCART_SQLITE_RESULT '+JSON.stringify({row:incidentRow,actions:final.revision,passage:effect.passage,mastery:effect.mastery_delta,employmentActions:0,coldReopens:2,rollbackRecovered:true,completeGenesis:false}));
});

test('RPG-first contextual pacing convergence: training and actual world consequence',async t=>{
 const incidentRow='INCIDENT_GRIP_CLEAR';
 const f=setup(t,false),mapping={version:1,policy_id:'A02-TEST',personal_minor:{scarce:0,savings:50,stable:90}};
 const component=createSkeletonNarrativeDiscoveryReview({definition,catalog,policy,healthPolicy,encounterDefinition},digest,mapping,{practiceBlockReview:true}),flow=component.setup;
 const answers={name:'Rowan',upbringing:'unstable',familyNow:'unsettled',siblings:'none',familyFinance:'tight',personalFinance:'scarce',obligations:'none',housing:'rent',background:'machinery',mastery:'confirm',occupation:'personal',aliasMode:'none',alignment:'Undefined',abilityIntent:'AB-00001',discovery:'reports',discoveryScenario:definition.sceneId,begin:'begin'};
 let d=flow.start();while(flow.current(d)){const step=flow.current(d);if(step.kind==='allocation')for(let i=0;i<step.budget;i++)d=flow.adjustMastery(d,'0:0',1);d=flow.choose(d,answers[step.id]);}
 const prepared=component.prepareDiscovery(d),finance=flow.prepareOpeningFinance(d),profile=prepared.profile;
 assert.equal(prepared.genesisIntent.occupationIntent,'personal');assert.equal(finance.amount_minor,0);assert.equal(prepared.readyForWorld,false);
 const ids=["strength","agility","endurance","movement_speed","durability","dexterity","flexibility","coordination","balance","recovery","intelligence","perception","willpower","awareness","composure","memory","concentration","reasoning","creativity","adaptability","charisma","persuasion","empathy","leadership","deception","intimidation","negotiation","social_awareness"];
 const initial_values=Object.fromEntries(ids.map(id=>[id,8]));
 const balancePolicy={version:8,policy_id:'NATURAL-STRENGTH-PRACTICE-REVIEW',initial_value:8,sessions_per_point:2,initial_values,walking_rates_mm_per_s:Array.from({length:21},(_,i)=>i===0?0:600+i*50),controlled_strike_min:{quick_agility:8,heavy_balance:8},hp_recovery_periods_ms:Array.from({length:21},(_,i)=>i===0?0:Math.max(15000,120000-i*7500)),endurance_conditioning_ms_per_point:120000,strength_sessions_per_point:2};
 const options={...prepared.featureReview,openingFinanceReview:finance,naturalBalanceReview:balancePolicy,clinicApproachReview:true,clinicBatchedWalkingReview:true,handcartReview:true};
 assert.throws(()=>normalizeClockFeatureReview({...options,handcartReview:false}));assert.throws(()=>normalizeClockFeatureReview({...options,clinicApproachReview:false}));
 const review=normalizeClockFeatureReview(options);assert.equal(review.handcartReview,true);assert.equal(typeof review.awakeningReview.createHandcart,'function');assert.equal(normalizeClockFeatureReview(review).handcartReview,true);
 let platform=f.platform(null,false,review),ref={current:null};
 await assert.rejects(()=>openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll,genesisIntent:prepared.genesisIntent,readyForWorld:prepared.readyForWorld}),/unsupported fresh genesis request/);assert.equal(f.creates(),0);
 let opened=await openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll});assert.equal(opened.status,'open');
 let state=opened.model,game=ref.current.session;
 const root=()=>JSON.parse(f.record().bytes),epoch=root().world.epoch_id,economy=root().world.economy;
 const registry=()=>{const db=new DatabaseSync(f.lockPath,{readOnly:true});try{return db.prepare('SELECT epoch FROM clock_epoch_reservation WHERE singleton=1').get().epoch;}finally{db.close();}};
 const check=()=>{assert.equal(registry(),epoch);assert.deepEqual(root().world.economy,economy);assert.equal(projectApprovedStatus(state.view,profile,{busy:state.busy,pending:state.pending||state.recoveryRequired}).occupation,'Not employed');};
 const available=row=>state.view.choices.some(c=>c.id===row+'-'+state.view.revision);
 const act=async(row,fault=false)=>{const rev=state.view.revision,c=state.view.choices.find(x=>x.id===row+'-'+rev);assert.ok(c,row);const before=f.record();game.select(c.id);assert.deepEqual(f.record(),before);
  if(fault){const db=new DatabaseSync(f.worldPath);try{db.exec("CREATE TRIGGER incident_fail BEFORE UPDATE ON preview_record BEGIN SELECT RAISE(ABORT,'injected incident rollback'); END");}finally{db.close();}}
  state=await game.continue();if(fault){assert.equal(state.pending,true);assert.deepEqual(f.record(),before);const db=new DatabaseSync(f.worldPath);try{db.exec('DROP TRIGGER incident_fail');}finally{db.close();}state=await game.refresh();}
  assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,rev+1);check();const r=root().receipts.at(-1).receipt;assert.equal(r.source_row_id,row);assert.equal(r.end_ms-r.start_ms,c.expected_duration_ms);return r;};
 const go=async(target,row)=>{for(let i=0;i<40&&root().world.player.location_id!==target;i++)await act(root().world.player.transit?'RESUME':row);assert.equal(root().world.player.location_id,target);};
 const reopen=async()=>{const before=f.record(),passages=state.passages,map=state.map,journal=state.journal;platform.close();const bytes=readFileSync(f.worldPath),{handcartReview:omitted,...without}=review;
  const wrong=f.platform(null,false,normalizeClockFeatureReview(without));assert.equal(wrong.inspectAll().clock.state,'unavailable');assert.deepEqual(readFileSync(f.worldPath),bytes);
  platform=f.platform(null,false,review);ref={current:null};opened=await openExistingMigratedPreview({platform,activeRef:ref,targetMode:'clock',inspectAll:platform.inspectAll});assert.equal(opened.status,'open');state=opened.model;game=ref.current.session;assert.deepEqual(f.record(),before);assert.deepEqual(state.passages,passages);assert.deepEqual(state.map,map);assert.deepEqual(state.journal,journal);check();};
 assert.equal(root().world.handcart,null);assert.ok(!available(incidentRow));check();
 const start=root().world.now_ms;
 await go('LOC-0002','TRAVEL');if(incidentRow==='INCIDENT_GRIP_CLEAR')for(const row of ['M2_INSPECT','M2_CLAIM','M2_ACTIVATE'])await act(row);
 await go('LOC-0001','RETURN');assert.ok(available('TRAIN_GRIP_BIAS_BLOCK'));
 for(let i=0;i<4;i++)await act('TRAIN_GRIP_BIAS_BLOCK',i===0);
 assert.equal(root().world.awakening.progression.core,2400000);assert.equal(root().world.awakening.masteryHistory.length,120);assert.ok(available('TRAIN_RELEASE_BIAS'));
 await go('LOC-0002','TRAVEL');
 for(const target of ['LOC-0003','LOC-0004','LOC-0005','LOC-0006'])await go(target,'TRAVEL');
 assert.equal(root().world.now_ms-start,323000+15000+12000+1200000);assert.equal(root().world.handcart.passage,'partly_obstructed');assert.ok(available(incidentRow));assert.equal(available('INCIDENT_GRIP_CLEAR'),incidentRow==='INCIDENT_GRIP_CLEAR');
 await reopen();
 const receipt=await act(incidentRow,true),effect=receipt.own_effects[0],clear=incidentRow==='INCIDENT_GRIP_CLEAR';
 assert.equal(effect.kind,'handcart_incident');assert.equal(effect.passage,clear?'clear':'fully_obstructed');assert.equal(effect.mastery_delta,clear?20000:0);assert.equal(receipt.content_version,'rpg-handcart-receipt-v1');assert.match(state.passages.at(-1).text,clear?/You move the handcart aside/:/The way to the clinic is blocked/);
 assert.equal(available('TRAVEL'),clear);assert.ok(available('RETURN'));assert.ok(!available(incidentRow));
 assert.equal(state.view.dailyActivity.total.encounter_ms,5000);assert.equal(state.view.dailyActivity.total.ability_practice_ms,1200000);assert.equal(state.map.locations.length,6);
 if(clear){assert.equal(root().world.awakening.progression.core,2420000);assert.equal(root().world.awakening.masteryHistory.length,121);assert.equal(root().world.awakening.acquisition.actors['FIX-P'].core,'AB-00001');await go('LOC-0009','TRAVEL');await go('LOC-0006','RETURN');}else assert.equal(root().world.awakening.acquisition.actors['FIX-P'].core,null);
 await go('LOC-0005','RETURN');await reopen();assert.equal(root().world.handcart.passage,effect.passage);assert.ok(!available(incidentRow));
 const final=root();assert.equal(final.receipts.filter(x=>x.receipt.own_effects.some(e=>e.kind==='handcart_incident')).length,1);assert.equal(final.receipts.filter(x=>/^(APPLY_JOB|ACCEPT_JOB|WORK_SHIFT|BUY_SUPPLY)$/.test(x.receipt.source_row_id)).length,0);assert.equal(new Set(final.receipts.map(x=>x.command_id)).size,final.revision);platform.close();assert.equal(f.creates(),1);
 console.log('CONTEXTUAL_PACING_RESULT '+JSON.stringify({row:incidentRow,actions:final.revision,passage:effect.passage,mastery:effect.mastery_delta,totalMastery:final.world.awakening.progression.core,practiceBlocks:4,employmentActions:0,coldReopens:2,rollbackRecovered:true,completeGenesis:false}));
});


test('RPG-first contextual combat ability: actual Grip Bias and shared mastery',async t=>{
 const f=setup(t,false),mapping={version:1,policy_id:'A02-TEST',personal_minor:{scarce:0,savings:50,stable:90}};
 const component=createSkeletonNarrativeDiscoveryReview({definition,catalog,policy,healthPolicy,encounterDefinition},digest,mapping),flow=component.setup;
 const answers={name:'Rowan',upbringing:'unstable',familyNow:'unsettled',siblings:'none',familyFinance:'tight',personalFinance:'scarce',obligations:'none',housing:'rent',background:'machinery',mastery:'confirm',occupation:'personal',aliasMode:'none',alignment:'Undefined',abilityIntent:'AB-00001',discovery:'reports',discoveryScenario:definition.sceneId,begin:'begin'};
 let d=flow.start();while(flow.current(d)){const step=flow.current(d);if(step.kind==='allocation')for(let i=0;i<step.budget;i++)d=flow.adjustMastery(d,'0:0',1);d=flow.choose(d,answers[step.id]);}
 const prepared=component.prepareDiscovery(d),finance=flow.prepareOpeningFinance(d),profile=prepared.profile;
 assert.equal(prepared.genesisIntent.occupationIntent,'personal');assert.equal(finance.amount_minor,0);assert.equal(prepared.readyForWorld,false);
 const ids=["strength","agility","endurance","movement_speed","durability","dexterity","flexibility","coordination","balance","recovery","intelligence","perception","willpower","awareness","composure","memory","concentration","reasoning","creativity","adaptability","charisma","persuasion","empathy","leadership","deception","intimidation","negotiation","social_awareness"];
 const initial_values=Object.fromEntries(ids.map(id=>[id,7]));initial_values.movement_speed=8;initial_values.recovery=8;initial_values.agility=12;initial_values.balance=8;
 const balancePolicy={version:8,policy_id:'NATURAL-STRENGTH-PRACTICE-REVIEW',initial_value:8,sessions_per_point:2,initial_values,walking_rates_mm_per_s:Array.from({length:21},(_,i)=>i===0?0:600+i*50),controlled_strike_min:{quick_agility:8,heavy_balance:8},hp_recovery_periods_ms:Array.from({length:21},(_,i)=>i===0?0:Math.max(15000,120000-i*7500)),endurance_conditioning_ms_per_point:120000,strength_sessions_per_point:2};
 const tactical=load('../data/combat/m3_tactical_grip_brace_native_fixture.review.json');
 const review=normalizeClockFeatureReview({...prepared.featureReview,encounterReview:tactical,openingFinanceReview:finance,naturalBalanceReview:balancePolicy,maintenanceQualificationReview:{version:1,policy_id:'MAINTENANCE-QUALIFICATION-REVIEW',minimum_strength:8,minimum_endurance:8}});
 let platform=f.platform(null,false,review),ref={current:null};
 await assert.rejects(()=>openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll,genesisIntent:prepared.genesisIntent,readyForWorld:prepared.readyForWorld}),/unsupported fresh genesis request/);assert.equal(f.creates(),0);
 let opened=await openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll});assert.equal(opened.status,'open');
 let state=opened.model,game=ref.current.session;
 const root=()=>JSON.parse(f.record().bytes),epoch=root().world.epoch_id,initialEconomy=root().world.economy;
 const actor=()=>root().world.awakening.acquisition.actors['FIX-P'],fragment=()=>root().world.awakening.acquisition.fragments[definition.initialAllocation.fragmentId],progress=()=>root().world.awakening.progression;
 const available=row=>state.view.choices.some(c=>c.id===row+'-'+state.view.revision);
 const sheet=()=>projectApprovedStatus(state.view,profile,{busy:state.busy,pending:state.pending||state.recoveryRequired});
 const registry=()=>{const db=new DatabaseSync(f.lockPath,{readOnly:true});try{return db.prepare('SELECT epoch FROM clock_epoch_reservation WHERE singleton=1').get().epoch;}finally{db.close();}};
 const check=()=>{assert.equal(sheet().occupation,'Not employed');assert.deepEqual(root().world.economy,initialEconomy);assert.equal(root().world.economy.worker.accounts.worker.lots.length,0);assert.equal(registry(),epoch);};
 check();assert.equal(actor().core,null);assert.ok(!available('M3_TACTICAL_GRIP_BRACE'));assert.ok(!available('TRAIN_CONTACT_BIAS'));assert.ok(!available('TRAIN_RELEASE_BIAS'));
 const act=async(row,fault=false)=>{
  const rev=state.view.revision,c=state.view.choices.find(x=>x.id===row+'-'+rev);assert.ok(c,'missing '+row+' at '+rev);
  const before=f.record();game.select(c.id);assert.deepEqual(f.record(),before);
  if(fault){const db=new DatabaseSync(f.worldPath);try{db.exec("CREATE TRIGGER rpg_fail BEFORE UPDATE ON preview_record BEGIN SELECT RAISE(ABORT,'injected rollback'); END");}finally{db.close();}}
  state=await game.continue();
  if(fault){assert.equal(state.pending,true);assert.deepEqual(f.record(),before);const db=new DatabaseSync(f.worldPath);try{db.exec('DROP TRIGGER rpg_fail');}finally{db.close();}state=await game.refresh();}
  assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,rev+1);check();
  const r=root().receipts.at(-1).receipt;assert.equal(r.source_row_id,row);assert.equal(r.end_ms-r.start_ms,c.expected_duration_ms);return r;
 };
 const reopen=async()=>{const before=f.record(),passages=state.passages,journal=state.journal;platform.close();const bytes=readFileSync(f.worldPath);const wrong=f.platform(null,false,normalizeClockFeatureReview({...review,encounterReview:load('../data/combat/m3_tactical_native_fixture.review.json')}));assert.equal(wrong.inspectAll().clock.state,'unavailable');assert.deepEqual(readFileSync(f.worldPath),bytes);platform=f.platform(null,false,review);ref={current:null};opened=await openExistingMigratedPreview({platform,activeRef:ref,targetMode:'clock',inspectAll:platform.inspectAll});assert.equal(opened.status,'open');state=opened.model;game=ref.current.session;assert.deepEqual(f.record(),before);assert.deepEqual(state.passages,passages);assert.deepEqual(state.journal,journal);check();};
 const {stageChronicleAction}=await import('./chronicle_actions.mjs'),{tacticalOpportunityAction}=await import('./journal_record_actions.mjs');
 for(let i=0;i<6;i++)await act('REST_HOME');
 await act('TRAVEL');await act('RESUME');await act('M2_INSPECT');await act('M2_CLAIM');assert.equal(actor().core,null);
 await act('M2_ACTIVATE');assert.equal(actor().core,'AB-00001');assert.equal(fragment().inert,true);
 for(const row of ['TRAVEL','RESUME','RESUME'])await act(row);
 for(let i=0;i<24&&!available('M3_TACTICAL_ENTER');i++)await act('WAIT');
 assert.ok(available('M3_TACTICAL_ENTER'));assert.equal(state.journal.tacticalOpportunity.status,'available');
 const before=f.record(),a=tacticalOpportunityAction(state);assert.ok(a);assert.equal(stageChronicleAction(game,'tactical',a.id).selected,a.id);assert.deepEqual(f.record(),before);
 state=await game.continue();check();assert.equal(state.journal.tacticalOpportunity.status,'active');assert.ok(available('M3_TACTICAL_COUNTER'));assert.ok(!available('M3_TACTICAL_GRIP_BRACE'));
 const counter=await act('M3_TACTICAL_COUNTER');assert.equal(counter.content_version,'m3-tactical-counter-review-v1');assert.equal(counter.own_effects[0].landed_strike,true);assert.equal(counter.own_effects[0].own_hp_lost,0);assert.match(state.passages.at(-1).text,/land a controlled counter/);
 assert.ok(available('M3_TACTICAL_GRIP_BRACE'));assert.ok(available('M3_TACTICAL_STRIKE'));assert.equal(progress().core,0);
 const {combatContext}=await import('./combat_context.mjs');assert.ok(combatContext(state.view));
 const brace=await act('M3_TACTICAL_GRIP_BRACE',true);const effect=brace.own_effects[0];
 assert.equal(brace.content_version,'m3-tactical-grip-brace-review-v1');assert.equal(effect.landed_strike,true);assert.equal(effect.own_hp_lost,1);assert.equal(effect.own_injury_added,false);assert.equal(effect.mastery_delta,20000);
 assert.equal(progress().core,20000);assert.equal(root().world.awakening.masteryHistory.length,1);assert.match(state.passages.at(-1).text,/You plant a hand on the floor and use Grip Bias/);
 await reopen();assert.equal(state.journal.tacticalOpportunity.landed_strikes,2);assert.ok(!available('M3_TACTICAL_GRIP_BRACE'));assert.equal(progress().core,20000);
 await act('M3_TACTICAL_STRIKE');assert.equal(state.journal.tacticalOpportunity.status,'completed');assert.equal(state.journal.tacticalOpportunity.landed_strikes,3);assert.equal(state.journal.tacticalOpportunity.hp_lost,1);
 assert.equal(root().world.health.actors.find(a=>a.actor_id==='FIX-P').current_hp,9);
 for(const row of ['RETURN','RESUME','RESUME','RETURN','RESUME'])await act(row);
 assert.ok(available('TRAIN_CONTACT_BIAS'));const drill=await act('TRAIN_CONTACT_BIAS');assert.equal(drill.own_effects[0].mastery_delta,120000);assert.equal(progress().core,140000);
 const final=root(),saved=f.record();assert.equal(final.receipts.filter(x=>x.receipt.source_row_id==='M2_ACTIVATE').length,1);assert.equal(final.receipts.filter(x=>/^(APPLY_JOB|ACCEPT_JOB|WORK_SHIFT|BUY_SUPPLY)$/.test(x.receipt.source_row_id)).length,0);assert.equal(new Set(final.receipts.map(x=>x.command_id)).size,final.revision);
 await reopen();assert.deepEqual(f.record(),saved);assert.equal(state.journal.tacticalOpportunity.status,'completed');assert.equal(actor().core,'AB-00001');assert.equal(fragment().inert,true);assert.ok(progress().core>0);
 platform.close();assert.equal(f.creates(),1);
 console.log('RPG_GRIP_COMBAT_APP_RESULT '+JSON.stringify({actions:final.revision,credits:0,employmentActions:0,counter:true,gripBrace:true,landed:3,hpLost:1,combatMastery:20000,mastery:final.world.awakening.progression.core,oneCore:true,coldReopens:2,rollbackRecovered:true,registryMatched:true,completeGenesis:false}));
});


test('RPG-first reversible passage SQLite: retain original choice and no reward',async t=>{
 const incidentRow='INCIDENT_WEDGE';
 const f=setup(t,false),mapping={version:1,policy_id:'A02-TEST',personal_minor:{scarce:0,savings:50,stable:90}};
 const component=createSkeletonNarrativeDiscoveryReview({definition,catalog,policy,healthPolicy,encounterDefinition},digest,mapping),flow=component.setup;
 const answers={name:'Rowan',upbringing:'unstable',familyNow:'unsettled',siblings:'none',familyFinance:'tight',personalFinance:'scarce',obligations:'none',housing:'rent',background:'machinery',mastery:'confirm',occupation:'personal',aliasMode:'none',alignment:'Undefined',abilityIntent:'AB-00001',discovery:'reports',discoveryScenario:definition.sceneId,begin:'begin'};
 let d=flow.start();while(flow.current(d)){const step=flow.current(d);if(step.kind==='allocation')for(let i=0;i<step.budget;i++)d=flow.adjustMastery(d,'0:0',1);d=flow.choose(d,answers[step.id]);}
 const prepared=component.prepareDiscovery(d),finance=flow.prepareOpeningFinance(d),profile=prepared.profile;
 assert.equal(prepared.genesisIntent.occupationIntent,'personal');assert.equal(finance.amount_minor,0);assert.equal(prepared.readyForWorld,false);
 const ids=["strength","agility","endurance","movement_speed","durability","dexterity","flexibility","coordination","balance","recovery","intelligence","perception","willpower","awareness","composure","memory","concentration","reasoning","creativity","adaptability","charisma","persuasion","empathy","leadership","deception","intimidation","negotiation","social_awareness"];
 const initial_values=Object.fromEntries(ids.map(id=>[id,8]));
 const balancePolicy={version:8,policy_id:'NATURAL-STRENGTH-PRACTICE-REVIEW',initial_value:8,sessions_per_point:2,initial_values,walking_rates_mm_per_s:Array.from({length:21},(_,i)=>i===0?0:600+i*50),controlled_strike_min:{quick_agility:8,heavy_balance:8},hp_recovery_periods_ms:Array.from({length:21},(_,i)=>i===0?0:Math.max(15000,120000-i*7500)),endurance_conditioning_ms_per_point:120000,strength_sessions_per_point:2};
 const options={...prepared.featureReview,openingFinanceReview:finance,naturalBalanceReview:balancePolicy,clinicApproachReview:true,clinicBatchedWalkingReview:true,handcartReview:true};
 assert.throws(()=>normalizeClockFeatureReview({...options,handcartReview:false}));assert.throws(()=>normalizeClockFeatureReview({...options,clinicApproachReview:false}));
 const review=normalizeClockFeatureReview(options);assert.equal(review.handcartReview,true);assert.equal(typeof review.awakeningReview.createHandcart,'function');assert.equal(normalizeClockFeatureReview(review).handcartReview,true);
 let platform=f.platform(null,false,review),ref={current:null};
 await assert.rejects(()=>openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll,genesisIntent:prepared.genesisIntent,readyForWorld:prepared.readyForWorld}),/unsupported fresh genesis request/);assert.equal(f.creates(),0);
 let opened=await openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll});assert.equal(opened.status,'open');
 let state=opened.model,game=ref.current.session;
 const root=()=>JSON.parse(f.record().bytes),epoch=root().world.epoch_id,economy=root().world.economy;
 const registry=()=>{const db=new DatabaseSync(f.lockPath,{readOnly:true});try{return db.prepare('SELECT epoch FROM clock_epoch_reservation WHERE singleton=1').get().epoch;}finally{db.close();}};
 const check=()=>{assert.equal(registry(),epoch);assert.deepEqual(root().world.economy,economy);assert.equal(projectApprovedStatus(state.view,profile,{busy:state.busy,pending:state.pending||state.recoveryRequired}).occupation,'Not employed');};
 const available=row=>state.view.choices.some(c=>c.id===row+'-'+state.view.revision);
 const act=async(row,fault=false)=>{const rev=state.view.revision,c=state.view.choices.find(x=>x.id===row+'-'+rev);assert.ok(c,row);const before=f.record();game.select(c.id);assert.deepEqual(f.record(),before);
  if(fault){const db=new DatabaseSync(f.worldPath);try{db.exec("CREATE TRIGGER incident_fail BEFORE UPDATE ON preview_record BEGIN SELECT RAISE(ABORT,'injected incident rollback'); END");}finally{db.close();}}
  state=await game.continue();if(fault){assert.equal(state.pending,true);assert.deepEqual(f.record(),before);const db=new DatabaseSync(f.worldPath);try{db.exec('DROP TRIGGER incident_fail');}finally{db.close();}state=await game.refresh();}
  assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,rev+1);check();const r=root().receipts.at(-1).receipt;assert.equal(r.source_row_id,row);assert.equal(r.end_ms-r.start_ms,c.expected_duration_ms);return r;};
 const go=async(target,row)=>{for(let i=0;i<40&&root().world.player.location_id!==target;i++)await act(root().world.player.transit?'RESUME':row);assert.equal(root().world.player.location_id,target);};
 const reopen=async()=>{const before=f.record(),passages=state.passages,map=state.map,journal=state.journal;platform.close();const bytes=readFileSync(f.worldPath),{handcartReview:omitted,...without}=review;
  const wrong=f.platform(null,false,normalizeClockFeatureReview(without));assert.equal(wrong.inspectAll().clock.state,'unavailable');assert.deepEqual(readFileSync(f.worldPath),bytes);
  platform=f.platform(null,false,review);ref={current:null};opened=await openExistingMigratedPreview({platform,activeRef:ref,targetMode:'clock',inspectAll:platform.inspectAll});assert.equal(opened.status,'open');state=opened.model;game=ref.current.session;assert.deepEqual(f.record(),before);assert.deepEqual(state.passages,passages);assert.deepEqual(state.map,map);assert.deepEqual(state.journal,journal);check();};
 assert.equal(root().world.handcart,null);assert.ok(!available(incidentRow));check();
 const start=root().world.now_ms;
 await go('LOC-0002','TRAVEL');if(incidentRow==='INCIDENT_GRIP_CLEAR')for(const row of ['M2_INSPECT','M2_CLAIM','M2_ACTIVATE'])await act(row);
 for(const target of ['LOC-0003','LOC-0004','LOC-0005','LOC-0006'])await go(target,'TRAVEL');
 assert.equal(root().world.now_ms-start,323000+(incidentRow==='INCIDENT_GRIP_CLEAR'?15000:0));assert.equal(root().world.handcart.passage,'partly_obstructed');assert.ok(available(incidentRow));assert.equal(available('INCIDENT_GRIP_CLEAR'),incidentRow==='INCIDENT_GRIP_CLEAR');
 await reopen();
 const receipt=await act(incidentRow,true),effect=receipt.own_effects[0],clear=incidentRow==='INCIDENT_GRIP_CLEAR';
 assert.equal(effect.kind,'handcart_incident');assert.equal(effect.passage,clear?'clear':'fully_obstructed');assert.equal(effect.mastery_delta,clear?20000:0);assert.equal(receipt.content_version,'rpg-handcart-receipt-v1');assert.match(state.passages.at(-1).text,clear?/You move the handcart aside/:/The way to the clinic is blocked/);
 assert.equal(available('TRAVEL'),clear);assert.ok(available('RETURN'));assert.ok(!available(incidentRow));
 assert.equal(state.view.dailyActivity.total.encounter_ms,5000);assert.equal(state.map.locations.length,6);
 if(clear){assert.equal(root().world.awakening.progression.core,20000);assert.equal(root().world.awakening.acquisition.actors['FIX-P'].core,'AB-00001');await go('LOC-0009','TRAVEL');await go('LOC-0006','RETURN');}else assert.equal(root().world.awakening.acquisition.actors['FIX-P'].core,null);
 const original=JSON.parse(JSON.stringify(root().world.handcart)),beforeMastery=JSON.stringify(root().world.awakening.progression);
 assert.ok(available('CART_RELEASE_WEDGE'));await go('LOC-0005','RETURN');assert.ok(!available('CART_RELEASE_WEDGE'));await reopen();
 await go('LOC-0006','TRAVEL');assert.ok(available('CART_RELEASE_WEDGE'));assert.ok(!available('TRAVEL'));
 const restore=await act('CART_RELEASE_WEDGE',true);assert.equal(restore.content_version,'rpg-handcart-restoration-v1');assert.deepEqual(restore.own_effects,[{kind:'handcart_incident',action:'CART_RELEASE_WEDGE',result:'restored',passage:'partly_obstructed',mastery_delta:0,unlocked:[]}]);
 assert.deepEqual(root().world.handcart.result,original.result);assert.deepEqual(root().world.handcart.facts,original.facts);assert.equal(JSON.stringify(root().world.awakening.progression),beforeMastery);assert.equal(root().world.handcart.restoration.evidence_id,'HANDCART-RESTORE-'+root().revision);
 assert.match(state.passages.at(-1).text,/you can reach the clinic again/);assert.equal(state.view.dailyActivity.total.encounter_ms,10000);assert.ok(available('TRAVEL'));assert.ok(!available('CART_RELEASE_WEDGE'));assert.ok(!available(incidentRow));
 await reopen();await go('LOC-0009','TRAVEL');await go('LOC-0006','RETURN');assert.ok(!available('CART_RELEASE_WEDGE'));assert.ok(!available(incidentRow));await go('LOC-0005','RETURN');await reopen();assert.equal(root().world.handcart.passage,'partly_obstructed');
 const final=root();assert.equal(final.receipts.filter(x=>x.receipt.own_effects.some(e=>e.kind==='handcart_incident')).length,2);assert.equal(final.receipts.filter(x=>x.receipt.source_row_id==='CART_RELEASE_WEDGE').length,1);assert.equal(final.receipts.filter(x=>/^(APPLY_JOB|ACCEPT_JOB|WORK_SHIFT|BUY_SUPPLY)$/.test(x.receipt.source_row_id)).length,0);assert.equal(new Set(final.receipts.map(x=>x.command_id)).size,final.revision);platform.close();assert.equal(f.creates(),1);
 console.log('PASSAGE_RESTORATION_RESULT '+JSON.stringify({actions:final.revision,original:effect.passage,current:final.world.handcart.passage,mastery:0,employmentActions:0,coldReopens:4,rollbackRecovered:true,clinicReached:true,completeGenesis:false}));
});


test('RPG-first combined combat and restoration SQLite: preserve both histories',async t=>{
 const incidentRow='INCIDENT_WEDGE';
 const f=setup(t,false),mapping={version:1,policy_id:'A02-TEST',personal_minor:{scarce:0,savings:50,stable:90}};
 const component=createSkeletonNarrativeDiscoveryReview({definition,catalog,policy,healthPolicy,encounterDefinition},digest,mapping),flow=component.setup;
 const answers={name:'Rowan',upbringing:'unstable',familyNow:'unsettled',siblings:'none',familyFinance:'tight',personalFinance:'scarce',obligations:'none',housing:'rent',background:'machinery',mastery:'confirm',occupation:'personal',aliasMode:'none',alignment:'Undefined',abilityIntent:'AB-00001',discovery:'reports',discoveryScenario:definition.sceneId,begin:'begin'};
 let d=flow.start();while(flow.current(d)){const step=flow.current(d);if(step.kind==='allocation')for(let i=0;i<step.budget;i++)d=flow.adjustMastery(d,'0:0',1);d=flow.choose(d,answers[step.id]);}
 const prepared=component.prepareDiscovery(d),finance=flow.prepareOpeningFinance(d),profile=prepared.profile;
 assert.equal(prepared.genesisIntent.occupationIntent,'personal');assert.equal(finance.amount_minor,0);assert.equal(prepared.readyForWorld,false);
 const ids=["strength","agility","endurance","movement_speed","durability","dexterity","flexibility","coordination","balance","recovery","intelligence","perception","willpower","awareness","composure","memory","concentration","reasoning","creativity","adaptability","charisma","persuasion","empathy","leadership","deception","intimidation","negotiation","social_awareness"];
 const initial_values=Object.fromEntries(ids.map(id=>[id,8]));
 const balancePolicy={version:8,policy_id:'NATURAL-STRENGTH-PRACTICE-REVIEW',initial_value:8,sessions_per_point:2,initial_values,walking_rates_mm_per_s:Array.from({length:21},(_,i)=>i===0?0:600+i*50),controlled_strike_min:{quick_agility:8,heavy_balance:8},hp_recovery_periods_ms:Array.from({length:21},(_,i)=>i===0?0:Math.max(15000,120000-i*7500)),endurance_conditioning_ms_per_point:120000,strength_sessions_per_point:2};
 const options={...prepared.featureReview,encounterReview:load('../data/combat/m3_tactical_grip_brace_native_fixture.review.json'),openingFinanceReview:finance,naturalBalanceReview:balancePolicy,clinicApproachReview:true,clinicBatchedWalkingReview:true,handcartReview:true};
 assert.throws(()=>normalizeClockFeatureReview({...options,handcartReview:false}));assert.throws(()=>normalizeClockFeatureReview({...options,clinicApproachReview:false}));
 const review=normalizeClockFeatureReview(options);assert.equal(review.handcartReview,true);assert.equal(typeof review.awakeningReview.createHandcart,'function');assert.equal(normalizeClockFeatureReview(review).handcartReview,true);
 let platform=f.platform(null,false,review),ref={current:null};
 await assert.rejects(()=>openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll,genesisIntent:prepared.genesisIntent,readyForWorld:prepared.readyForWorld}),/unsupported fresh genesis request/);assert.equal(f.creates(),0);
 let opened=await openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll});assert.equal(opened.status,'open');
 let state=opened.model,game=ref.current.session;
 const root=()=>JSON.parse(f.record().bytes),epoch=root().world.epoch_id,economy=root().world.economy;
 const registry=()=>{const db=new DatabaseSync(f.lockPath,{readOnly:true});try{return db.prepare('SELECT epoch FROM clock_epoch_reservation WHERE singleton=1').get().epoch;}finally{db.close();}};
 const check=()=>{assert.equal(registry(),epoch);assert.deepEqual(root().world.economy,economy);assert.equal(projectApprovedStatus(state.view,profile,{busy:state.busy,pending:state.pending||state.recoveryRequired}).occupation,'Not employed');};
 const available=row=>state.view.choices.some(c=>c.id===row+'-'+state.view.revision);
 const act=async(row,fault=false)=>{const rev=state.view.revision,c=state.view.choices.find(x=>x.id===row+'-'+rev);assert.ok(c,row);const before=f.record();game.select(c.id);assert.deepEqual(f.record(),before);
  if(fault){const db=new DatabaseSync(f.worldPath);try{db.exec("CREATE TRIGGER incident_fail BEFORE UPDATE ON preview_record BEGIN SELECT RAISE(ABORT,'injected incident rollback'); END");}finally{db.close();}}
  state=await game.continue();if(fault){assert.equal(state.pending,true);assert.deepEqual(f.record(),before);const db=new DatabaseSync(f.worldPath);try{db.exec('DROP TRIGGER incident_fail');}finally{db.close();}state=await game.refresh();}
  assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,rev+1);check();const r=root().receipts.at(-1).receipt;assert.equal(r.source_row_id,row);assert.equal(r.end_ms-r.start_ms,c.expected_duration_ms);return r;};
 const go=async(target,row)=>{for(let i=0;i<40&&root().world.player.location_id!==target;i++)await act(root().world.player.transit?'RESUME':row);assert.equal(root().world.player.location_id,target);};
 const reopen=async()=>{const before=f.record(),passages=state.passages,map=state.map,journal=state.journal;platform.close();const bytes=readFileSync(f.worldPath),{handcartReview:omitted,...without}=review;
  const wrong=f.platform(null,false,normalizeClockFeatureReview(without));assert.equal(wrong.inspectAll().clock.state,'unavailable');assert.deepEqual(readFileSync(f.worldPath),bytes);
  platform=f.platform(null,false,review);ref={current:null};opened=await openExistingMigratedPreview({platform,activeRef:ref,targetMode:'clock',inspectAll:platform.inspectAll});assert.equal(opened.status,'open');state=opened.model;game=ref.current.session;assert.deepEqual(f.record(),before);assert.deepEqual(state.passages,passages);assert.deepEqual(state.map,map);assert.deepEqual(state.journal,journal);check();};
 assert.equal(root().world.handcart,null);assert.ok(!available(incidentRow));check();
 for(let i=0;i<6;i++)await act('REST_HOME');
 await go('LOC-0002','TRAVEL');for(const row of ['M2_INSPECT','M2_CLAIM','M2_ACTIVATE'])await act(row);
 await go('LOC-0003','TRAVEL');for(let i=0;i<24&&!available('M3_TACTICAL_ENTER');i++)await act('WAIT');
 await act('M3_TACTICAL_ENTER');await act('M3_TACTICAL_GUARD');assert.ok(available('M3_TACTICAL_GRIP_BRACE'));
 const brace=await act('M3_TACTICAL_GRIP_BRACE',true);assert.equal(brace.own_effects[0].mastery_delta,20000);assert.equal(brace.own_effects[0].own_hp_lost,1);
 await act('M3_TACTICAL_STRIKE');assert.equal(state.journal.tacticalOpportunity.status,'completed');
 for(const target of ['LOC-0004','LOC-0005','LOC-0006'])await go(target,'TRAVEL');
 assert.equal(state.journal.handcartOpportunity.status,'available');assert.equal(root().world.handcart.passage,'partly_obstructed');assert.ok(available(incidentRow));assert.equal(available('INCIDENT_GRIP_CLEAR'),true);
 await reopen();
 const receipt=await act(incidentRow,true),effect=receipt.own_effects[0],clear=incidentRow==='INCIDENT_GRIP_CLEAR';
 assert.equal(effect.kind,'handcart_incident');assert.equal(effect.passage,clear?'clear':'fully_obstructed');assert.equal(effect.mastery_delta,clear?20000:0);assert.equal(receipt.content_version,'rpg-handcart-receipt-v1');assert.match(state.passages.at(-1).text,clear?/You move the handcart aside/:/The way to the clinic is blocked/);
 assert.equal(available('TRAVEL'),clear);assert.ok(available('RETURN'));assert.ok(!available(incidentRow));
 assert.equal(state.view.dailyActivity.total.encounter_ms,25000);assert.equal(state.map.locations.length,6);
 if(clear){assert.equal(root().world.awakening.progression.core,20000);assert.equal(root().world.awakening.acquisition.actors['FIX-P'].core,'AB-00001');await go('LOC-0009','TRAVEL');await go('LOC-0006','RETURN');}else assert.equal(root().world.awakening.acquisition.actors['FIX-P'].core,'AB-00001');
 const original=JSON.parse(JSON.stringify(root().world.handcart)),beforeMastery=JSON.stringify(root().world.awakening.progression);
 assert.ok(available('CART_RELEASE_WEDGE'));const originalJournal=state.journal.handcartOpportunity;assert.match(originalJournal.description,/blocked the passage completely/);const {catalogRows,shortcutRows}=await import('./scoped_action_catalog.mjs');assert.ok(shortcutRows(catalogRows(state.view)).some(c=>c.id.startsWith('CART_RELEASE_WEDGE-')));await go('LOC-0005','RETURN');assert.ok(!available('CART_RELEASE_WEDGE'));await reopen();
 await go('LOC-0006','TRAVEL');assert.ok(available('CART_RELEASE_WEDGE'));assert.ok(!available('TRAVEL'));
 const restore=await act('CART_RELEASE_WEDGE',true);assert.equal(restore.content_version,'rpg-handcart-restoration-v1');assert.deepEqual(restore.own_effects,[{kind:'handcart_incident',action:'CART_RELEASE_WEDGE',result:'restored',passage:'partly_obstructed',mastery_delta:0,unlocked:[]}]);
 assert.deepEqual(root().world.handcart.result,original.result);assert.deepEqual(root().world.handcart.facts,original.facts);assert.equal(JSON.stringify(root().world.awakening.progression),beforeMastery);assert.equal(root().world.handcart.restoration.evidence_id,'HANDCART-RESTORE-'+root().revision);
 assert.match(state.passages.at(-1).text,/you can reach the clinic again/);assert.equal(state.view.dailyActivity.total.encounter_ms,30000);assert.deepEqual(state.journal.handcartOpportunity,originalJournal);assert.match(state.journal.handcartRestoration.description,/reopening the way/);assert.equal(root().world.awakening.progression.core,20000);assert.ok(available('TRAVEL'));assert.ok(!available('CART_RELEASE_WEDGE'));assert.ok(!available(incidentRow));
 await reopen();await go('LOC-0009','TRAVEL');await go('LOC-0006','RETURN');assert.ok(!available('CART_RELEASE_WEDGE'));assert.ok(!available(incidentRow));await go('LOC-0005','RETURN');await reopen();assert.equal(root().world.handcart.passage,'partly_obstructed');
 const final=root();assert.equal(final.receipts.filter(x=>x.receipt.own_effects.some(e=>e.kind==='handcart_incident')).length,2);assert.equal(final.receipts.filter(x=>x.receipt.source_row_id==='CART_RELEASE_WEDGE').length,1);assert.equal(final.receipts.filter(x=>/^(APPLY_JOB|ACCEPT_JOB|WORK_SHIFT|BUY_SUPPLY)$/.test(x.receipt.source_row_id)).length,0);assert.equal(new Set(final.receipts.map(x=>x.command_id)).size,final.revision);platform.close();assert.equal(f.creates(),1);
 console.log('COMBAT_RESTORATION_RESULT '+JSON.stringify({actions:final.revision,original:effect.passage,current:final.world.handcart.passage,mastery:final.world.awakening.progression.core,employmentActions:0,coldReopens:4,rollbackRecovered:true,clinicReached:true,completeGenesis:false}));
});


// Independent A08 disposable full app gate; no production policy or Android claim.
test('A08 paid clinic file SQLite: consent rollback and cold reopen',async t=>{
 const f=setup(t,false),baseReview=createSkeletonFeatureReview({definition,catalog,policy,healthPolicy,encounterDefinition},digest);
 const rule={service_id:'FIX-HP-SERVICE',provider_id:'FIX-CLINICIAN',location_id:'LOC-0009',duration_ms:30000,fee_minor:25,hp_restore:3};
 const config={version:'B2-clinic-paid-review-v1',organization_id:'ECO-CLINIC',account_id:'ECO-CLINIC-ACCOUNT',rule};
 const roster={version:'B2-clinic-authored-staff-review-v1',provider_id:rule.provider_id,organization_id:config.organization_id,location_id:rule.location_id,service_id:rule.service_id,life_status:'living',windows:[{from_offset_ms:0,until_offset_ms:3600000}]};
 const healthReview={...baseReview.healthReview,policy:{...healthPolicy,version:'H1-synthetic-treatment-policy-v1',hp_treatment_rule:rule,hp_period_ms:3600000},subjects:baseReview.healthReview.subjects.map(s=>s.actor_id==='FIX-P'?{...s,current_hp:5}:s)};
 const review=normalizeClockFeatureReview({...baseReview,healthReview,openingFinanceReview:{version:1,policy_id:'CLINIC-CLOCK',amount_minor:90},clinicApproachReview:true,clinicTreatmentReview:{config,roster}});
 let platform=f.platform(null,false,review),ref={current:null};
 const opened=await openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll});
 assert.equal(opened.status,'open');
 let state=opened.model,game=ref.current.session;
 const root=()=>JSON.parse(f.record().bytes),epoch=root().world.epoch_id,opening=root().world.now_ms;
 assert.equal(state.view.ownStatus.health.current,5);
 assert.equal(state.view.ownStatus.credits.clean_minor,90);
 assert.equal(root().world.economy.clinic.settlements.length,0);
 for(let i=0;i<200&&root().world.player.location_id!=='LOC-0009';i++){
  const row=root().world.player.transit?'RESUME':'TRAVEL',rev=state.view.revision;
  const choice=state.view.choices.find(c=>c.id===row+'-'+rev);assert.ok(choice,row);
  const before=f.record();game.select(choice.id);assert.deepEqual(f.record(),before);
  state=await game.continue();assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,rev+1);
 }
 assert.equal(root().world.player.location_id,'LOC-0009');assert.equal(root().world.now_ms-opening,403000);
 const pre=f.record(),beforeRoot=root(),rev=state.view.revision,choice=state.view.choices.find(c=>c.id==='CLINIC_TREAT_HP-'+rev);
 assert.ok(choice,'funded injured player must have authorized clinic offer');assert.equal(choice.expected_duration_ms,30000);assert.match(choice.label,/0\.25/);
 assert.equal(state.view.ownStatus.health.current,5);assert.equal(state.view.ownStatus.credits.clean_minor,90);
 assert.equal(game.select(choice.id).selected,choice.id);assert.deepEqual(f.record(),pre);
 const db=new DatabaseSync(f.worldPath);try{db.exec("CREATE TRIGGER clinic_fail BEFORE UPDATE ON preview_record BEGIN SELECT RAISE(ABORT,'injected clinic rollback'); END");}finally{db.close();}
 state=await game.continue();assert.equal(state.pending,true);assert.deepEqual(f.record(),pre);
 const db2=new DatabaseSync(f.worldPath);try{db2.exec('DROP TRIGGER clinic_fail');}finally{db2.close();}
 state=await game.refresh();assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,rev+1);
 const final=root(),receipt=final.receipts.at(-1).receipt;
 assert.equal(final.receipts.length,beforeRoot.receipts.length+1);assert.equal(receipt.source_row_id,'CLINIC_TREAT_HP');assert.equal(receipt.epoch_id,epoch);assert.equal(receipt.end_ms-receipt.start_ms,30000);
 assert.deepEqual(receipt.own_effects,[{kind:'clinic_treatment',paid_minor:25,clean_spent_minor:25,dirty_spent_minor:0,hp_restored:3}]);
 assert.equal(state.view.ownStatus.health.current,8);assert.equal(state.view.ownStatus.credits.clean_minor,65);assert.equal(final.world.economy.clinic.settlements.length,1);
 assert.equal(final.world.economy.clinic.account.lots.reduce((n,l)=>n+l.amount_minor,0),25);
 assert.equal(state.view.financeHistory.medical_spent_minor,25);assert.equal(state.view.dailyActivity.total.medical_ms,30000);
 assert.equal(final.receipts.some(x=>['APPLY_JOB','ACCEPT_JOB','WORK_SHIFT'].includes(x.receipt.source_row_id)),false);
 assert.ok(state.passages.at(-1).text.startsWith('You receive treatment'));
 const committed=f.record(),passages=state.passages;
 platform.close();platform=f.platform(null,false,review);ref={current:null};
 const cold=await openExistingMigratedPreview({platform,activeRef:ref,targetMode:'clock',inspectAll:platform.inspectAll});
 assert.equal(cold.status,'open');assert.deepEqual(f.record(),committed);assert.deepEqual(cold.model.passages,passages);
 assert.equal(cold.model.view.ownStatus.health.current,8);assert.equal(cold.model.view.ownStatus.credits.clean_minor,65);
 assert.equal(root().world.economy.clinic.settlements.length,1);
 const lock=new DatabaseSync(f.lockPath,{readOnly:true});try{assert.equal(lock.prepare('SELECT epoch FROM clock_epoch_reservation WHERE singleton=1').get().epoch,epoch);}finally{lock.close();}
 platform.close();assert.equal(f.creates(),1);
 console.log('A08_CLINIC_FILE_RESULT '+JSON.stringify({actions:final.revision,hpBefore:5,hpAfter:8,feeMinor:25,creditsAfter:65,settlements:1,rollbackRecovered:true,coldReopens:1,employmentActions:0,completeGenesis:false}));
});



for(const background of ['machinery','moving'])test('A02 background natural SQLite '+background,async t=>{
 const {backgroundReviewFixture}=await import('./background_natural_review_fixture.mjs');
 const f=setup(t,false),mapping={version:1,policy_id:'A02-TEST',personal_minor:{scarce:0,savings:50,stable:90}},backgroundNaturalReview=backgroundReviewFixture();
 const component=createSkeletonNarrativeDiscoveryReview({definition,catalog,policy,healthPolicy,encounterDefinition},digest,mapping,{backgroundNaturalReview}),flow=component.setup;
 const answers={name:'Rowan',upbringing:'unstable',familyNow:'unsettled',siblings:'none',familyFinance:'tight',personalFinance:'scarce',obligations:'none',housing:'rent',background,mastery:'confirm',occupation:'personal',aliasMode:'none',alignment:'Undefined',abilityIntent:'AB-00001',discovery:'reports',discoveryScenario:definition.sceneId,begin:'begin'};
 const complete=(component,override={})=>{const flow=component.setup;let d=flow.start();while(flow.current(d)){const step=flow.current(d);if(step.kind==='allocation')for(let i=0;i<step.budget;i++)d=flow.adjustMastery(d,'0:0',1);d=flow.choose(d,({...answers,...override})[step.id]);}return d;};
 const d=complete(component),prepared=component.prepareDiscovery(d),profile=prepared.profile,finance=flow.prepareOpeningFinance(d),natural=prepared.featureReview.naturalBalanceReview;
 const agile=background==='moving';
 assert.equal(prepared.readyForWorld,false);assert.equal(finance.amount_minor,0);assert.equal(profile.background,background);
 assert.equal(natural.initial_values.agility,agile?9:7);assert.equal(natural.initial_values.strength,agile?7:9);assert.equal(Object.values(natural.initial_values).reduce((a,b)=>a+b,0),224);
 const other=component.prepareDiscovery(complete(component,{background:agile?'machinery':'moving'}));
 const baseline=createSkeletonNarrativeDiscoveryReview({definition,catalog,policy,healthPolicy,encounterDefinition},digest,mapping);
 assert.equal(Object.hasOwn(baseline.prepareDiscovery(complete(baseline)).featureReview,'naturalBalanceReview'),false);
 const tactical=load('../data/combat/m3_tactical_counter_native_fixture.review.json');
 const review=normalizeClockFeatureReview({...prepared.featureReview,encounterReview:tactical,openingFinanceReview:finance});
 let platform=f.platform(null,false,review),ref={current:null};
 await assert.rejects(()=>openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll,genesisIntent:prepared.genesisIntent,readyForWorld:prepared.readyForWorld}),/unsupported fresh genesis request/);assert.equal(f.creates(),0);
 let opened=await openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll});assert.equal(opened.status,'open');
 let state=opened.model,game=ref.current.session;
 const root=()=>JSON.parse(f.record().bytes),epoch=root().world.epoch_id,economy=root().world.economy;
 const check=()=>{const w=root().world;assert.deepEqual(w.natural_balance.policy,natural);assert.equal(w.natural_balance.policy.initial_values.agility,agile?9:7);assert.deepEqual(w.economy,economy);assert.equal(w.awakening.acquisition.actors['FIX-P'].core,null);const db=new DatabaseSync(f.lockPath,{readOnly:true});try{assert.equal(db.prepare('SELECT epoch FROM clock_epoch_reservation WHERE singleton=1').get().epoch,epoch);}finally{db.close();}};
 const available=row=>state.view.choices.some(c=>c.id===row+'-'+state.view.revision);
 const act=async(row,fault=false)=>{const rev=state.view.revision,c=state.view.choices.find(x=>x.id===row+'-'+rev);assert.ok(c,row);const before=f.record();game.select(c.id);assert.deepEqual(f.record(),before);
 if(fault){const db=new DatabaseSync(f.worldPath);try{db.exec("CREATE TRIGGER bg_fail BEFORE UPDATE ON preview_record BEGIN SELECT RAISE(ABORT,'injected rollback'); END");}finally{db.close();}}
 state=await game.continue();if(fault){assert.equal(state.pending,true);assert.deepEqual(f.record(),before);const db=new DatabaseSync(f.worldPath);try{db.exec('DROP TRIGGER bg_fail');}finally{db.close();}state=await game.refresh();}
 assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,rev+1);check();return root().receipts.at(-1).receipt;};
 check();for(let i=0;i<6;i++)await act('REST_HOME');
 for(const target of ['LOC-0002','LOC-0003']){for(let i=0;i<20&&root().world.player.location_id!==target;i++)await act(root().world.player.transit?'RESUME':'TRAVEL');assert.equal(root().world.player.location_id,target);}
 for(let i=0;i<24&&!available('M3_TACTICAL_ENTER');i++)await act('WAIT');
 await act('M3_TACTICAL_ENTER');assert.equal(available('M3_TACTICAL_STRIKE'),agile);assert.ok(available('M3_TACTICAL_GUARD'));assert.ok(!available('M3_TACTICAL_COUNTER'));
 const receipt=await act(agile?'M3_TACTICAL_STRIKE':'M3_TACTICAL_GUARD',true);assert.equal(receipt.own_effects[0].landed_strike,agile);assert.equal(receipt.own_effects[0].own_hp_lost,agile?1:0);
 await act('M3_TACTICAL_WITHDRAW');assert.equal(state.journal.tacticalOpportunity.status,'withdrawn');
 const saved=f.record(),passages=state.passages;platform.close();const bytes=readFileSync(f.worldPath);
 const wrong=f.platform(null,false,normalizeClockFeatureReview({...review,naturalBalanceReview:other.featureReview.naturalBalanceReview}));assert.equal(wrong.inspectAll().clock.state,'unavailable');assert.deepEqual(readFileSync(f.worldPath),bytes);
 platform=f.platform(null,false,review);ref={current:null};opened=await openExistingMigratedPreview({platform,activeRef:ref,targetMode:'clock',inspectAll:platform.inspectAll});assert.equal(opened.status,'open');state=opened.model;game=ref.current.session;assert.deepEqual(f.record(),saved);assert.deepEqual(state.passages,passages);check();
 const final=root();assert.equal(final.receipts.filter(x=>/^(APPLY_JOB|ACCEPT_JOB|WORK_SHIFT|BUY_SUPPLY)$/.test(x.receipt.source_row_id)).length,0);platform.close();assert.equal(f.creates(),1);
 console.log('BACKGROUND_NATURAL_RESULT '+JSON.stringify({background,actions:final.revision,agility:natural.initial_values.agility,strength:natural.initial_values.strength,total:224,landed:agile,hpLost:agile?1:0,employmentActions:0,openingCredits:0,coldReopens:1,rollbackRecovered:true,completeGenesis:false}));
});


test('RPG-first background combat event clinic: one persistent world',async t=>{
 const {backgroundReviewFixture}=await import('./background_natural_review_fixture.mjs');
 const f=setup(t,false),mapping={version:1,policy_id:'A02-TEST',personal_minor:{scarce:0,savings:50,stable:90}},backgroundNaturalReview=backgroundReviewFixture();
 // Review-only extended recovery interval isolates treatment from natural recovery.
 backgroundNaturalReview.base_policy.hp_recovery_periods_ms=Array.from({length:21},(_,i)=>i===0?0:3600000);
 const component=createSkeletonNarrativeDiscoveryReview({definition,catalog,policy,healthPolicy,encounterDefinition},digest,mapping,{backgroundNaturalReview}),flow=component.setup;
 const answers={name:'Rowan',upbringing:'unstable',familyNow:'unsettled',siblings:'none',familyFinance:'tight',personalFinance:'stable',obligations:'none',housing:'rent',background:'moving',mastery:'confirm',occupation:'personal',aliasMode:'none',alignment:'Undefined',abilityIntent:'AB-00001',discovery:'reports',discoveryScenario:definition.sceneId,begin:'begin'};
 let d=flow.start();while(flow.current(d)){const step=flow.current(d);if(step.kind==='allocation')for(let i=0;i<step.budget;i++)d=flow.adjustMastery(d,'0:0',1);d=flow.choose(d,answers[step.id]);}
 const prepared=component.prepareDiscovery(d),finance=flow.prepareOpeningFinance(d),profile=prepared.profile,natural=prepared.featureReview.naturalBalanceReview;
 assert.equal(prepared.readyForWorld,false);assert.equal(finance.amount_minor,90);assert.equal(natural.initial_values.agility,9);assert.equal(natural.initial_values.strength,7);
 const rule={service_id:'FIX-HP-SERVICE',provider_id:'FIX-CLINICIAN',location_id:'LOC-0009',duration_ms:30000,fee_minor:25,hp_restore:3};
 const config={version:'B2-clinic-paid-review-v1',organization_id:'ECO-CLINIC',account_id:'ECO-CLINIC-ACCOUNT',rule};
 const roster={version:'B2-clinic-authored-staff-review-v1',provider_id:rule.provider_id,organization_id:config.organization_id,location_id:rule.location_id,service_id:rule.service_id,life_status:'living',windows:[{from_offset_ms:0,until_offset_ms:3600000}]};
 const healthReview={...prepared.featureReview.healthReview,policy:{...healthPolicy,version:'H1-synthetic-treatment-policy-v1',hp_treatment_rule:rule,hp_period_ms:3600000},subjects:prepared.featureReview.healthReview.subjects.map(s=>s.actor_id==='FIX-P'?{...s,current_hp:9}:s)};
 const review=normalizeClockFeatureReview({...prepared.featureReview,healthReview,openingFinanceReview:finance,encounterReview:load('../data/combat/m3_tactical_grip_brace_native_fixture.review.json'),clinicApproachReview:true,clinicBatchedWalkingReview:true,handcartReview:true,clinicTreatmentReview:{config,roster}});
 let platform=f.platform(null,false,review),ref={current:null};
 await assert.rejects(()=>openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll,genesisIntent:prepared.genesisIntent,readyForWorld:prepared.readyForWorld}),/unsupported fresh genesis request/);assert.equal(f.creates(),0);
 let opened=await openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll});assert.equal(opened.status,'open');
 let state=opened.model,game=ref.current.session;
 const root=()=>JSON.parse(f.record().bytes),epoch=root().world.epoch_id;
 const available=row=>state.view.choices.some(c=>c.id===row+'-'+state.view.revision);
 const act=async(row,fault=false)=>{const rev=state.view.revision,c=state.view.choices.find(x=>x.id===row+'-'+rev);assert.ok(c,row+' at '+rev);const before=f.record();game.select(c.id);assert.deepEqual(f.record(),before);
 if(fault){const db=new DatabaseSync(f.worldPath);try{db.exec("CREATE TRIGGER combined_fail BEFORE UPDATE ON preview_record BEGIN SELECT RAISE(ABORT,'injected rollback'); END");}finally{db.close();}}
 state=await game.continue();if(fault){assert.equal(state.pending,true);assert.deepEqual(f.record(),before);const db=new DatabaseSync(f.worldPath);try{db.exec('DROP TRIGGER combined_fail');}finally{db.close();}state=await game.refresh();}
 assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,rev+1);return root().receipts.at(-1).receipt;};
 const go=async target=>{for(let i=0;i<50&&root().world.player.location_id!==target;i++)await act(root().world.player.transit?'RESUME':'TRAVEL');assert.equal(root().world.player.location_id,target);};
 assert.equal(state.view.ownStatus.health.current,9);assert.equal(state.view.ownStatus.credits.clean_minor,90);assert.deepEqual(root().world.natural_balance.policy,natural);
 for(let i=0;i<6;i++)await act('REST_HOME');
 await go('LOC-0002');for(const row of ['M2_INSPECT','M2_CLAIM','M2_ACTIVATE'])await act(row);
 await go('LOC-0003');for(let i=0;i<24&&!available('M3_TACTICAL_ENTER');i++)await act('WAIT');
 await act('M3_TACTICAL_ENTER');assert.ok(available('M3_TACTICAL_STRIKE'));assert.ok(!available('M3_TACTICAL_COUNTER'));
 const light=await act('M3_TACTICAL_STRIKE');assert.equal(light.own_effects[0].own_hp_lost,1);
 const brace=await act('M3_TACTICAL_GRIP_BRACE');assert.equal(brace.own_effects[0].own_hp_lost,1);assert.equal(brace.own_effects[0].mastery_delta,20000);
 await act('M3_TACTICAL_STRIKE');assert.equal(state.journal.tacticalOpportunity.status,'completed');assert.equal(state.journal.tacticalOpportunity.landed_strikes,3);assert.equal(state.journal.tacticalOpportunity.hp_lost,2);
 for(const target of ['LOC-0004','LOC-0005','LOC-0006'])await go(target);
 // Moving background trades Strength for Agility: Grip helps, but 7 * 700 < 5000.
 assert.equal(state.journal.handcartOpportunity.status,'available');const attempt=await act('INCIDENT_GRIP_CLEAR');assert.equal(attempt.own_effects[0].result,'failed_actual');assert.equal(attempt.own_effects[0].passage,'partly_obstructed');assert.equal(attempt.own_effects[0].mastery_delta,20000);assert.equal(state.journal.handcartOpportunity.status,'failed_actual');assert.ok(available('TRAVEL'));
 assert.equal(root().world.awakening.progression.core,40000);await go('LOC-0009');assert.equal(state.view.ownStatus.health.current,7);assert.equal(state.view.ownStatus.credits.clean_minor,90);
 const receipt=await act('CLINIC_TREAT_HP',true);assert.deepEqual(receipt.own_effects,[{kind:'clinic_treatment',paid_minor:25,clean_spent_minor:25,dirty_spent_minor:0,hp_restored:3}]);
 assert.equal(state.view.ownStatus.health.current,10);assert.equal(state.view.ownStatus.credits.clean_minor,65);assert.equal(state.view.financeHistory.medical_spent_minor,25);assert.equal(state.view.dailyActivity.total.medical_ms,30000);assert.equal(root().world.economy.clinic.settlements.length,1);
 const final=root(),saved=f.record(),passages=state.passages,journal=state.journal;assert.equal(final.world.awakening.progression.core,40000);assert.equal(final.receipts.filter(x=>/^(APPLY_JOB|ACCEPT_JOB|WORK_SHIFT)$/.test(x.receipt.source_row_id)).length,0);
 platform.close();platform=f.platform(null,false,review);ref={current:null};opened=await openExistingMigratedPreview({platform,activeRef:ref,targetMode:'clock',inspectAll:platform.inspectAll});assert.equal(opened.status,'open');assert.deepEqual(f.record(),saved);assert.deepEqual(opened.model.passages,passages);assert.deepEqual(opened.model.journal,journal);assert.equal(opened.model.view.ownStatus.health.current,10);assert.equal(opened.model.view.ownStatus.credits.clean_minor,65);
 const lock=new DatabaseSync(f.lockPath,{readOnly:true});try{assert.equal(lock.prepare('SELECT epoch FROM clock_epoch_reservation WHERE singleton=1').get().epoch,epoch);}finally{lock.close();}
 platform.close();assert.equal(f.creates(),1);
 console.log('BACKGROUND_CLINIC_CONVERGENCE_RESULT '+JSON.stringify({actions:final.revision,background:'moving',agility:9,strength:7,landed:3,hpBeforeCare:7,hpAfterCare:10,feeMinor:25,creditsAfter:65,mastery:40000,employmentActions:0,coldReopens:1,rollbackRecovered:true,completeGenesis:false}));
});


// Independent A07 acceptance: existing voluntary exit, disposable physical SQLite.
test('A07 voluntary exit file SQLite: wages, rollback and cold reopen',async t=>{
 const {catalogRows,filterCatalog,canSelectCatalogRow}=await import('./scoped_action_catalog.mjs');
 const f=setup(t,false),baseReview=createSkeletonFeatureReview({definition,catalog,policy,healthPolicy,encounterDefinition},digest);
 const review=normalizeClockFeatureReview({...baseReview,employmentExitReview:true,employmentReapplicationReview:true});
 let platform=f.platform(null,false,review),ref={current:null};
 const opened=await openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll});
 assert.equal(opened.status,'open');
 let state=opened.model,game=ref.current.session;
 const root=()=>JSON.parse(f.record().bytes),epoch=root().world.epoch_id;
 const available=row=>state.view.choices.some(c=>c.id===row+'-'+state.view.revision);
 const status=()=>projectApprovedStatus(state.view,profile);
 const act=async row=>{
  const rev=state.view.revision,c=state.view.choices.find(c=>c.id===row+'-'+rev);assert.ok(c,row);
  const before=f.record();assert.equal(game.select(c.id).selected,c.id);assert.deepEqual(f.record(),before);
  state=await game.continue();assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,rev+1);
  return root().receipts.at(-1).receipt;
 };
 assert.equal(available('RESIGN_JOB'),false);
 for(const row of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME','APPLY_JOB','ACCEPT_JOB'])await act(row);
 assert.equal(status().occupation,'Maintenance worker');
 for(let i=0;i<4;i++)await act('WORK_SHIFT');
 const before=f.record(),prior=root(),agreement=prior.world.economy.worker.agreement,rev=state.view.revision;
 assert.deepEqual([agreement.earned_minor,agreement.paid_minor,agreement.payable_minor],[120,100,20]);
 const choice=state.view.choices.find(c=>c.id==='RESIGN_JOB-'+rev);assert.ok(choice);assert.equal(choice.expected_duration_ms,5000);
 assert.ok(filterCatalog(catalogRows(state.view),{category:'Work and trade'}).some(c=>c.id===choice.id));
 assert.equal(canSelectCatalogRow(state.view,'RESIGN_JOB-'+(rev-1)),false);
 assert.equal(game.select(choice.id).selected,choice.id);assert.deepEqual(f.record(),before);
 const db=new DatabaseSync(f.worldPath);try{db.exec("CREATE TRIGGER exit_fail BEFORE UPDATE ON preview_record BEGIN SELECT RAISE(ABORT,'injected exit rollback'); END");}finally{db.close();}
 state=await game.continue();assert.equal(state.pending,true);assert.deepEqual(f.record(),before);
 const db2=new DatabaseSync(f.worldPath);try{db2.exec('DROP TRIGGER exit_fail');}finally{db2.close();}
 state=await game.refresh();assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,rev+1);
 const final=root(),r=final.receipts.at(-1).receipt,e=final.world.economy;
 assert.equal(final.receipts.length,prior.receipts.length+1);assert.equal(r.source_row_id,'RESIGN_JOB');assert.equal(r.epoch_id,epoch);assert.equal(r.end_ms-r.start_ms,5000);
 assert.deepEqual(r.own_effects,[{kind:'job_resigned',payable_minor:20}]);
 assert.equal(e.worker.agreement.status,'ended');assert.equal(e.worker.agreement.effective_until_ms,r.end_ms);
 assert.deepEqual([e.worker.agreement.earned_minor,e.worker.agreement.paid_minor,e.worker.agreement.payable_minor],[120,100,20]);
 for(const key of ['accounts','allocations','settlements','processed'])assert.deepEqual(e.worker[key],prior.world.economy.worker[key]);
 assert.equal(status().occupation,'Not employed');assert.equal(state.view.financeHistory.last_job_event,'job_resigned');assert.equal(state.view.financeHistory.last_reported_payable_minor,20);
 assert.match(state.passages.at(-1).text,/You are still owed 0\.20 CR/);
 for(const row of ['RESIGN_JOB','WORK_SHIFT','APPLY_JOB','ACCEPT_JOB'])assert.equal(available(row),false,row);
 assert.equal(canSelectCatalogRow(state.view,choice.id),false);
 const saved=f.record(),passages=state.passages;
 platform.close();platform=f.platform(null,false,review);ref={current:null};
 const cold=await openExistingMigratedPreview({platform,activeRef:ref,targetMode:'clock',inspectAll:platform.inspectAll});
 assert.equal(cold.status,'open');assert.deepEqual(f.record(),saved);assert.deepEqual(cold.model.passages,passages);
 state=cold.model;game=ref.current.session;assert.equal(status().occupation,'Not employed');assert.equal(state.view.financeHistory.last_reported_payable_minor,20);
 for(const row of ['RESIGN_JOB','WORK_SHIFT','APPLY_JOB','ACCEPT_JOB'])assert.equal(available(row),false,row);
 await act('BUY_SUPPLY');assert.equal(state.view.ownStatus.credits.clean_minor,80);assert.equal(root().world.economy.worker.agreement.payable_minor,20);
 const lock=new DatabaseSync(f.lockPath,{readOnly:true});try{assert.equal(lock.prepare('SELECT epoch FROM clock_epoch_reservation WHERE singleton=1').get().epoch,epoch);}finally{lock.close();}
 platform.close();assert.equal(f.creates(),1);
 console.log('A07_EXIT_FILE_RESULT '+JSON.stringify({actions:root().revision,earnedMinor:120,paidMinor:100,payableMinor:20,creditsAfterPurchase:80,employment:'none',rollbackRecovered:true,coldReopens:1,completeGenesis:false,rehire:false}));
});


// Independent A07 acceptance: existing voluntary exit, disposable physical SQLite.
test('A07 joint exit clinic file SQLite: preserve debt through care',async t=>{
 const {catalogRows,filterCatalog,canSelectCatalogRow}=await import('./scoped_action_catalog.mjs');
 const f=setup(t,false),baseReview=createSkeletonFeatureReview({definition,catalog,policy,healthPolicy,encounterDefinition},digest);
 const rule={service_id:'FIX-HP-SERVICE',provider_id:'FIX-CLINICIAN',location_id:'LOC-0009',duration_ms:30000,fee_minor:25,hp_restore:3};
 const config={version:'B2-clinic-paid-review-v1',organization_id:'ECO-CLINIC',account_id:'ECO-CLINIC-ACCOUNT',rule};
 const roster={version:'B2-clinic-authored-staff-review-v1',provider_id:rule.provider_id,organization_id:config.organization_id,location_id:rule.location_id,service_id:rule.service_id,life_status:'living',windows:[{from_offset_ms:0,until_offset_ms:3600000}]};
 const healthReview={...baseReview.healthReview,policy:{...healthPolicy,version:'H1-synthetic-treatment-policy-v1',hp_treatment_rule:rule,hp_period_ms:3600000},subjects:baseReview.healthReview.subjects.map(s=>s.actor_id==='FIX-P'?{...s,current_hp:5}:s)};
 const review=normalizeClockFeatureReview({...baseReview,healthReview,employmentExitReview:true,employmentReapplicationReview:true,clinicApproachReview:true,clinicTreatmentReview:{config,roster}});
 let platform=f.platform(null,false,review),ref={current:null};
 const opened=await openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll});
 assert.equal(opened.status,'open');
 let state=opened.model,game=ref.current.session;
 const root=()=>JSON.parse(f.record().bytes),epoch=root().world.epoch_id;
 const available=row=>state.view.choices.some(c=>c.id===row+'-'+state.view.revision);
 const status=()=>projectApprovedStatus(state.view,profile);
 const act=async row=>{
  const rev=state.view.revision,c=state.view.choices.find(c=>c.id===row+'-'+rev);assert.ok(c,row);
  const before=f.record();assert.equal(game.select(c.id).selected,c.id);assert.deepEqual(f.record(),before);
  state=await game.continue();assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,rev+1);
  return root().receipts.at(-1).receipt;
 };
 assert.equal(available('RESIGN_JOB'),false);
 for(const row of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME','APPLY_JOB','ACCEPT_JOB'])await act(row);
 assert.equal(status().occupation,'Maintenance worker');
 for(let i=0;i<4;i++)await act('WORK_SHIFT');
 const before=f.record(),prior=root(),agreement=prior.world.economy.worker.agreement,rev=state.view.revision;
 assert.deepEqual([agreement.earned_minor,agreement.paid_minor,agreement.payable_minor],[120,100,20]);
 const choice=state.view.choices.find(c=>c.id==='RESIGN_JOB-'+rev);assert.ok(choice);assert.equal(choice.expected_duration_ms,5000);
 assert.ok(filterCatalog(catalogRows(state.view),{category:'Work and trade'}).some(c=>c.id===choice.id));
 assert.equal(canSelectCatalogRow(state.view,'RESIGN_JOB-'+(rev-1)),false);
 assert.equal(game.select(choice.id).selected,choice.id);assert.deepEqual(f.record(),before);
 const db=new DatabaseSync(f.worldPath);try{db.exec("CREATE TRIGGER exit_fail BEFORE UPDATE ON preview_record BEGIN SELECT RAISE(ABORT,'injected exit rollback'); END");}finally{db.close();}
 state=await game.continue();assert.equal(state.pending,true);assert.deepEqual(f.record(),before);
 const db2=new DatabaseSync(f.worldPath);try{db2.exec('DROP TRIGGER exit_fail');}finally{db2.close();}
 state=await game.refresh();assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,rev+1);
 const final=root(),r=final.receipts.at(-1).receipt,e=final.world.economy;
 assert.equal(final.receipts.length,prior.receipts.length+1);assert.equal(r.source_row_id,'RESIGN_JOB');assert.equal(r.epoch_id,epoch);assert.equal(r.end_ms-r.start_ms,5000);
 assert.deepEqual(r.own_effects,[{kind:'job_resigned',payable_minor:20}]);
 assert.equal(e.worker.agreement.status,'ended');assert.equal(e.worker.agreement.effective_until_ms,r.end_ms);
 assert.deepEqual([e.worker.agreement.earned_minor,e.worker.agreement.paid_minor,e.worker.agreement.payable_minor],[120,100,20]);
 for(const key of ['accounts','allocations','settlements','processed'])assert.deepEqual(e.worker[key],prior.world.economy.worker[key]);
 assert.equal(status().occupation,'Not employed');assert.equal(state.view.financeHistory.last_job_event,'job_resigned');assert.equal(state.view.financeHistory.last_reported_payable_minor,20);
 assert.match(state.passages.at(-1).text,/You are still owed 0\.20 CR/);
 for(const row of ['RESIGN_JOB','WORK_SHIFT','APPLY_JOB','ACCEPT_JOB'])assert.equal(available(row),false,row);
 assert.equal(canSelectCatalogRow(state.view,choice.id),false);
 const saved=f.record(),passages=state.passages;
 platform.close();platform=f.platform(null,false,review);ref={current:null};
 const cold=await openExistingMigratedPreview({platform,activeRef:ref,targetMode:'clock',inspectAll:platform.inspectAll});
 assert.equal(cold.status,'open');assert.deepEqual(f.record(),saved);assert.deepEqual(cold.model.passages,passages);
 state=cold.model;game=ref.current.session;assert.equal(status().occupation,'Not employed');assert.equal(state.view.financeHistory.last_reported_payable_minor,20);
 for(const row of ['RESIGN_JOB','WORK_SHIFT','APPLY_JOB','ACCEPT_JOB'])assert.equal(available(row),false,row);
 await act('BUY_SUPPLY');assert.equal(state.view.ownStatus.credits.clean_minor,80);assert.equal(root().world.economy.worker.agreement.payable_minor,20);
 // Continue the SAME resigned character to optional clinic, with no additional job.
 for(let i=0;i<200&&root().world.player.location_id!=='LOC-0009';i++)await act(root().world.player.transit?'RESUME':'TRAVEL');
 assert.equal(root().world.player.location_id,'LOC-0009');
 assert.equal(state.view.ownStatus.health.current,5);
 const carePre=f.record(),careRev=state.view.revision,offer=state.view.choices.find(c=>c.id==='CLINIC_TREAT_HP-'+careRev);
 assert.ok(offer);assert.equal(offer.expected_duration_ms,30000);
 assert.equal(game.select(offer.id).selected,offer.id);assert.deepEqual(f.record(),carePre);
 const clinicDb=new DatabaseSync(f.worldPath);try{clinicDb.exec("CREATE TRIGGER joint_care_fail BEFORE UPDATE ON preview_record BEGIN SELECT RAISE(ABORT,'injected care rollback'); END");}finally{clinicDb.close();}
 state=await game.continue();assert.equal(state.pending,true);assert.deepEqual(f.record(),carePre);
 const clinicDb2=new DatabaseSync(f.worldPath);try{clinicDb2.exec('DROP TRIGGER joint_care_fail');}finally{clinicDb2.close();}
 state=await game.refresh();assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,careRev+1);
 assert.equal(state.view.ownStatus.health.current,8);assert.equal(state.view.ownStatus.credits.clean_minor,55);
 assert.equal(root().world.economy.worker.agreement.payable_minor,20);assert.equal(root().world.economy.worker.agreement.status,'ended');
 assert.equal(root().world.economy.clinic.settlements.length,1);
 assert.equal(state.view.financeHistory.medical_spent_minor,25);assert.equal(state.view.financeHistory.last_reported_payable_minor,20);
 assert.equal(state.view.financeHistory.last_job_event,'job_resigned');assert.equal(state.view.dailyActivity.total.medical_ms,30000);
 assert.equal(status().occupation,'Not employed');assert.ok(state.passages.at(-1).text.startsWith('You receive treatment'));
 const careSaved=f.record(),carePassages=state.passages;
 platform.close();platform=f.platform(null,false,review);ref={current:null};
 const careCold=await openExistingMigratedPreview({platform,activeRef:ref,targetMode:'clock',inspectAll:platform.inspectAll});
 assert.equal(careCold.status,'open');assert.deepEqual(f.record(),careSaved);assert.deepEqual(careCold.model.passages,carePassages);
 assert.equal(careCold.model.view.ownStatus.health.current,8);assert.equal(careCold.model.view.ownStatus.credits.clean_minor,55);
 assert.equal(careCold.model.view.financeHistory.last_reported_payable_minor,20);
 assert.equal(root().world.economy.clinic.settlements.length,1);
 const lock=new DatabaseSync(f.lockPath,{readOnly:true});try{assert.equal(lock.prepare('SELECT epoch FROM clock_epoch_reservation WHERE singleton=1').get().epoch,epoch);}finally{lock.close();}
 platform.close();assert.equal(f.creates(),1);
 console.log('A07_JOINT_FILE_RESULT '+JSON.stringify({actions:root().revision,earnedMinor:120,paidMinor:100,payableMinor:20,creditsAfterCare:55,hpAfterCare:8,medicalMinor:25,employment:'none',rollbackRecovered:true,coldReopens:2,completeGenesis:false,rehire:false}));
});



test('RPG-first all-one starting attributes: actual starter play and growth',async t=>{
 const {startingAttributeReviewFixture,backgroundReviewFixture}=await import('./background_natural_review_fixture.mjs');
 const f=setup(t,false),mapping={version:1,policy_id:'A02-TEST',personal_minor:{scarce:0,savings:50,stable:90}};
 const component=createSkeletonNarrativeDiscoveryReview({definition,catalog,policy,healthPolicy,encounterDefinition},digest,mapping,{backgroundNaturalReview:startingAttributeReviewFixture()}),flow=component.setup;
 const answers={name:'Rowan',upbringing:'unstable',familyNow:'unsettled',siblings:'none',familyFinance:'tight',personalFinance:'scarce',obligations:'none',housing:'rent',background:'machinery',mastery:'confirm',occupation:'personal',aliasMode:'none',alignment:'Undefined',abilityIntent:'AB-00001',discovery:'reports',discoveryScenario:definition.sceneId,begin:'begin'};
 let d=flow.start();while(flow.current(d)){const step=flow.current(d);if(step.kind==='allocation')for(let i=0;i<step.budget;i++)d=flow.adjustMastery(d,'0:0',1);d=flow.choose(d,answers[step.id]);}
 const prepared=component.prepareDiscovery(d),finance=flow.prepareOpeningFinance(d),profile=prepared.profile;
 assert.equal(prepared.genesisIntent.occupationIntent,'personal');assert.equal(finance.amount_minor,0);assert.equal(prepared.readyForWorld,false);
 const balancePolicy=prepared.featureReview.naturalBalanceReview,initial_values=balancePolicy.initial_values;
 assert.equal(Object.keys(initial_values).length,28);assert.ok(Object.values(initial_values).every(v=>v===1));
 assert.equal(Object.values(initial_values).reduce((a,b)=>a+b,0),28);assert.equal(balancePolicy.initial_value,1);
 const legacy=backgroundReviewFixture().base_policy;
 const tactical=load('../data/combat/m3_tactical_grip_brace_native_fixture.review.json');
 const review=normalizeClockFeatureReview({...prepared.featureReview,encounterReview:tactical,openingFinanceReview:finance,naturalBalanceReview:balancePolicy,maintenanceQualificationReview:{version:1,policy_id:'MAINTENANCE-QUALIFICATION-REVIEW',minimum_strength:8,minimum_endurance:8}});
 let platform=f.platform(null,false,review),ref={current:null};
 await assert.rejects(()=>openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll,genesisIntent:prepared.genesisIntent,readyForWorld:prepared.readyForWorld}),/unsupported fresh genesis request/);assert.equal(f.creates(),0);
 let opened=await openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll});assert.equal(opened.status,'open');
 let state=opened.model,game=ref.current.session;
 const root=()=>JSON.parse(f.record().bytes),epoch=root().world.epoch_id,initialEconomy=root().world.economy;
 const actor=()=>root().world.awakening.acquisition.actors['FIX-P'],fragment=()=>root().world.awakening.acquisition.fragments[definition.initialAllocation.fragmentId],progress=()=>root().world.awakening.progression;
 const available=row=>state.view.choices.some(c=>c.id===row+'-'+state.view.revision);
 const sheet=()=>projectApprovedStatus(state.view,profile,{busy:state.busy,pending:state.pending||state.recoveryRequired});
 const registry=()=>{const db=new DatabaseSync(f.lockPath,{readOnly:true});try{return db.prepare('SELECT epoch FROM clock_epoch_reservation WHERE singleton=1').get().epoch;}finally{db.close();}};
 const check=()=>{assert.equal(sheet().occupation,'Not employed');assert.deepEqual(root().world.economy,initialEconomy);assert.equal(root().world.economy.worker.accounts.worker.lots.length,0);assert.equal(registry(),epoch);};
 check();assert.equal(actor().core,null);assert.deepEqual(root().world.natural_balance.policy,balancePolicy);assert.equal(sheet().attributes.length,28);assert.ok(sheet().attributes.every(a=>a.value===1));assert.equal(state.view.ownStatus.health.current,10);assert.ok(!available('APPLY_JOB'));assert.ok(!available('M3_TACTICAL_GRIP_BRACE'));assert.ok(!available('TRAIN_CONTACT_BIAS'));assert.ok(!available('TRAIN_RELEASE_BIAS'));
 const act=async(row,fault=false)=>{
  const rev=state.view.revision,c=state.view.choices.find(x=>x.id===row+'-'+rev);assert.ok(c,'missing '+row+' at '+rev);
  const before=f.record();game.select(c.id);assert.deepEqual(f.record(),before);
  if(fault){const db=new DatabaseSync(f.worldPath);try{db.exec("CREATE TRIGGER rpg_fail BEFORE UPDATE ON preview_record BEGIN SELECT RAISE(ABORT,'injected rollback'); END");}finally{db.close();}}
  state=await game.continue();
  if(fault){assert.equal(state.pending,true);assert.deepEqual(f.record(),before);const db=new DatabaseSync(f.worldPath);try{db.exec('DROP TRIGGER rpg_fail');}finally{db.close();}state=await game.refresh();}
  assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,rev+1);check();
  const r=root().receipts.at(-1).receipt;assert.equal(r.source_row_id,row);assert.equal(r.end_ms-r.start_ms,c.expected_duration_ms);return r;
 };
 const reopen=async()=>{const before=f.record(),passages=state.passages,journal=state.journal;platform.close();const bytes=readFileSync(f.worldPath);const wrong=f.platform(null,false,normalizeClockFeatureReview({...review,naturalBalanceReview:legacy}));assert.equal(wrong.inspectAll().clock.state,'unavailable');assert.deepEqual(readFileSync(f.worldPath),bytes);platform=f.platform(null,false,review);ref={current:null};opened=await openExistingMigratedPreview({platform,activeRef:ref,targetMode:'clock',inspectAll:platform.inspectAll});assert.equal(opened.status,'open');state=opened.model;game=ref.current.session;assert.deepEqual(f.record(),before);assert.deepEqual(state.passages,passages);assert.deepEqual(state.journal,journal);check();};
 const go=async(target,row)=>{for(let i=0;i<20&&root().world.player.location_id!==target;i++)await act(root().world.player.transit?'RESUME':row);assert.equal(root().world.player.location_id,target);};
 for(let i=0;i<6;i++)await act('REST_HOME');
 await go('LOC-0002','TRAVEL');await act('M2_INSPECT');await act('M2_CLAIM');assert.equal(actor().core,null);
 await act('M2_ACTIVATE');assert.equal(actor().core,'AB-00001');assert.equal(fragment().inert,true);
 await go('LOC-0003','TRAVEL');for(let i=0;i<24&&!available('M3_TACTICAL_ENTER');i++)await act('WAIT');
 assert.ok(available('M3_TACTICAL_ENTER'));await act('M3_TACTICAL_ENTER');
 assert.ok(!available('M3_TACTICAL_STRIKE'));assert.ok(!available('M3_TACTICAL_COUNTER'));assert.ok(available('M3_TACTICAL_GUARD'));
 await act('M3_TACTICAL_GUARD');assert.ok(!available('M3_TACTICAL_STRIKE'));assert.ok(!available('M3_TACTICAL_GRIP_BRACE'));
 await act('M3_TACTICAL_GUARD');assert.ok(available('M3_TACTICAL_STRIKE'));
 const strike=await act('M3_TACTICAL_STRIKE');assert.equal(strike.own_effects[0].landed_strike,true);assert.equal(strike.own_effects[0].own_hp_lost,0);
 assert.equal(state.journal.tacticalOpportunity.status,'completed');assert.equal(state.journal.tacticalOpportunity.landed_strikes,1);assert.equal(state.journal.tacticalOpportunity.hp_lost,0);
 assert.equal(state.view.ownStatus.health.current,10);
 await go('LOC-0002','RETURN');await go('LOC-0001','RETURN');
 assert.ok(available('TRAIN_STRENGTH'));await act('TRAIN_STRENGTH');assert.equal(root().world.natural_balance.strength_value,1);
 assert.ok(!available('TRAIN_STRENGTH'));await act('WAIT_MINUTE');await act('TRAIN_STRENGTH',true);
 assert.equal(root().world.natural_balance.strength_value,2);assert.equal(sheet().attributes.find(x=>x.id==='strength').value,2);
 assert.ok(sheet().attributes.filter(x=>x.id!=='strength').every(x=>x.value===1));
 assert.ok(available('TRAIN_CONTACT_BIAS'));const drill=await act('TRAIN_CONTACT_BIAS');assert.equal(drill.own_effects[0].mastery_delta,120000);assert.equal(progress().core,120000);
 const final=root(),saved=f.record();assert.equal(final.receipts.filter(x=>x.receipt.source_row_id==='M2_ACTIVATE').length,1);assert.equal(final.receipts.filter(x=>/^(APPLY_JOB|ACCEPT_JOB|WORK_SHIFT|BUY_SUPPLY)$/.test(x.receipt.source_row_id)).length,0);assert.equal(new Set(final.receipts.map(x=>x.command_id)).size,final.revision);
 await reopen();assert.deepEqual(f.record(),saved);assert.equal(state.journal.tacticalOpportunity.status,'completed');assert.equal(actor().core,'AB-00001');assert.equal(fragment().inert,true);assert.ok(progress().core>0);
 platform.close();assert.equal(f.creates(),1);
 console.log('ALL_ONE_STARTER_RESULT '+JSON.stringify({actions:final.revision,initialAttributes:28,initialValue:1,initialTotal:28,strengthAfter:final.world.natural_balance.strength_value,landed:1,hpLost:0,mastery:final.world.awakening.progression.core,credits:0,employmentActions:0,coldReopens:1,rollbackRecovered:true,registryMatched:true,completeGenesis:false}));
});


test('RPG-first all-one V9 agility: actual starter play and growth',async t=>{
 const {startingAttributeReviewFixture,backgroundReviewFixture}=await import('./background_natural_review_fixture.mjs');
 const f=setup(t,false),mapping={version:1,policy_id:'A02-TEST',personal_minor:{scarce:0,savings:50,stable:90}};
 const config=startingAttributeReviewFixture();Object.assign(config.base_policy,{version:9,policy_id:'NATURAL-AGILITY-PRACTICE-REVIEW',agility_sessions_per_point:2});
 const component=createSkeletonNarrativeDiscoveryReview({definition,catalog,policy,healthPolicy,encounterDefinition},digest,mapping,{backgroundNaturalReview:config}),flow=component.setup;
 const answers={name:'Rowan',upbringing:'unstable',familyNow:'unsettled',siblings:'none',familyFinance:'tight',personalFinance:'scarce',obligations:'none',housing:'rent',background:'machinery',mastery:'confirm',occupation:'personal',aliasMode:'none',alignment:'Undefined',abilityIntent:'AB-00001',discovery:'reports',discoveryScenario:definition.sceneId,begin:'begin'};
 let d=flow.start();while(flow.current(d)){const step=flow.current(d);if(step.kind==='allocation')for(let i=0;i<step.budget;i++)d=flow.adjustMastery(d,'0:0',1);d=flow.choose(d,answers[step.id]);}
 const prepared=component.prepareDiscovery(d),finance=flow.prepareOpeningFinance(d),profile=prepared.profile;
 assert.equal(prepared.genesisIntent.occupationIntent,'personal');assert.equal(finance.amount_minor,0);assert.equal(prepared.readyForWorld,false);
 const balancePolicy=prepared.featureReview.naturalBalanceReview,initial_values=balancePolicy.initial_values;
 assert.equal(Object.keys(initial_values).length,28);assert.ok(Object.values(initial_values).every(v=>v===1));
 assert.equal(Object.values(initial_values).reduce((a,b)=>a+b,0),28);assert.equal(balancePolicy.initial_value,1);
 const legacy=backgroundReviewFixture().base_policy;
 const tactical=load('../data/combat/m3_tactical_grip_brace_native_fixture.review.json');
 const review=normalizeClockFeatureReview({...prepared.featureReview,encounterReview:tactical,openingFinanceReview:finance,naturalBalanceReview:balancePolicy,maintenanceQualificationReview:{version:1,policy_id:'MAINTENANCE-QUALIFICATION-REVIEW',minimum_strength:8,minimum_endurance:8}});
 let platform=f.platform(null,false,review),ref={current:null};
 await assert.rejects(()=>openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll,genesisIntent:prepared.genesisIntent,readyForWorld:prepared.readyForWorld}),/unsupported fresh genesis request/);assert.equal(f.creates(),0);
 let opened=await openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll});assert.equal(opened.status,'open');
 let state=opened.model,game=ref.current.session;
 const root=()=>JSON.parse(f.record().bytes),epoch=root().world.epoch_id,initialEconomy=root().world.economy;
 const actor=()=>root().world.awakening.acquisition.actors['FIX-P'],fragment=()=>root().world.awakening.acquisition.fragments[definition.initialAllocation.fragmentId],progress=()=>root().world.awakening.progression;
 const available=row=>state.view.choices.some(c=>c.id===row+'-'+state.view.revision);
 const sheet=()=>projectApprovedStatus(state.view,profile,{busy:state.busy,pending:state.pending||state.recoveryRequired});
 const registry=()=>{const db=new DatabaseSync(f.lockPath,{readOnly:true});try{return db.prepare('SELECT epoch FROM clock_epoch_reservation WHERE singleton=1').get().epoch;}finally{db.close();}};
 const check=()=>{assert.equal(sheet().occupation,'Not employed');assert.deepEqual(root().world.economy,initialEconomy);assert.equal(root().world.economy.worker.accounts.worker.lots.length,0);assert.equal(registry(),epoch);};
 check();assert.equal(actor().core,null);assert.deepEqual(root().world.natural_balance.policy,balancePolicy);assert.equal(sheet().attributes.length,28);assert.ok(sheet().attributes.every(a=>a.value===1));assert.equal(state.view.ownStatus.health.current,10);assert.ok(!available('APPLY_JOB'));assert.ok(!available('M3_TACTICAL_GRIP_BRACE'));assert.ok(!available('TRAIN_CONTACT_BIAS'));assert.ok(!available('TRAIN_RELEASE_BIAS'));
 const act=async(row,fault=false)=>{
  const rev=state.view.revision,c=state.view.choices.find(x=>x.id===row+'-'+rev);assert.ok(c,'missing '+row+' at '+rev);
  const before=f.record();game.select(c.id);assert.deepEqual(f.record(),before);
  if(fault){const db=new DatabaseSync(f.worldPath);try{db.exec("CREATE TRIGGER rpg_fail BEFORE UPDATE ON preview_record BEGIN SELECT RAISE(ABORT,'injected rollback'); END");}finally{db.close();}}
  state=await game.continue();
  if(fault){assert.equal(state.pending,true);assert.deepEqual(f.record(),before);const db=new DatabaseSync(f.worldPath);try{db.exec('DROP TRIGGER rpg_fail');}finally{db.close();}state=await game.refresh();}
  assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,rev+1);check();
  const r=root().receipts.at(-1).receipt;assert.equal(r.source_row_id,row);assert.equal(r.end_ms-r.start_ms,c.expected_duration_ms);return r;
 };
 const reopen=async()=>{const before=f.record(),passages=state.passages,journal=state.journal;platform.close();const bytes=readFileSync(f.worldPath);const wrong=f.platform(null,false,normalizeClockFeatureReview({...review,naturalBalanceReview:legacy}));assert.equal(wrong.inspectAll().clock.state,'unavailable');assert.deepEqual(readFileSync(f.worldPath),bytes);platform=f.platform(null,false,review);ref={current:null};opened=await openExistingMigratedPreview({platform,activeRef:ref,targetMode:'clock',inspectAll:platform.inspectAll});assert.equal(opened.status,'open');state=opened.model;game=ref.current.session;assert.deepEqual(f.record(),before);assert.deepEqual(state.passages,passages);assert.deepEqual(state.journal,journal);check();};
 const go=async(target,row)=>{for(let i=0;i<20&&root().world.player.location_id!==target;i++)await act(root().world.player.transit?'RESUME':row);assert.equal(root().world.player.location_id,target);};
 for(let i=0;i<6;i++)await act('REST_HOME');
 await go('LOC-0002','TRAVEL');await act('M2_INSPECT');await act('M2_CLAIM');assert.equal(actor().core,null);
 await act('M2_ACTIVATE');assert.equal(actor().core,'AB-00001');assert.equal(fragment().inert,true);
 await go('LOC-0003','TRAVEL');for(let i=0;i<24&&!available('M3_TACTICAL_ENTER');i++)await act('WAIT');
 assert.ok(available('M3_TACTICAL_ENTER'));await act('M3_TACTICAL_ENTER');
 assert.ok(!available('M3_TACTICAL_STRIKE'));assert.ok(!available('M3_TACTICAL_COUNTER'));assert.ok(available('M3_TACTICAL_GUARD'));
 await act('M3_TACTICAL_GUARD');assert.ok(!available('M3_TACTICAL_STRIKE'));assert.ok(!available('M3_TACTICAL_GRIP_BRACE'));
 await act('M3_TACTICAL_GUARD');assert.ok(available('M3_TACTICAL_STRIKE'));
 const strike=await act('M3_TACTICAL_STRIKE');assert.equal(strike.own_effects[0].landed_strike,true);assert.equal(strike.own_effects[0].own_hp_lost,0);
 assert.equal(state.journal.tacticalOpportunity.status,'completed');assert.equal(state.journal.tacticalOpportunity.landed_strikes,1);assert.equal(state.journal.tacticalOpportunity.hp_lost,0);
 assert.equal(state.view.ownStatus.health.current,10);
 await go('LOC-0002','RETURN');await go('LOC-0001','RETURN');
 assert.ok(available('TRAIN_STRENGTH'));await act('TRAIN_STRENGTH');assert.equal(root().world.natural_balance.strength_value,1);
 assert.ok(!available('TRAIN_STRENGTH'));await act('WAIT_MINUTE');await act('TRAIN_STRENGTH',true);
 assert.equal(root().world.natural_balance.strength_value,2);assert.equal(sheet().attributes.find(x=>x.id==='strength').value,2);
 assert.ok(sheet().attributes.filter(x=>x.id!=='strength').every(x=>x.value===1));
 assert.ok(available('TRAIN_AGILITY'));await act('TRAIN_AGILITY');assert.equal(root().world.natural_balance.agility_value,1);
 assert.ok(!available('TRAIN_AGILITY'));await act('WAIT_MINUTE');await act('TRAIN_AGILITY',true);assert.equal(root().world.natural_balance.agility_value,2);assert.equal(sheet().attributes.find(x=>x.id==='agility').value,2);
 assert.ok(sheet().attributes.filter(x=>!['agility','strength'].includes(x.id)).every(x=>x.value===1));
 assert.ok(available('TRAIN_CONTACT_BIAS'));const drill=await act('TRAIN_CONTACT_BIAS');assert.equal(drill.own_effects[0].mastery_delta,120000);assert.equal(progress().core,120000);
 const final=root(),saved=f.record();assert.equal(final.receipts.filter(x=>x.receipt.source_row_id==='M2_ACTIVATE').length,1);assert.equal(final.receipts.filter(x=>/^(APPLY_JOB|ACCEPT_JOB|WORK_SHIFT|BUY_SUPPLY)$/.test(x.receipt.source_row_id)).length,0);assert.equal(new Set(final.receipts.map(x=>x.command_id)).size,final.revision);
 await reopen();assert.deepEqual(f.record(),saved);assert.equal(state.journal.tacticalOpportunity.status,'completed');assert.equal(actor().core,'AB-00001');assert.equal(fragment().inert,true);assert.ok(progress().core>0);
 platform.close();assert.equal(f.creates(),1);
 console.log('ALL_ONE_V9_RESULT '+JSON.stringify({actions:final.revision,initialAttributes:28,initialValue:1,initialTotal:28,strengthAfter:final.world.natural_balance.strength_value,agilityAfter:final.world.natural_balance.agility_value,landed:1,hpLost:0,mastery:final.world.awakening.progression.core,credits:0,employmentActions:0,coldReopens:1,rollbackRecovered:true,registryMatched:true,completeGenesis:false}));
});

test('natural 15 V10 registry-backed Clock, Character and exact file SQLite recovery',async t=>{
 const f=setup(t,false),features=createSkeletonFeatureReview({definition,catalog,policy,healthPolicy,encounterDefinition},digest);
 const {freshNaturalValues}=await import('../tools/natural_attributes_v10.mjs');
 const values=freshNaturalValues(),npc={...values,endurance:5,recovery:5};
 const naturalBalanceReview={version:10,policy_id:'NATURAL-15-REVIEW',initial_values:values,npc_values:npc,controlled_strike_min:{quick_agility:4,heavy_balance:4},hp_recovery_periods_ms:[0,...Array.from({length:20},(_,i)=>20000-i*900)]};
 const healthReview={...features.healthReview,subjects:features.healthReview.subjects.map(s=>s.actor_id==='FIX-P'?{...s,current_hp:20,max_hp:24}:{...s,current_hp:30,max_hp:40})};
 const review=normalizeClockFeatureReview({...features,healthReview,naturalBalanceReview});
 let platform=f.platform(null,false,review),ref={current:null};
 let opened=await openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll});assert.equal(opened.status,'open');
 let state=opened.model,game=ref.current.session;
 const root=()=>JSON.parse(f.record().bytes),epoch=root().world.epoch_id;
 const sheet=()=>projectApprovedStatus(state.view,profile,{busy:state.busy,pending:state.pending||state.recoveryRequired});
 const registry=()=>{const db=new DatabaseSync(f.lockPath,{readOnly:true});try{return db.prepare('SELECT epoch FROM clock_epoch_reservation WHERE singleton=1').get().epoch;}finally{db.close();}};
 const check=()=>{assert.equal(registry(),epoch);assert.equal(sheet().attributes.length,15);assert.deepEqual(Object.fromEntries(sheet().attributes.map(a=>[a.id,a.value])),values);assert.ok(sheet().attributes.every(a=>a.training===null));assert.equal(sheet().availablePoints,null);assert.equal(root().world.natural_balance.policy.version,10);assert.deepEqual(root().world.natural_balance.policy.initial_values,values);assert.deepEqual(root().world.natural_balance.policy.npc_values,npc);assert.equal(root().world.natural_balance.revision,root().revision);assert.ok(!state.view.choices.some(c=>/^(TRAIN_STRENGTH|TRAIN_AGILITY)-/.test(c.id)));};
 check();assert.deepEqual(state.view.ownStatus.health,{current:20,max:24});assert.equal(root().world.health.actors.find(a=>a.actor_id==='FIX-W').max_hp,40);
 const act=async(row,fault=false)=>{const rev=state.view.revision,c=state.view.choices.find(x=>x.id===row+'-'+rev);assert.ok(c,'missing '+row+' at '+rev);const before=f.record();game.select(c.id);assert.deepEqual(f.record(),before);
  if(fault){const db=new DatabaseSync(f.worldPath);try{db.exec("CREATE TRIGGER natural15_fail BEFORE UPDATE ON preview_record BEGIN SELECT RAISE(ABORT,'injected rollback'); END");}finally{db.close();}}
  state=await game.continue();if(fault){assert.equal(state.pending,true);assert.deepEqual(f.record(),before);const db=new DatabaseSync(f.worldPath);try{db.exec('DROP TRIGGER natural15_fail');}finally{db.close();}state=await game.refresh();}
  assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,rev+1);check();return root().receipts.at(-1).receipt;};
 await act('WAIT_MINUTE',true);assert.deepEqual(state.view.ownStatus.health,{current:23,max:24});assert.equal(root().world.health.actors.find(a=>a.actor_id==='FIX-W').current_hp,33);
 for(let i=0;i<3;i++)await act('TRAIN_BALANCE');
 await act('TRAIN_CONTROL');await act('WAIT_MINUTE');await act('TRAIN_CONTROL');
 assert.equal(sheet().attributes.find(a=>a.id==='balance').value,1);assert.equal(state.view.ownStatus.health.current,24);
 const travelStart=root().world.now_ms;for(let i=0;i<20&&root().world.player.location_id!=='LOC-0002';i++)await act(root().world.player.transit?'RESUME':'TRAVEL');assert.equal(root().world.player.location_id,'LOC-0002');const elapsed=root().world.now_ms-travelStart;assert.ok(elapsed>0);
 const committed=f.record(),passages=state.passages;platform.close();const bytes=readFileSync(f.worldPath);
 const wrong=f.platform(null,false,normalizeClockFeatureReview({...review,naturalBalanceReview:{...naturalBalanceReview,controlled_strike_min:{quick_agility:5,heavy_balance:4}}}));assert.equal(wrong.inspectAll().clock.state,'unavailable');assert.deepEqual(readFileSync(f.worldPath),bytes);
 platform=f.platform(null,false,review);ref={current:null};opened=await openExistingMigratedPreview({platform,activeRef:ref,targetMode:'clock',inspectAll:platform.inspectAll});assert.equal(opened.status,'open');state=opened.model;game=ref.current.session;assert.deepEqual(state.passages,passages);assert.deepEqual(f.record(),committed);check();
 platform.close();assert.equal(f.creates(),1);console.log('NATURAL15_V10_SQLITE '+JSON.stringify({attributes:15,initial:1,playerMaxHp:24,npcMaxHp:40,travelMs:elapsed,actions:JSON.parse(committed.bytes).revision,rollback:true,coldReopen:true,registryMatched:true,completeGenesis:false}));
});

test('natural 15 V10 native Durability strike, narrative and exact SQLite recovery',async t=>{
 const f=setup(t,false),features=createSkeletonFeatureReview({definition,catalog,policy,healthPolicy,encounterDefinition},digest);
 const {freshNaturalValues}=await import('../tools/natural_attributes_v10.mjs');
 const values={...freshNaturalValues(),agility:4,balance:4,durability:9},npc={...freshNaturalValues(),endurance:5,recovery:5,durability:20};
 const naturalBalanceReview={version:10,policy_id:'NATURAL-15-REVIEW',initial_values:values,npc_values:npc,controlled_strike_min:{quick_agility:4,heavy_balance:4},hp_recovery_periods_ms:[0,...Array.from({length:20},(_,i)=>20000-i*900)]};
 const healthReview={...features.healthReview,policy:{...features.healthReview.policy,version:'H1-natural15-physical-review-v1'},subjects:features.healthReview.subjects.map(s=>s.actor_id==='FIX-P'?{...s,current_hp:24,max_hp:24}:{...s,current_hp:40,max_hp:40})};
 const encounterReview={...load('../data/combat/m3_tactical_native_fixture.review.json'),version:'m3-tactical-durability-native-fixture-v1'};
 const review=normalizeClockFeatureReview({...features,healthReview,naturalBalanceReview,encounterReview});
 assert.throws(()=>normalizeClockFeatureReview({...review,healthReview:features.healthReview}));
 let platform=f.platform(null,false,review),ref={current:null};
 let opened=await openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll});assert.equal(opened.status,'open');
 let state=opened.model,game=ref.current.session;
 const root=()=>JSON.parse(f.record().bytes),epoch=root().world.epoch_id;
 const available=row=>state.view.choices.some(c=>c.id===row+'-'+state.view.revision);
 const check=()=>{assert.equal(root().world.epoch_id,epoch);assert.deepEqual(root().world.natural_balance.policy.initial_values,values);assert.deepEqual(root().world.natural_balance.policy.npc_values,npc);const sheet=projectApprovedStatus(state.view,profile,{busy:state.busy,pending:state.pending||state.recoveryRequired});assert.equal(sheet.attributes.length,15);assert.equal(sheet.attributes.find(a=>a.id==='durability').value,9);const db=new DatabaseSync(f.lockPath,{readOnly:true});try{assert.equal(db.prepare('SELECT epoch FROM clock_epoch_reservation WHERE singleton=1').get().epoch,epoch);}finally{db.close();}};
 const act=async(row,fault=false)=>{const rev=state.view.revision,c=state.view.choices.find(x=>x.id===row+'-'+rev);assert.ok(c,row);const before=f.record();game.select(c.id);assert.deepEqual(f.record(),before);
  if(fault){const db=new DatabaseSync(f.worldPath);try{db.exec("CREATE TRIGGER durability_fail BEFORE UPDATE ON preview_record BEGIN SELECT RAISE(ABORT,'injected rollback'); END");}finally{db.close();}}
  state=await game.continue();if(fault){assert.equal(state.pending,true);assert.deepEqual(f.record(),before);const db=new DatabaseSync(f.worldPath);try{db.exec('DROP TRIGGER durability_fail');}finally{db.close();}state=await game.refresh();}
  assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,rev+1);check();return root().receipts.at(-1).receipt;};
 check();for(let i=0;i<6;i++)await act('REST_HOME');
 for(const target of ['LOC-0002','LOC-0003']){for(let i=0;i<20&&root().world.player.location_id!==target;i++)await act(root().world.player.transit?'RESUME':'TRAVEL');assert.equal(root().world.player.location_id,target);}
 for(let i=0;i<24&&!available('M3_TACTICAL_ENTER');i++)await act('WAIT');
 await act('M3_TACTICAL_ENTER');await act('M3_TACTICAL_STRIKE');
 const before=state.view.ownStatus.health.current,heavy=await act('M3_TACTICAL_STRIKE',true);
 assert.equal(heavy.content_version,'m3-tactical-durability-review-v1');assert.equal(heavy.own_effects[0].own_hp_lost,1);assert.equal(heavy.own_effects[0].own_injury_added,true);assert.equal(state.view.ownStatus.health.current,before-1);assert.match(state.passages.at(-1).text,/You lose 1 HP/);
 assert.equal(state.journal.tacticalOpportunity.status,'active');assert.equal(state.journal.tacticalOpportunity.hp_lost,2);assert.equal(state.journal.tacticalOpportunity.landed_strikes,2);assert.equal(state.view.dailyActivity.total.encounter_ms,15000);assert.ok(state.view.practice);assert.ok(state.view.financeHistory);
 const saved=f.record(),passages=state.passages,journal=state.journal;platform.close();
 const bytes=readFileSync(f.worldPath);const wrong=f.platform(null,false,normalizeClockFeatureReview({...review,encounterReview:load('../data/combat/m3_tactical_native_fixture.review.json')}));assert.equal(wrong.inspectAll().clock.state,'unavailable');assert.deepEqual(readFileSync(f.worldPath),bytes);
 platform=f.platform(null,false,review);ref={current:null};opened=await openExistingMigratedPreview({platform,activeRef:ref,targetMode:'clock',inspectAll:platform.inspectAll});assert.equal(opened.status,'open');state=opened.model;game=ref.current.session;assert.deepEqual(f.record(),saved);assert.deepEqual(state.passages,passages);assert.deepEqual(state.journal,journal);check();
 await act('M3_TACTICAL_WITHDRAW');assert.equal(state.journal.tacticalOpportunity.status,'withdrawn');platform.close();assert.equal(f.creates(),1);
 console.log('NATURAL15_DURABILITY_SQLITE '+JSON.stringify({durability:9,heavyRawHp:3,heavyLoss:1,rollback:true,coldReopen:true,registryMatched:true,completeGenesis:false}));
});

test('natural 15 V10 native technical craft, narrative and exact SQLite recovery',async t=>{
 const f=setup(t,false),features=createSkeletonFeatureReview({definition,catalog,policy,healthPolicy,encounterDefinition},digest);
 const {freshNaturalValues}=await import('../tools/natural_attributes_v10.mjs');
 const values={...freshNaturalValues(),intelligence:5,dexterity:5},npc=freshNaturalValues();
 const naturalBalanceReview={version:10,policy_id:'NATURAL-15-REVIEW',initial_values:values,npc_values:npc,controlled_strike_min:{quick_agility:4,heavy_balance:4},hp_recovery_periods_ms:[0,...Array(20).fill(60000)]};
 const healthReview={...features.healthReview,policy:{...features.healthReview.policy,version:'H1-natural15-physical-review-v1'},subjects:features.healthReview.subjects.map(s=>({...s,current_hp:24,max_hp:24}))};
 const encounterReview={...load('../data/combat/m3_tactical_native_fixture.review.json'),version:'m3-tactical-durability-native-fixture-v1'};
 const review=normalizeClockFeatureReview({...features,healthReview,naturalBalanceReview,encounterReview,craftReview:'technical-v1'});
 assert.equal(normalizeClockFeatureReview(review).craftReview,'technical-v1');assert.throws(()=>normalizeClockFeatureReview({...review,craftReview:false}));
 let platform=f.platform(null,false,review),ref={current:null};
 let opened=await openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll});assert.equal(opened.status,'open');
 let state=opened.model,game=ref.current.session;
 const root=()=>JSON.parse(f.record().bytes),epoch=root().world.epoch_id;
 const available=row=>state.view.choices.some(c=>c.id===row+'-'+state.view.revision);
 const check=()=>{assert.equal(root().world.epoch_id,epoch);assert.deepEqual(root().world.natural_balance.policy.initial_values,values);assert.equal(root().world.economy.craft_review.version,'natural15-craft-technical-v1');assert.ok(state.journal);assert.ok(state.view.practice);assert.ok(state.view.financeHistory);};
 const act=async(row,fault=false)=>{const rev=state.view.revision,c=state.view.choices.find(x=>x.id===row+'-'+rev);assert.ok(c,row);const before=f.record();game.select(c.id);assert.deepEqual(f.record(),before);
  if(fault){const db=new DatabaseSync(f.worldPath);try{db.exec("CREATE TRIGGER craft_fail BEFORE UPDATE ON preview_record BEGIN SELECT RAISE(ABORT,'injected rollback'); END");}finally{db.close();}}
  state=await game.continue();if(fault){assert.equal(state.pending,true);assert.deepEqual(f.record(),before);const db=new DatabaseSync(f.worldPath);try{db.exec('DROP TRIGGER craft_fail');}finally{db.close();}state=await game.refresh();}
  assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,rev+1);check();return root().receipts.at(-1).receipt;};
 for(const target of ['LOC-0002','LOC-0003']){for(let i=0;i<20&&root().world.player.location_id!==target;i++)await act(root().world.player.transit?'RESUME':'TRAVEL');assert.equal(root().world.player.location_id,target);}
 assert.ok(available('CRAFT_ANALYZE'));assert.ok(!available('CRAFT_DISCOVER'));assert.ok(!available('CRAFT_ASSEMBLE'));
 const {catalogRows,shortcutRows}=await import('./scoped_action_catalog.mjs');assert.ok(shortcutRows(catalogRows(state.view)).some(c=>c.id.startsWith('CRAFT_ANALYZE-')));
 const analysis=await act('CRAFT_ANALYZE');assert.equal(analysis.content_version,'natural15-craft-analysis-v1');assert.match(state.passages.at(-1).text,/understand its existing design/);assert.deepEqual(root().world.economy.shop.inventory,[]);
 await act('CRAFT_GATHER');assert.equal(root().world.economy.shop.inventory.find(i=>i.item_id==='REVIEW-METAL').quantity,2);assert.ok(!available('CRAFT_GATHER'));
 const assembled=await act('CRAFT_ASSEMBLE',true);assert.equal(assembled.end_ms-assembled.start_ms,60000);assert.equal(root().world.economy.shop.inventory.find(i=>i.item_id==='REVIEW-SIGNAL-GADGET').quantity,1);assert.ok(root().world.economy.shop.inventory.filter(i=>i.item_id!=='REVIEW-SIGNAL-GADGET').every(i=>i.quantity===0));assert.match(state.passages.at(-1).text,/signal gadget is ready/);assert.ok(!available('CRAFT_ASSEMBLE'));
 const saved=f.record(),passages=state.passages,journal=state.journal;platform.close();
 const bytes=readFileSync(f.worldPath);const wrong=f.platform(null,false,normalizeClockFeatureReview({...review,craftReview:true}));assert.equal(wrong.inspectAll().clock.state,'unavailable');assert.deepEqual(readFileSync(f.worldPath),bytes);
 platform=f.platform(null,false,review);ref={current:null};opened=await openExistingMigratedPreview({platform,activeRef:ref,targetMode:'clock',inspectAll:platform.inspectAll});assert.equal(opened.status,'open');state=opened.model;assert.deepEqual(f.record(),saved);assert.deepEqual(state.passages,passages);assert.deepEqual(state.journal,journal);check();platform.close();assert.equal(f.creates(),1);
 console.log('NATURAL15_TECH_CRAFT_SQLITE '+JSON.stringify({intelligence:5,dexterity:5,analysis:true,finiteMaterials:true,rollback:true,coldReopen:true,completeGenesis:false}));
});


test('natural 15 V10 native perception search, narrative and exact SQLite recovery',async t=>{
 const f=setup(t,false),features=createSkeletonFeatureReview({definition,catalog,policy,healthPolicy,encounterDefinition},digest);
 const {freshNaturalValues}=await import('../tools/natural_attributes_v10.mjs');
 const values={...freshNaturalValues(),perception:5,intelligence:5,dexterity:5},npc=freshNaturalValues();
 const naturalBalanceReview={version:10,policy_id:'NATURAL-15-REVIEW',initial_values:values,npc_values:npc,controlled_strike_min:{quick_agility:4,heavy_balance:4},hp_recovery_periods_ms:[0,...Array(20).fill(60000)]};
 const healthReview={...features.healthReview,policy:{...features.healthReview.policy,version:'H1-natural15-physical-review-v1'},subjects:features.healthReview.subjects.map(s=>({...s,current_hp:24,max_hp:24}))};
 const encounterReview={...load('../data/combat/m3_tactical_native_fixture.review.json'),version:'m3-tactical-durability-native-fixture-v1'};
 const review=normalizeClockFeatureReview({...features,healthReview,naturalBalanceReview,encounterReview,craftReview:'perception-v1'});
 assert.equal(normalizeClockFeatureReview(review).craftReview,'perception-v1');assert.throws(()=>normalizeClockFeatureReview({...review,craftReview:false}));
 let platform=f.platform(null,false,review),ref={current:null};
 let opened=await openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll});assert.equal(opened.status,'open');
 let state=opened.model,game=ref.current.session;
 const root=()=>JSON.parse(f.record().bytes),epoch=root().world.epoch_id;
 const available=row=>state.view.choices.some(c=>c.id===row+'-'+state.view.revision);
 const check=()=>{assert.equal(root().world.epoch_id,epoch);assert.deepEqual(root().world.natural_balance.policy.initial_values,values);assert.equal(root().world.economy.craft_review.version,'natural15-craft-perception-v1');assert.ok(state.journal);assert.ok(state.view.practice);assert.ok(state.view.financeHistory);};
 const act=async(row,fault=false)=>{const rev=state.view.revision,c=state.view.choices.find(x=>x.id===row+'-'+rev);assert.ok(c,row);const before=f.record();game.select(c.id);assert.deepEqual(f.record(),before);
  if(fault){const db=new DatabaseSync(f.worldPath);try{db.exec("CREATE TRIGGER craft_fail BEFORE UPDATE ON preview_record BEGIN SELECT RAISE(ABORT,'injected rollback'); END");}finally{db.close();}}
  state=await game.continue();if(fault){assert.equal(state.pending,true);assert.deepEqual(f.record(),before);const db=new DatabaseSync(f.worldPath);try{db.exec('DROP TRIGGER craft_fail');}finally{db.close();}state=await game.refresh();}
  assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,rev+1);check();return root().receipts.at(-1).receipt;};
 for(const target of ['LOC-0002','LOC-0003']){for(let i=0;i<20&&root().world.player.location_id!==target;i++)await act(root().world.player.transit?'RESUME':'TRAVEL');assert.equal(root().world.player.location_id,target);}
 assert.ok(available('CRAFT_SEARCH'));assert.ok(!available('CRAFT_ANALYZE'));assert.ok(!available('CRAFT_DISCOVER'));assert.ok(!available('CRAFT_ASSEMBLE'));
 const {catalogRows,shortcutRows}=await import('./scoped_action_catalog.mjs');assert.ok(shortcutRows(catalogRows(state.view)).some(c=>c.id.startsWith('CRAFT_SEARCH-')));
 const search=await act('CRAFT_SEARCH',true);assert.equal(search.content_version,'natural15-craft-search-v1');assert.deepEqual(search.own_effects,[{kind:'craft_search',noticed:true}]);assert.match(state.passages.at(-1).text,/notice a damaged signal gadget/);assert.ok(!available('CRAFT_SEARCH'));assert.ok(available('CRAFT_ANALYZE'));assert.equal(root().world.economy.craft_review.noticed,true);assert.deepEqual(root().world.economy.shop.inventory,[]);
 const analysis=await act('CRAFT_ANALYZE');assert.equal(analysis.content_version,'natural15-craft-analysis-v1');assert.match(state.passages.at(-1).text,/understand its existing design/);assert.deepEqual(root().world.economy.shop.inventory,[]);
 await act('CRAFT_GATHER');assert.equal(root().world.economy.shop.inventory.find(i=>i.item_id==='REVIEW-METAL').quantity,2);assert.ok(!available('CRAFT_GATHER'));
 const assembled=await act('CRAFT_ASSEMBLE');assert.equal(assembled.end_ms-assembled.start_ms,60000);assert.equal(root().world.economy.shop.inventory.find(i=>i.item_id==='REVIEW-SIGNAL-GADGET').quantity,1);assert.ok(root().world.economy.shop.inventory.filter(i=>i.item_id!=='REVIEW-SIGNAL-GADGET').every(i=>i.quantity===0));assert.match(state.passages.at(-1).text,/signal gadget is ready/);assert.ok(!available('CRAFT_ASSEMBLE'));
 const saved=f.record(),passages=state.passages,journal=state.journal;platform.close();
 const bytes=readFileSync(f.worldPath);const wrong=f.platform(null,false,normalizeClockFeatureReview({...review,craftReview:'technical-v1'}));assert.equal(wrong.inspectAll().clock.state,'unavailable');assert.deepEqual(readFileSync(f.worldPath),bytes);
 platform=f.platform(null,false,review);ref={current:null};opened=await openExistingMigratedPreview({platform,activeRef:ref,targetMode:'clock',inspectAll:platform.inspectAll});assert.equal(opened.status,'open');state=opened.model;assert.deepEqual(f.record(),saved);assert.deepEqual(state.passages,passages);assert.deepEqual(state.journal,journal);check();platform.close();assert.equal(f.creates(),1);
 console.log('NATURAL15_PERCEPTION_SQLITE '+JSON.stringify({perception:5,intelligence:5,dexterity:5,noticed:true,analysis:true,finiteMaterials:true,rollback:true,coldReopen:true,completeGenesis:false}));
});


test('natural 15 V10 native accessible starter craft, narrative and exact SQLite recovery',async t=>{
 const f=setup(t,false),features=createSkeletonFeatureReview({definition,catalog,policy,healthPolicy,encounterDefinition},digest);
 const {freshNaturalValues}=await import('../tools/natural_attributes_v10.mjs');
 const values={...freshNaturalValues(),perception:1,intelligence:1,dexterity:1},npc=freshNaturalValues();
 const naturalBalanceReview={version:10,policy_id:'NATURAL-15-REVIEW',initial_values:values,npc_values:npc,controlled_strike_min:{quick_agility:4,heavy_balance:4},hp_recovery_periods_ms:[0,...Array(20).fill(60000)]};
 const healthReview={...features.healthReview,policy:{...features.healthReview.policy,version:'H1-natural15-physical-review-v1'},subjects:features.healthReview.subjects.map(s=>({...s,current_hp:24,max_hp:24}))};
 const encounterReview={...load('../data/combat/m3_tactical_native_fixture.review.json'),version:'m3-tactical-durability-native-fixture-v1'};
 const review=normalizeClockFeatureReview({...features,healthReview,naturalBalanceReview,encounterReview,craftReview:'accessible-v1'});
 assert.equal(normalizeClockFeatureReview(review).craftReview,'accessible-v1');assert.throws(()=>normalizeClockFeatureReview({...review,craftReview:false}));
 let platform=f.platform(null,false,review),ref={current:null};
 let opened=await openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll});assert.equal(opened.status,'open');
 let state=opened.model,game=ref.current.session;
 const root=()=>JSON.parse(f.record().bytes),epoch=root().world.epoch_id;
 const available=row=>state.view.choices.some(c=>c.id===row+'-'+state.view.revision);
 const check=()=>{assert.equal(root().world.epoch_id,epoch);assert.deepEqual(root().world.natural_balance.policy.initial_values,values);assert.equal(root().world.economy.craft_review.version,'natural15-craft-accessible-v1');assert.ok(state.journal);assert.ok(state.view.practice);assert.ok(state.view.financeHistory);const daily=state.view.dailyActivity;assert.ok(daily,'daily activity must remain available after crafting');assert.equal(daily.total.recorded_ms,root().receipts.reduce((ms,x)=>ms+x.receipt.end_ms-x.receipt.start_ms,0));};
 const act=async(row,fault=false)=>{const rev=state.view.revision,c=state.view.choices.find(x=>x.id===row+'-'+rev);assert.ok(c,row);const before=f.record();game.select(c.id);assert.deepEqual(f.record(),before);
  if(fault){const db=new DatabaseSync(f.worldPath);try{db.exec("CREATE TRIGGER craft_fail BEFORE UPDATE ON preview_record BEGIN SELECT RAISE(ABORT,'injected rollback'); END");}finally{db.close();}}
  state=await game.continue();if(fault){assert.equal(state.pending,true);assert.deepEqual(f.record(),before);const db=new DatabaseSync(f.worldPath);try{db.exec('DROP TRIGGER craft_fail');}finally{db.close();}state=await game.refresh();}
  assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,rev+1);check();return root().receipts.at(-1).receipt;};
 for(const target of ['LOC-0002','LOC-0003']){for(let i=0;i<20&&root().world.player.location_id!==target;i++)await act(root().world.player.transit?'RESUME':'TRAVEL');assert.equal(root().world.player.location_id,target);}
 assert.ok(available('CRAFT_SURVEY'));assert.ok(!available('CRAFT_ANALYZE'));assert.ok(!available('CRAFT_DISCOVER'));assert.ok(!available('CRAFT_ASSEMBLE'));
 const {catalogRows,shortcutRows}=await import('./scoped_action_catalog.mjs');assert.ok(shortcutRows(catalogRows(state.view)).some(c=>c.id.startsWith('CRAFT_SURVEY-')));
 const search=await act('CRAFT_SURVEY',true);assert.equal(search.content_version,'natural15-craft-accessible-receipt-v1');assert.deepEqual(search.own_effects,[{kind:'craft_survey',extra_detail:false}]);assert.match(state.passages.at(-1).text,/simple assembly card/);assert.ok(!available('CRAFT_SURVEY'));assert.ok(!available('CRAFT_ANALYZE'));assert.ok(available('CRAFT_READ_BASIC'));assert.equal(root().world.economy.craft_review.noticed,false);assert.deepEqual(root().world.economy.shop.inventory,[]);
 const analysis=await act('CRAFT_READ_BASIC');assert.equal(analysis.content_version,'natural15-craft-accessible-receipt-v1');assert.match(state.passages.at(-1).text,/basic design/);assert.deepEqual(root().world.economy.shop.inventory,[]);
 await act('CRAFT_GATHER');assert.equal(root().world.economy.shop.inventory.find(i=>i.item_id==='REVIEW-METAL').quantity,2);assert.ok(!available('CRAFT_GATHER'));
 const assembled=await act('CRAFT_ASSEMBLE_BASIC');assert.equal(assembled.end_ms-assembled.start_ms,30000);assert.equal(root().world.economy.shop.inventory.find(i=>i.item_id==='REVIEW-BASIC-MARKER').quantity,1);assert.ok(root().world.economy.shop.inventory.filter(i=>i.item_id!=='REVIEW-BASIC-MARKER').every(i=>i.quantity===0));assert.match(state.passages.at(-1).text,/basic marker is ready/);assert.ok(!available('CRAFT_ASSEMBLE'));assert.ok(!available('CRAFT_ASSEMBLE_BASIC'));
 assert.equal(state.view.dailyActivity.total.crafting_ms,45000);
 const saved=f.record(),passages=state.passages,journal=state.journal,dailyActivity=state.view.dailyActivity;platform.close();
 const bytes=readFileSync(f.worldPath);const wrong=f.platform(null,false,normalizeClockFeatureReview({...review,craftReview:'technical-v1'}));assert.equal(wrong.inspectAll().clock.state,'unavailable');assert.deepEqual(readFileSync(f.worldPath),bytes);
 platform=f.platform(null,false,review);ref={current:null};opened=await openExistingMigratedPreview({platform,activeRef:ref,targetMode:'clock',inspectAll:platform.inspectAll});assert.equal(opened.status,'open');state=opened.model;assert.deepEqual(f.record(),saved);assert.deepEqual(state.passages,passages);assert.deepEqual(state.journal,journal);assert.deepEqual(state.view.dailyActivity,dailyActivity);check();platform.close();assert.equal(f.creates(),1);
 console.log('NATURAL15_ACCESSIBLE_SQLITE '+JSON.stringify({perception:1,intelligence:1,dexterity:1,noticed:false,basicCraft:true,finiteMaterials:true,rollback:true,coldReopen:true,completeGenesis:false}));
});

test('natural 15 V10 native Creativity obstacle, narrative and exact SQLite recovery',async t=>{
 const f=setup(t,false),features=createSkeletonFeatureReview({definition,catalog,policy,healthPolicy,encounterDefinition},digest);
 const {freshNaturalValues}=await import('../tools/natural_attributes_v10.mjs');
 const values={...freshNaturalValues(),creativity:5},npc=freshNaturalValues();
 const naturalBalanceReview={version:10,policy_id:'NATURAL-15-REVIEW',initial_values:values,npc_values:npc,controlled_strike_min:{quick_agility:4,heavy_balance:4},hp_recovery_periods_ms:[0,...Array(20).fill(60000)]};
 const healthReview={...features.healthReview,policy:{...features.healthReview.policy,version:'H1-natural15-physical-review-v1'},subjects:features.healthReview.subjects.map(s=>({...s,current_hp:24,max_hp:24}))};
 const encounterReview={...load('../data/combat/m3_tactical_native_fixture.review.json'),version:'m3-tactical-durability-native-fixture-v1'};
 const review=normalizeClockFeatureReview({...features,healthReview,naturalBalanceReview,encounterReview,clinicApproachReview:true,clinicBatchedWalkingReview:true,handcartReview:true});
 let platform=f.platform(null,false,review),ref={current:null};
 let opened=await openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll});assert.equal(opened.status,'open');
 let state=opened.model,game=ref.current.session;
 const root=()=>JSON.parse(f.record().bytes),epoch=root().world.epoch_id,economy=root().world.economy;
 const available=row=>state.view.choices.some(c=>c.id===row+'-'+state.view.revision);
 const check=()=>{assert.equal(root().world.epoch_id,epoch);assert.deepEqual(root().world.natural_balance.policy.initial_values,values);assert.deepEqual(root().world.economy,economy);assert.ok(state.journal);assert.ok(state.view.practice);assert.ok(state.view.financeHistory);};
 const act=async(row,fault=false)=>{const rev=state.view.revision,c=state.view.choices.find(x=>x.id===row+'-'+rev);assert.ok(c,row);const before=f.record();game.select(c.id);assert.deepEqual(f.record(),before);
  if(fault){const db=new DatabaseSync(f.worldPath);try{db.exec("CREATE TRIGGER creative_fail BEFORE UPDATE ON preview_record BEGIN SELECT RAISE(ABORT,'injected rollback'); END");}finally{db.close();}}
  state=await game.continue();if(fault){assert.equal(state.pending,true);assert.deepEqual(f.record(),before);const db=new DatabaseSync(f.worldPath);try{db.exec('DROP TRIGGER creative_fail');}finally{db.close();}state=await game.refresh();}
  assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,rev+1);check();return root().receipts.at(-1).receipt;};
 const go=async(target,row)=>{for(let i=0;i<40&&root().world.player.location_id!==target;i++)await act(root().world.player.transit?'RESUME':row);assert.equal(root().world.player.location_id,target);};
 assert.ok(!available('INCIDENT_PIVOT_CLEAR'));
 for(const target of ['LOC-0002','LOC-0003','LOC-0004','LOC-0005','LOC-0006'])await go(target,'TRAVEL');
 assert.ok(available('INCIDENT_PIVOT_CLEAR'));assert.ok(available('INCIDENT_CLEAR'));assert.ok(available('INCIDENT_DECLINE'));
 const result=await act('INCIDENT_PIVOT_CLEAR',true);assert.equal(result.content_version,'rpg-handcart-creativity-v1');assert.equal(result.own_effects[0].passage,'clear');assert.equal(result.own_effects[0].mastery_delta,0);assert.equal(root().world.awakening.acquisition.actors['FIX-P'].core,null);assert.match(state.passages.at(-1).text,/turn it on its wheels/);
 assert.equal(state.journal.handcartOpportunity.status,'completed');assert.ok(!available('INCIDENT_PIVOT_CLEAR'));await go('LOC-0009','TRAVEL');
 const saved=f.record(),passages=state.passages,journal=state.journal;platform.close();
 platform=f.platform(null,false,review);ref={current:null};opened=await openExistingMigratedPreview({platform,activeRef:ref,targetMode:'clock',inspectAll:platform.inspectAll});assert.equal(opened.status,'open');state=opened.model;game=ref.current.session;assert.deepEqual(f.record(),saved);assert.deepEqual(state.passages,passages);assert.deepEqual(state.journal,journal);check();platform.close();assert.equal(f.creates(),1);
 console.log('NATURAL15_CREATIVITY_SQLITE '+JSON.stringify({creativity:5,strength:1,balance:1,passage:'clear',rollback:true,coldReopen:true,completeGenesis:false}));
});

// Candidate native acceptance: opt-in Charisma, real fixture dialogue, rollback and exact reopen.
test('natural 15 V10 native Charisma role, narrative and exact SQLite recovery',async t=>{
 const {freshNaturalValues}=await import('../tools/natural_attributes_v10.mjs');
 for(const charisma of [1,5]){
  const f=setup(t,false),features=createSkeletonFeatureReview({definition,catalog,policy,healthPolicy,encounterDefinition},digest);
  const values={...freshNaturalValues(),charisma},naturalBalanceReview={version:10,policy_id:'NATURAL-15-REVIEW',initial_values:values,npc_values:freshNaturalValues(),controlled_strike_min:{quick_agility:4,heavy_balance:4},hp_recovery_periods_ms:[0,...Array(20).fill(60000)]};
  const healthReview={...features.healthReview,policy:{...features.healthReview.policy,version:'H1-natural15-physical-review-v1'},subjects:features.healthReview.subjects.map(s=>({...s,current_hp:24,max_hp:24}))};
  const encounterReview={...load('../data/combat/m3_tactical_native_fixture.review.json'),version:'m3-tactical-durability-native-fixture-v1'};
  const review=normalizeClockFeatureReview({...features,healthReview,naturalBalanceReview,encounterReview,workRoleReview:'charisma-v1'});
  let platform=f.platform(null,false,review),ref={current:null};
  let opened=await openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll});assert.equal(opened.status,'open');
  let state=opened.model,game=ref.current.session;
  const root=()=>JSON.parse(f.record().bytes),epoch=root().world.epoch_id;
  const available=row=>state.view.choices.some(c=>c.id===row+'-'+state.view.revision);
  const check=()=>{assert.equal(root().world.epoch_id,epoch);assert.equal(root().world.work_role_review,'charisma-v1');assert.deepEqual(root().world.natural_balance.policy.initial_values,values);assert.ok(state.journal);assert.ok(state.view.dailyActivity);assert.ok(state.view.financeHistory);};
  const act=async(row,fault=false)=>{const rev=state.view.revision,c=state.view.choices.find(x=>x.id===row+'-'+rev);assert.ok(c,row);const before=f.record();game.select(c.id);assert.deepEqual(f.record(),before);
   if(fault){const db=new DatabaseSync(f.worldPath);try{db.exec("CREATE TRIGGER charisma_fail BEFORE UPDATE ON preview_record BEGIN SELECT RAISE(ABORT,'injected rollback'); END");}finally{db.close();}}
   state=await game.continue();if(fault){assert.equal(state.pending,true);assert.deepEqual(f.record(),before);const db=new DatabaseSync(f.worldPath);try{db.exec('DROP TRIGGER charisma_fail');}finally{db.close();}state=await game.refresh();}
   assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,rev+1);check();return root().receipts.at(-1).receipt;};
  assert.ok(!available('ASK_WORK_ROLE'));
  for(let i=0;i<6;i++)await act('REST_HOME');
  for(const target of ['LOC-0002','LOC-0003']){for(let i=0;i<20&&root().world.player.location_id!==target;i++)await act(root().world.player.transit?'RESUME':'TRAVEL');assert.equal(root().world.player.location_id,target);}
  await act('LOOK');await act('GREET');assert.equal((await act('TALK')).outcome,'completed');assert.equal((await act('ASK_NAME')).outcome,'completed');
  assert.ok(available('ASK_WORK_ROLE'));const social=state.view.dailyActivity.total.social_ms;
  const receipt=await act('ASK_WORK_ROLE',true);
  assert.equal(receipt.content_version,'natural15-charisma-role-v1');assert.equal(receipt.outcome,charisma===5?'completed':'refused');
  assert.match(state.passages.at(-1).text,/ask about the person’s work/);
  assert.ok(state.passages.at(-1).text.includes(receipt.visible_counterparty_response.text));
  assert.equal(available('ASK_WORK_ROLE'),charisma===1);assert.equal(state.view.dailyActivity.total.social_ms-social,receipt.end_ms-receipt.start_ms);
  const saved=f.record(),passages=state.passages,journal=state.journal,daily=state.view.dailyActivity;platform.close();
  const bytes=readFileSync(f.worldPath),{workRoleReview:removed,...without}=review;
  const wrong=f.platform(null,false,normalizeClockFeatureReview(without));assert.equal(wrong.inspectAll().clock.state,'unavailable');assert.deepEqual(readFileSync(f.worldPath),bytes);
  platform=f.platform(null,false,review);ref={current:null};opened=await openExistingMigratedPreview({platform,activeRef:ref,targetMode:'clock',inspectAll:platform.inspectAll});assert.equal(opened.status,'open');
  state=opened.model;assert.deepEqual(f.record(),saved);assert.deepEqual(state.passages,passages);assert.deepEqual(state.journal,journal);assert.deepEqual(state.view.dailyActivity,daily);check();platform.close();assert.equal(f.creates(),1);
  console.log('NATURAL15_CHARISMA_SQLITE '+JSON.stringify({charisma,outcome:receipt.outcome,rollback:true,coldReopen:true,completeGenesis:false}));
 }
});

 // Pending integration of the contextual response in the existing Clock.
 test('natural 15 V10 native Empathy cue, scoped response and exact SQLite recovery',async t=>{
  const {freshNaturalValues}=await import('../tools/natural_attributes_v10.mjs');
  const {validEmpathyObservationReceipt}=await import('../tools/natural15_empathy_observation.mjs');
  const {validEmpathyResponseReceipt,followsEmpathyCue}=await import('../tools/natural15_empathy_response_receipt.mjs');
  for(const empathy of [1,5]){
   const f=setup(t,false),features=createSkeletonFeatureReview({definition,catalog,policy,healthPolicy,encounterDefinition},digest);
   const values={...freshNaturalValues(),empathy};
   const naturalBalanceReview={version:10,policy_id:'NATURAL-15-REVIEW',initial_values:values,npc_values:freshNaturalValues(),controlled_strike_min:{quick_agility:4,heavy_balance:4},hp_recovery_periods_ms:[0,...Array(20).fill(60000)]};
   const healthReview={...features.healthReview,policy:{...features.healthReview.policy,version:'H1-natural15-physical-review-v1'},subjects:features.healthReview.subjects.map(s=>({...s,current_hp:24,max_hp:24}))};
   const encounterReview={...load('../data/combat/m3_tactical_native_fixture.review.json'),version:'m3-tactical-durability-native-fixture-v1'};
   const review=normalizeClockFeatureReview({...features,healthReview,naturalBalanceReview,encounterReview,empathyReview:'cue-v1'});
   let platform=f.platform(null,false,review),ref={current:null};
   let opened=await openFreshMigratedPreview({platform,activeRef:ref,profile,inspectAll:platform.inspectAll});assert.equal(opened.status,'open');
   let state=opened.model,game=ref.current.session;
   const root=()=>JSON.parse(f.record().bytes),epoch=root().world.epoch_id;
   const available=row=>state.view.choices.some(c=>c.id===row+'-'+state.view.revision);
   const check=()=>{assert.equal(root().world.epoch_id,epoch);assert.equal(root().world.empathy_review,'cue-v1');assert.deepEqual(root().world.natural_balance.policy.initial_values,values);assert.ok(state.journal&&state.view.dailyActivity&&state.view.financeHistory&&state.view.practice);assert.equal(state.view.dailyActivity.total.recorded_ms,root().receipts.reduce((n,x)=>n+x.receipt.end_ms-x.receipt.start_ms,0));};
   const act=async(row,fault=false)=>{const rev=state.view.revision,c=state.view.choices.find(x=>x.id===row+'-'+rev);assert.ok(c,'missing '+row);const before=f.record();game.select(c.id);assert.deepEqual(f.record(),before);
    if(fault){const db=new DatabaseSync(f.worldPath);try{db.exec("CREATE TRIGGER empathy_fail BEFORE UPDATE ON preview_record BEGIN SELECT RAISE(ABORT,'injected rollback'); END");}finally{db.close();}}
    state=await game.continue();if(fault){assert.equal(state.pending,true);assert.deepEqual(f.record(),before);const db=new DatabaseSync(f.worldPath);try{db.exec('DROP TRIGGER empathy_fail');}finally{db.close();}state=await game.refresh();}
    assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,rev+1);check();return root().receipts.at(-1).receipt;};
   assert.ok(!available('ASK_IF_NEEDS_SPACE'));
   for(let i=0;i<6;i++)await act('REST_HOME');
   for(const target of ['LOC-0002','LOC-0003']){for(let i=0;i<20&&root().world.player.location_id!==target;i++)await act(root().world.player.transit?'RESUME':'TRAVEL');assert.equal(root().world.player.location_id,target);}
   assert.equal((await act('LOOK')).observed_facts.length,1);assert.ok(!available('ASK_IF_NEEDS_SPACE'));
   assert.equal((await act('GREET')).outcome,'completed');
   const cue=await act('LOOK',true);
   assert.ok(validEmpathyObservationReceipt(cue,epoch));assert.equal(cue.observed_facts.length,2);assert.equal(cue.observed_facts[1].text,'They step back and pause.');
   assert.ok(state.passages.at(-1).text.includes('They step back and pause.'));
   assert.equal(available('ASK_IF_NEEDS_SPACE'),empathy===5);assert.ok(available('TALK'));
   // Persist the cue before its optional response: opening cannot consume it.
   const cueRecord=f.record(),cuePassages=state.passages,cueChoices=state.view.choices;
   platform.close();platform=f.platform(null,false,review);ref={current:null};opened=await openExistingMigratedPreview({platform,activeRef:ref,targetMode:'clock',inspectAll:platform.inspectAll});
   assert.equal(opened.status,'open');state=opened.model;game=ref.current.session;
   assert.deepEqual(f.record(),cueRecord);assert.deepEqual(state.passages,cuePassages);assert.deepEqual(state.view.choices,cueChoices);check();
   const social=state.view.dailyActivity.total.social_ms,accepted=state.view.activity.accepted_conversations;
   let outcome='not-offered';
   if(empathy===5){
    const receipt=await act('ASK_IF_NEEDS_SPACE',true);
    assert.ok(validEmpathyResponseReceipt(receipt,epoch));assert.ok(followsEmpathyCue(receipt,cue,epoch));assert.equal(receipt.outcome,'completed');
    assert.equal(receipt.visible_counterparty_response.text,'A moment, please.');
    assert.ok(state.passages.at(-1).text.includes(receipt.visible_counterparty_response.text));
    assert.equal(state.view.dailyActivity.total.social_ms-social,receipt.end_ms-receipt.start_ms);outcome=receipt.outcome;
   }else{
    assert.equal((await act('LOOK')).observed_facts.length,1);
    assert.equal(state.view.dailyActivity.total.social_ms,social);
   }
   assert.equal(state.view.activity.accepted_conversations,accepted);assert.ok(!available('ASK_IF_NEEDS_SPACE'));
   assert.equal(root().receipts.filter(x=>x.receipt.source_row_id==='ASK_IF_NEEDS_SPACE').length,empathy===5?1:0);
   const saved=f.record(),passages=state.passages,journal=state.journal,daily=state.view.dailyActivity;platform.close();
   const bytes=readFileSync(f.worldPath),{empathyReview:removed,...without}=review;
   const wrong=f.platform(null,false,normalizeClockFeatureReview(without));assert.equal(wrong.inspectAll().clock.state,'unavailable');assert.deepEqual(readFileSync(f.worldPath),bytes);
   platform=f.platform(null,false,review);ref={current:null};opened=await openExistingMigratedPreview({platform,activeRef:ref,targetMode:'clock',inspectAll:platform.inspectAll});assert.equal(opened.status,'open');
   state=opened.model;assert.deepEqual(f.record(),saved);assert.deepEqual(state.passages,passages);assert.deepEqual(state.journal,journal);assert.deepEqual(state.view.dailyActivity,daily);check();platform.close();assert.equal(f.creates(),1);
   console.log('NATURAL15_EMPATHY_SQLITE '+JSON.stringify({empathy,cueObserved:true,optionalResponse:empathy===5,outcome,rollback:true,cueColdReopen:true,coldReopen:true,completeGenesis:false}));
  }
 });
