// Full-path review gate. Only disposable Node SQLite files and real game modules.
// Expo-shaped file/SQLite wrappers and isolated test retirement authority are NOT Android proof.
import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,mkdirSync,existsSync,openSync,closeSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {previewIdentity} from './preview_store.mjs';
import {createNativeHostConnections} from './native_host_connections_candidate.mjs';
import {createPlatformComposition} from './platform_composition_candidate.mjs';
import {openUnifiedPreviewHostCandidate,prepareHostLockCandidate,HOST_LOCK_FILENAME} from './unified_preview_host_candidate.mjs';
import {inspectTrustedV4MenuSlot} from './migrated_v4_slot_inspection_candidate.mjs';
import {legacyKvPort} from './legacy_kv_port_candidate.mjs';
import {newAgeFreeDraft,ageFreeProfileFromDraft,submitAgeFreeCreation} from './age_free_creation.mjs';
import {canCreatePreview,canOpenMigratedPreview,openFreshMigratedPreview,openExistingMigratedPreview} from './saved_previews.mjs';
const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const fixture=load('../data/npcs/m1a_synthetic.json'),freshFixture=load('../data/npcs/m1a_synthetic_agefree.review.json'),routeCatalog=load('../data/world/local_route_design.json');
const digest=b=>createHash('sha256').update(b).digest('hex');
const epoch='E-'+'a'.repeat(32),draft={...newAgeFreeDraft(),name:'Rowan',background:'family',allocation:{'0:0':6},alignment:'Undefined'},profile=ageFreeProfileFromDraft(draft);
function setup(t,withKv){
 const dir=mkdtempSync(join(tmpdir(),'gs-full-app-')),directory=join(dir,'SQLite'),kvPath=join(directory,'ExpoSQLiteStorage'),worldPath=join(dir,previewIdentity('clock').name),lockPath=join(dir,HOST_LOCK_FILENAME),handles=[];
 mkdirSync(directory);let owners=0,commands=0,creates=0;
 const dbOpen=(path,readOnly=false)=>{const db=new DatabaseSync(path,{readOnly});const h={db,closed:false};handles.push(h);const close=()=>{db.close();h.closed=true;};return {db,close,exec:s=>db.exec(s),get:(s,...p)=>db.prepare(s).get(...p)??null,run:(s,...p)=>db.prepare(s).run(...p),inTransaction:()=>db.isTransaction,execSync:s=>db.exec(s),getFirstSync:(s,...p)=>db.prepare(s).get(...p)??null,getAllSync:(s,...p)=>db.prepare(s).all(...p),runSync:(s,...p)=>db.prepare(s).run(...p),isInTransactionSync:()=>db.isTransaction,closeSync:close};};
 t.after(()=>{for(const h of handles.reverse()){if(h.closed)continue;if(h.db.isTransaction)h.db.exec('ROLLBACK');h.db.close();}rmSync(dir,{recursive:true,force:true});});
 // This fixture never instantiates a legacy gameplay writer. Not a production retirement mechanism.
 const retired=()=>true;
 const sqlite={defaultDatabaseDirectory:directory,openDatabaseSync(name,options,uri){assert.equal(options.useNewConnection,true);if(uri!==undefined)assert.equal(uri,pathToFileURL(dir).href);return dbOpen(join(uri===undefined?directory:dir,name));}};
 const prefs=value=>{const p=dbOpen(kvPath);try{p.run('INSERT INTO storage VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value','godseed-ui-preferences-v1',value);}finally{p.close();}};
 if(withKv){const p=dbOpen(kvPath);try{p.exec('PRAGMA user_version=1; CREATE TABLE storage(key TEXT PRIMARY KEY NOT NULL,value TEXT);');}finally{p.close();}prefs('before');}
 const inspectAll=()=>{const lock=dbOpen(lockPath);try{prepareHostLockCandidate(lock);lock.exec('BEGIN IMMEDIATE');const exclusive=()=>retired()&&lock.inTransaction();const readLegacyRaw=mode=>{assert.ok(existsSync(kvPath),'missing KV must not be opened');const raw=dbOpen(kvPath,true);try{return legacyKvPort(raw,{worldMode:mode,identity:previewIdentity(mode),expectedPath:kvPath,assertExclusive:exclusive}).readRaw();}finally{raw.close();}};
  return Object.fromEntries(['legacy','clock'].map(worldMode=>{const path=join(dir,previewIdentity(worldMode).name),db=existsSync(path)?dbOpen(path,true):null;try{db?.exec('PRAGMA query_only=ON');return [worldMode,inspectTrustedV4MenuSlot({lockDb:lock,db,worldMode,exists:existsSync,readLegacyRaw,assertExclusive:exclusive,digest,fixture,freshFixture,routeCatalog,legacyKvPath:kvPath})];}finally{db?.close();}}));
 }finally{if(lock.inTransaction())lock.exec('ROLLBACK');lock.close();}};
 const platform=()=>createPlatformComposition({sqlite,documentUri:pathToFileURL(dir).href,exists:existsSync,identityFor:previewIdentity,assertLegacyRetired:retired,prepareHostLock:prepareHostLockCandidate,openUnifiedHost:openUnifiedPreviewHostCandidate,makeOwner:()=> 'HOST-'+(++owners),makeCommandId:()=> 'M-'+(++commands),digest,fixture,freshFixture,routeCatalog,makeEpoch:()=>epoch,freshNative:opts=>createNativeHostConnections({...opts,createExclusive(path){assert.equal(path,worldPath);closeSync(openSync(path,'wx'));creates++;return true;}})});
 const record=()=>{const p=dbOpen(worldPath,true);try{return p.get('SELECT revision,bytes,digest FROM preview_record WHERE singleton=1');}finally{p.close();}};
 return {platform,inspectAll,record,prefs,kvPath,worldPath,creates:()=>creates,dir};
}
for(const withKv of [false,true])test('full native Clock admission, committed WAIT and cold Continue; SDK KV '+(withKv?'present':'absent'),async t=>{
 const f=setup(t,withKv),saves=f.inspectAll();assert.equal(saves.legacy.state,'absent');assert.equal(saves.clock.state,'absent');assert.equal(canCreatePreview(saves,'clock'),true);
 const platform=f.platform(),activeRef={current:null};
 const request=()=>submitAgeFreeCreation({profile,draft,operation:'create',mode:'clock',screen:'preview',busy:false,pending:false,canCreate:mode=>canCreatePreview(saves,mode),openFresh:p=>openFreshMigratedPreview({platform,activeRef,profile:p,inspectAll:f.inspectAll})});
 const opened=await request();assert.equal(opened.status,'open');assert.deepEqual(opened.profile,profile);assert.equal(opened.model.view.revision,0);assert.equal(opened.model.recoveryRequired,false);
 await assert.rejects(request);assert.equal(f.creates(),1);
 if(withKv)f.prefs('during');
 const game=activeRef.current.session,choice=opened.model.view.choices.find(c=>c.id==='WAIT-0');assert.ok(choice,'real WAIT choice required');const initial=JSON.parse(f.record().bytes);
 const selected=game.select(choice.id);assert.equal(selected.selected,choice.id);assert.equal(selected.pending,false);assert.deepEqual(JSON.parse(f.record().bytes),initial,'selection must not commit');const state=await game.continue();assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,1);
 const committed=f.record(),root=JSON.parse(committed.bytes);assert.equal(root.world.epoch_id,epoch);assert.equal(root.receipts.length,1);assert.equal(root.world.now_ms,initial.world.now_ms+5000,'WAIT must advance exactly five fictional seconds');assert.equal(root.receipts[0].choice_id,choice.id);assert.equal(root.receipts[0].receipt.source_row_id,'WAIT');assert.equal(root.receipts[0].receipt.start_ms,initial.world.now_ms);assert.equal(root.receipts[0].receipt.end_ms,root.world.now_ms);assert.equal(root.receipts[0].receipt.epoch_id,epoch);
 platform.close();assert.equal(platform.state(),'idle');assert.throws(()=>game.state());
 const cold=f.inspectAll();assert.equal(cold.clock.state,'ready');assert.equal(canOpenMigratedPreview(cold,'clock'),true);
 const next=f.platform(),ref={current:null};const reopened=await openExistingMigratedPreview({platform:next,activeRef:ref,targetMode:'clock',inspectAll:f.inspectAll});assert.equal(reopened.status,'open');assert.deepEqual(reopened.profile,profile);assert.equal(reopened.model.view.revision,1);assert.deepEqual(reopened.model.passages,state.passages);assert.deepEqual(f.record(),committed);next.close();assert.equal(f.creates(),1);
 assert.equal(existsSync(join(f.dir,previewIdentity('legacy').name)),false);assert.equal(existsSync(f.kvPath),withKv);
 if(withKv){const db=new DatabaseSync(f.kvPath,{readOnly:true});try{assert.equal(db.prepare('SELECT value FROM storage WHERE key=?').get('godseed-ui-preferences-v1').value,'during');}finally{db.close();}}
});
