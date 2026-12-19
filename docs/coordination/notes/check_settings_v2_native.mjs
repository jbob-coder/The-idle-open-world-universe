import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,mkdirSync,rmSync,readFileSync,writeFileSync,existsSync,statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const root=resolve(process.env.GODSEED_CHECKOUT??'.');
const pins={
 'ui_preferences_bootstrap_candidate.mjs':'aa57d5bd7c83ad07a02719386c0db8a5b5b04485',
 'ui_preferences_import_candidate.mjs':'027dddd6a6cf791c81e7837202a63cefcd8e069d',
 'player_preferences.mjs':'9570cd1c373b87f866eafb5974d4136dbf98b2de',
 'opening_guide.mjs':'8df1d5c5dc4a5fb72aa01df02a7ba026364f17c1',
 'streethop.mjs':'22caabd788a15224ef71e7a2a0317028856e3924'
};
for(const [file,sha] of Object.entries(pins)){
 const bytes=readFileSync(join(root,'mobile',file));
 assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),sha,file);
}
const load=name=>import(pathToFileURL(join(root,'mobile',name)).href);
const {createUiPreferencesBootstrap}=await load('ui_preferences_bootstrap_candidate.mjs');
const {UI_SETTINGS_DB,UI_PREF_KEY:PREF,UI_IMPORT_KEY:MARK}=await load('ui_preferences_import_candidate.mjs');
const {GUIDE_KEY:GUIDE}=await load('opening_guide.mjs');
const {readPrefs,changePrefs,DEFAULT_PREFS,readingStyle,readingColors}=await load('player_preferences.mjs');
// Reuse the existing bootstrap runner's native Node SQLite / Python read-only snapshot ports.
const pythonRead=`import sys,json,sqlite3,base64
x=json.load(sys.stdin)
db=sqlite3.connect(':memory:');db.deserialize(base64.b64decode(x['bytes']))
db.row_factory=sqlite3.Row
db.execute('PRAGMA query_only=ON');db.execute('PRAGMA trusted_schema=OFF')
print(json.dumps([dict(r) for r in db.execute(x['sql'],x['params'])]))
db.close()`;
function deserialize(bytes){let configured=false,closed=false;const query=(sql,...params)=>{assert.ok(configured&&!closed);const p=spawnSync('python3',['-c',pythonRead],{input:JSON.stringify({bytes:Buffer.from(bytes).toString('base64'),sql,params}),encoding:'utf8'});assert.equal(p.status,0,p.stderr);return JSON.parse(p.stdout);};return {execSync:sql=>{assert.equal(sql,'PRAGMA query_only=ON; PRAGMA trusted_schema=OFF');configured=true;},getFirstSync:(...a)=>query(...a)[0]??null,getAllSync:query,closeSync:()=>{closed=true;}};}
function setup(t){
 const dir=mkdtempSync(join(tmpdir(),'gs-ui-v2-')),directory=join(dir,'SQLite'),target=join(directory,UI_SETTINGS_DB),legacy=join(directory,'ExpoSQLiteStorage'),world=join(dir,'godseed-b2-clock-preview-v1.db');
 const handles=[];mkdirSync(directory);writeFileSync(world,'disposable opaque world sentinel');const worldBytes=readFileSync(world);
 const info=path=>({exists:existsSync(path),uri:pathToFileURL(path).href,...(existsSync(path)?{size:statSync(path).size}:{})});
 const fileFor=path=>({info:()=>info(path),bytesSync:()=>readFileSync(path),create:opts=>{assert.deepEqual(opts,{overwrite:false,intermediates:false});writeFileSync(path,'',{flag:'wx'});}});
 const directoryFor=path=>({info:()=>info(path),create:()=>mkdirSync(path)});
 const sqlite={defaultDatabaseDirectory:directory,deserializeDatabaseSync:deserialize,openDatabaseSync(name,opts){assert.equal(name,UI_SETTINGS_DB);assert.deepEqual(opts,{useNewConnection:true});const db=new DatabaseSync(join(directory,name)),h={db,closed:false};handles.push(h);return {execSync:s=>db.exec(s),getFirstSync:(s,...p)=>db.prepare(s).get(...p)??null,getAllSync:(s,...p)=>db.prepare(s).all(...p),runSync:(s,...p)=>db.prepare(s).run(...p),isInTransactionSync:()=>db.isTransaction,closeSync:()=>{db.close();h.closed=true;}};}};
 const options={sqlite,documentUri:pathToFileURL(dir).href+'/',fileFor,directoryFor,assertExclusive:()=>true,assertSourceAbsent:()=>!existsSync(legacy)};
 function existing(entries){const db=new DatabaseSync(legacy);db.exec('CREATE TABLE storage(key TEXT PRIMARY KEY NOT NULL,value TEXT); PRAGMA user_version=1');for(const [k,v] of entries)db.prepare('INSERT INTO storage VALUES(?,?)').run(k,v);db.close();}
 function read(key){const db=new DatabaseSync(target,{readOnly:true});try{return db.prepare('SELECT value FROM storage WHERE key=?').get(key)?.value??null;}finally{db.close();}}
 t.after(()=>{for(const h of handles)if(!h.closed){if(h.db.isTransaction)h.db.exec('ROLLBACK');h.db.close();}rmSync(dir,{recursive:true,force:true});});
 return {create:(overrides={})=>createUiPreferencesBootstrap({...options,...overrides}),fileFor,legacy,world,worldBytes,target,existing,read};
}
test('real SQLite: v1 snapshot import, passive normalization, explicit v2 update, normal reopen',t=>{
 const f=setup(t),old=JSON.stringify({version:1,textSize:24,alignment:'left',motion:false});
 f.existing([[PREF,old],[GUIDE,'dismissed'],['pending','opaque']]);const original=readFileSync(f.legacy);
 const ui=f.create();assert.equal(ui.prepare('snapshot'),true);assert.equal(ui.getItemSync(PREF),old);assert.equal(ui.getItemSync(GUIDE),'dismissed');
 const p=readPrefs(ui.getItemSync(PREF));assert.deepEqual(p,{version:2,textSize:24,alignment:'left',motion:false,spacing:'normal',theme:'dark'});assert.equal(f.read(PREF),old);
 const changed=changePrefs(p,{spacing:'wide',theme:'paper'}),raw=JSON.stringify(changed);ui.setItemSync(PREF,raw);assert.equal(ui.getItemSync(PREF),raw);assert.deepEqual(readingStyle(changed),{fontSize:24,lineHeight:44,textAlign:'left'});assert.equal(readingColors(changed).backgroundColor,'#f2efe7');ui.close();
 const reopened=f.create({fileFor:path=>{if(path===f.legacy)throw Error('completed import must not reread source');return f.fileFor(path);}});assert.equal(reopened.prepare('snapshot'),true);assert.deepEqual(readPrefs(reopened.getItemSync(PREF)),changed);assert.equal(reopened.getItemSync(GUIDE),'dismissed');assert.equal(f.read(MARK),'complete-v1');assert.equal(f.read('pending'),null);reopened.close();
 assert.deepEqual(readFileSync(f.legacy),original);assert.deepEqual(readFileSync(f.world),f.worldBytes);
});
test('real SQLite: fresh v2 preferences, invalid update inert, reset only preferences',t=>{
 const f=setup(t),ui=f.create();assert.equal(ui.prepare('absent'),true);assert.deepEqual(readPrefs(ui.getItemSync(PREF)),DEFAULT_PREFS);
 const changed=changePrefs(DEFAULT_PREFS,{textSize:22,spacing:'compact',theme:'light',alignment:'left'});ui.setItemSync(PREF,JSON.stringify(changed));ui.setItemSync(GUIDE,'dismissed');
 const prior=readFileSync(f.target);for(const invalid of [{...changed,theme:'neon'},{...changed,spacing:'none'},{...changed,world:1}])assert.throws(()=>ui.setItemSync(PREF,JSON.stringify(invalid)),/invalid UI setting/);assert.deepEqual(readFileSync(f.target),prior);assert.equal(ui.state(),'ready');
 ui.close();const reopened=f.create();assert.equal(reopened.prepare('absent'),true);assert.deepEqual(readPrefs(reopened.getItemSync(PREF)),changed);reopened.setItemSync(PREF,JSON.stringify(DEFAULT_PREFS));assert.equal(reopened.getItemSync(GUIDE),'dismissed');reopened.close();
 const final=f.create();assert.equal(final.prepare('absent'),true);assert.deepEqual(readPrefs(final.getItemSync(PREF)),DEFAULT_PREFS);final.close();assert.equal(existsSync(f.legacy),false);assert.deepEqual(readFileSync(f.world),f.worldBytes);
});
