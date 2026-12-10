// Independent PR #318 native diagnostic review. Node >=22, disposable files only.
// Run from any directory: node --test check.mjs (set GODSEED_MENU_SOURCE to pinned file).
import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync, mkdtempSync, mkdirSync, existsSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const source=readFileSync(process.env.GODSEED_MENU_SOURCE??resolve('mobile/native_menu_inspection_candidate.mjs'));
assert.equal(createHash('sha1').update('blob '+source.length+'\0').update(source).digest('hex'),'6086b0be6274080b56e023f9b51e474448309acd');
const make=new Function('nativeInspectionFileInfo','openInspectionSnapshot','inspectTrustedV4MenuSlot','readLegacyKvSnapshot','resolveClockAdmissionEpoch',source.toString('utf8').replace(/^import .*;\n/gm,'').replace(/^export /gm,'')+'\nreturn createNativeMenuInspection;');
const denied=()=>{throw Error('unexpected fixture operation');};
// The file-info, slot/registry validation, retirement and settings ports below
// are explicit fixtures. Only SQLite lock operations and menu code are actual.
const factory=make((fileFor,p)=>({info:fileFor(p).info()}),denied,({db,assertExclusive})=>{assert.equal(db,null);assert.equal(assertExclusive(),true);return {state:'absent',profile:null};},denied,(db,{assertExclusive})=>{assert.equal(assertExclusive(),true);assert.equal(db.get('SELECT scope FROM host_lock WHERE singleton=1').scope,'godseed-preview-host-v1');return 'E1';});
function setup(t,fault='none'){
 const dir=mkdtempSync(join(tmpdir(),'gs318-native-')),lock=join(dir,'godseed-host-lock.db');mkdirSync(join(dir,'SQLite'));
 const handles=[],trace=[];let opens=0,authority=true,bootstrapped=false;
 const faultError=()=>{throw Error('PRIVATE-FIXTURE-ERROR');};
 const prepare=db=>{db.exec('BEGIN IMMEDIATE; CREATE TABLE host_lock(singleton INTEGER PRIMARY KEY,scope TEXT NOT NULL); INSERT INTO host_lock VALUES(1,\'godseed-preview-host-v1\'); COMMIT;');bootstrapped=true;if(fault==='bootstrap-after')faultError();};
 const menu=factory({sqlite:{defaultDatabaseDirectory:join(dir,'SQLite'),openDatabaseSync(name,opts,uri){assert.equal(name,'godseed-host-lock.db');assert.equal(uri,pathToFileURL(dir).href);assert.equal(opts.useNewConnection,true);opens++;const db=new DatabaseSync(lock),h={db,closed:false};handles.push(h);return {isInTransactionSync:()=>db.isTransaction,getFirstSync:(s,...p)=>db.prepare(s).get(...p)??null,execSync(s){trace.push(s);if(s==='ROLLBACK'&&fault==='rollback-before')faultError();db.exec(s);if(s==='ROLLBACK'&&fault==='rollback-after')faultError();},closeSync(){trace.push('close');if(fault==='close-before')faultError();db.close();h.closed=true;if(fault==='close-after')faultError();}};}},documentUri:pathToFileURL(dir).href,fileFor:p=>({info:()=>({exists:existsSync(p),uri:pathToFileURL(p).href})}),identityFor:m=>({name:m+'.db'}),assertLegacyRetired:()=>authority,prepareHostLock:prepare,platformState:()=> 'idle'});
 t.after(()=>{for(const h of handles)if(!h.closed){if(h.db.isTransaction)h.db.exec('ROLLBACK');h.db.close();h.closed=true;}rmSync(dir,{recursive:true,force:true});});
 const rivalCanAcquire=()=>{const db=new DatabaseSync(lock);try{db.exec('PRAGMA busy_timeout=0');try{db.exec('BEGIN IMMEDIATE');db.exec('ROLLBACK');return true;}catch(e){assert.match(String(e),/locked|busy/i);return false;}}finally{db.close();}};
 return {menu,lock,trace,handles,opens:()=>opens,bootstrapped:()=>bootstrapped,deny:()=>{authority=false;},rivalCanAcquire};
}
function unavailable(r){assert.deepEqual(r,{legacy:{state:'unavailable',profile:null},clock:{state:'unavailable',profile:null}});}
function diagnostic(f,primary,cleanup,outcome){assert.deepEqual(f.menu.diagnostic(),{primary,cleanup,outcome});assert.ok(!JSON.stringify(f.menu.diagnostic()).includes('PRIVATE-FIXTURE-ERROR'));}
function quarantined(f){assert.equal(f.menu.state(),'quarantined');const count=f.opens();unavailable(f.menu.inspectAll());assert.equal(f.opens(),count);}
test('normal bootstrap and clean close permit independent real SQLite acquisition',t=>{const f=setup(t);assert.equal(f.menu.inspectAll().clock.state,'absent');diagnostic(f,null,null,'classified');assert.equal(f.menu.state(),'idle');assert.ok(f.handles[0].closed);assert.equal(f.rivalCanAcquire(),true);});
test('denied retirement performs zero real SQLite opens',t=>{const f=setup(t);f.deny();unavailable(f.menu.inspectAll());diagnostic(f,'scope','cleanup-authority','quarantined');quarantined(f);assert.equal(f.opens(),0);assert.equal(existsSync(f.lock),false);});
for(const [fault,stage,retainedTx,closed,rival] of [['rollback-before','lock-release',true,false,false],['rollback-after','lock-release',false,false,true],['close-before','lock-close',false,false,true],['close-after','lock-close',false,true,true]])test('real SQLite '+fault+' acknowledgement',t=>{const f=setup(t,fault);unavailable(f.menu.inspectAll());diagnostic(f,null,stage,'quarantined');quarantined(f);assert.equal(f.handles[0].closed,closed);if(!closed)assert.equal(f.handles[0].db.isTransaction,retainedTx);assert.equal(f.rivalCanAcquire(),rival);});
test('bootstrap committed before injected exception preserves file and quarantines',t=>{const f=setup(t,'bootstrap-after');unavailable(f.menu.inspectAll());diagnostic(f,'lock-bootstrap','retained-resource','quarantined');quarantined(f);assert.equal(f.bootstrapped(),true);assert.equal(f.handles[0].closed,false);assert.equal(f.handles[0].db.isTransaction,false);const db=new DatabaseSync(f.lock,{readOnly:true});try{assert.equal(db.prepare('SELECT scope FROM host_lock').get().scope,'godseed-preview-host-v1');}finally{db.close();}});

// 2026-12-10 decision and continuation prompt.
// Tested exact function source on Node22.16.0 / SQLite3.49.1: 7/7 passed,
// zero fail/skip/cancel/todo. Executed runner blob a0112418c18e56e346e80a878ad5911e783f8934.
// This appended record changes comments only, not executable code.
// Review: https://github.com/jbob-coder/The-idle-open-world-universe/pull/318#issuecomment-7595257474
// Quarantine is a caller state, not evidence of an actual retained SQLite lock.
// Pre-rollback failure retained the transaction; post-rollback and both close
// failures allowed a rival connection to acquire the lock. All prevented local
// repeat admission. Keep this distinction when reviewing recovery designs.
// Resume from exact current #318/P02 source, not historical test totals.
// Verify actual first guard on installed isolated Android and separately verify
// physical effects, caller state, resource ownership and observable stage.
// Preserve failed evidence; do not retry uncertain effects or weaken authority.
// If source changes, review and update this pin; supersede this decision with
// demonstrated evidence. No competing diagnostic implementation or duplicate CI.
// Scoped native review is not full app acceptance; slot/registry/scope/SDK
// fixtures remain injected. Do not claim actual Android cause or APK acceptance.
