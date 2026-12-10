// 2026-12-10 — independent QA; native proof candidate b7bf027a, core b3dd1415.
// Existing P02 32602196: native_host_connections_candidate.mjs 95da876c,
// openPrivate opens before PRAGMA database_list; readonly_snapshot_candidate.mjs
// 272cd760 checks URI identity, not inode. New native proof verifies root/parent
// and SQLite child, not individual database leaves. This test characterizes
// a separate boundary, not an observed Android defect or a reason to delay
// startup alias repair. The private package reduces exposure substantially.
// Recommendation: before any real historical save adoption, decide whether to
// require native lstat of allowlisted database and sidecar leaves, reject links,
// nonregular types, wrong owner or nlink != 1, distinguish ENOENT from error,
// and retain existing post-open PRAGMA checks and exclusive lock. Do not assume
// lstat is atomic or weaken valid SQLite journal handling. No competing module.
// Self-prompt: review latest native proof adoption and actual Android gate first;
// revisit this hardening only with demonstrated scope/need and affected review.
// Node 22.16.0, SQLite 3.49.1 local disposable filesystem: 5/5 expected cases.
// This is native Node SQLite evidence, NOT Expo/Android or exact host execution.
// Review-only disposable Node SQLite filesystem characterization.
// Run: node --experimental-sqlite docs/qa/check_native_storage_leaf_review.mjs
// No Android, Expo, actual game saves, or runtime implementation changes.
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,mkdirSync,rmSync,symlinkSync,linkSync,existsSync,lstatSync,realpathSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const scratch=mkdtempSync(join(tmpdir(),'godseed-leaf-review-'));
const files=join(scratch,'files');mkdirSync(files);
const dbName='godseed-b2-clock-preview-v1.db';
const expected=join(files,dbName),other=join(scratch,'other.db');
let count=0;
const pass=name=>{count++;console.log('PASS '+name);};
const use=(p,fn)=>{const db=new DatabaseSync(p);try{return fn(db);}finally{db.close();}};
const initialize=p=>use(p,db=>db.exec('PRAGMA application_id=1196642354; CREATE TABLE sample(value INTEGER); INSERT INTO sample VALUES(1);'));
const nativePath=db=>db.prepare('PRAGMA database_list').get().file;
const value=p=>use(p,db=>db.prepare('SELECT value FROM sample').get().value);
// Candidate proof criterion only; not a production adapter. Missing is separate
// from unknown errors; no leaf is opened as SQLite for this observation.
function leafState(p){try{const s=lstatSync(p);return s.isFile()&&!s.isSymbolicLink()&&s.nlink===1?'single-regular':'deny';}catch(e){if(e.code==='ENOENT')return 'absent';throw e;}}
try{
 initialize(other);
 assert.equal(leafState(expected),'absent');assert.equal(existsSync(expected),false);pass('missing leaf does not create a file');
 initialize(expected);assert.equal(leafState(expected),'single-regular');assert.equal(use(expected,nativePath),expected);pass('ordinary database path agrees');
 rmSync(expected);symlinkSync(other,expected);
 assert.equal(existsSync(expected),true);assert.equal(leafState(expected),'deny');assert.equal(use(expected,nativePath),realpathSync(other));assert.equal(value(other),1);pass('symlink opens but PRAGMA identifies different file');
 rmSync(expected);linkSync(other,expected);
 assert.equal(leafState(expected),'deny');assert.equal(use(expected,nativePath),expected);assert.equal(lstatSync(expected).ino,lstatSync(other).ino);assert.equal(lstatSync(expected).dev,lstatSync(other).dev);
 use(expected,db=>{assert.equal(db.prepare('PRAGMA application_id').get().application_id,1196642354);db.exec('UPDATE sample SET value=2');});
 assert.equal(value(other),2);pass('hard link passes filename and application-id checks yet shares writes');
 rmSync(expected);const missing=join(scratch,'missing-target');symlinkSync(missing,expected);
 assert.equal(existsSync(expected),false);assert.equal(leafState(expected),'deny');assert.equal(existsSync(missing),false);pass('dangling symlink is not verified absence');
 console.log(`${count}/${count} filesystem characterization checks passed; SQLite ${use(other,db=>db.prepare('SELECT sqlite_version() AS version').get().version)}; not Android acceptance`);
}finally{rmSync(scratch,{recursive:true,force:true});}
