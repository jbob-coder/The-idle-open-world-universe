// Review-only: exact app handler execution with synthetic React state and session ports.
// Does not mount React Native, prove host authority, or test SQLite/Android.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('./index.js',import.meta.url),'utf8');
function extract(a,b){const start=source.indexOf(a),end=source.indexOf(b,start);assert.ok(start>=0&&end>start,'handler boundary changed');return source.slice(start,end);}
function fixture({phone='threadline',method=()=>({view:{revision:1},busy:false,pending:false,notice:null}),select=()=>({view:{revision:0},selected:'WAIT-0'}),stage=()=>null,initial=false}={}){
 const build=new Function('method','selectPort','stage','phone','initial',`
 let model={view:{revision:0},selected:'WAIT-0'},error=null,required=initial,busy=false,screen='menu',phoneScreen=phone,calls=[],summaries=0;
 const lock={current:false},recoveryRef={current:initial},activeMode={current:'clock'},profile=null;
 const setRecoveryRequired=v=>{required=v},setError=v=>{error=v},setBusy=v=>{busy=v},setModel=v=>{model=v},setPhoneScreen=v=>{phoneScreen=v},setScreen=v=>{screen=v};
 const updateSaveSummary=()=>{summaries++},readySummary=()=>({}),dispatchPhone=()=>{phoneScreen='story'};
 const stageContactAction=(...a)=>{calls.push('contact');return stage(...a)},stageChronicleAction=(...a)=>{calls.push('objective');return stage(...a)};
 const sessionRef={current:{continue:async()=>{calls.push('continue');return method('continue')},refresh:async()=>{calls.push('refresh');return method('refresh')},send:async()=>{calls.push('send');return method('send')},select:id=>{calls.push('select');return selectPort(id)},state:()=>model}};
 ${extract(' function requireRecovery(){',' async function openPreview(')}
 ${extract(' async function openPreview(',' const locked=')}
 ${extract(' const select=id=>',' const introPage=')}
 return {act,select,chooseContact,chooseObjective,openPreview,state:()=>({model,error,required,busy,screen,phoneScreen,calls:[...calls],summaries,latched:recoveryRef.current}),lock};`);
 return build(method,select,stage,phone,initial);
}
const clean=()=>({view:{revision:1},busy:false,pending:false,notice:null});
test('thrown operation requires explicit refresh and blocks every action',async()=>{const f=fixture({method:m=>{if(m==='continue')throw Error('lost ack');return clean()}});await f.act('continue');assert.equal(f.state().latched,true);assert.equal(f.state().required,true);assert.equal(f.state().model.view.revision,0);await f.act('continue');await f.act('send','M');f.select('WAIT-0');f.chooseContact('C');assert.deepEqual(f.state().calls,['continue']);await f.act('refresh');assert.equal(f.state().latched,false);assert.equal(f.state().error,null);assert.equal(f.state().model.view.revision,1);assert.deepEqual(f.state().calls,['continue','refresh']);});
test('rejected or incomplete refresh remains latched',async()=>{for(const result of [{...clean(),notice:'recovery failed'},{...clean(),pending:true},{...clean(),busy:true},{...clean(),view:null}]){const f=fixture({initial:true,method:()=>result});await f.act('refresh');assert.equal(f.state().latched,true);await f.act('continue');assert.deepEqual(f.state().calls,['refresh']);}const f=fixture({initial:true,method:()=>{throw Error('again')}});await f.act('refresh');assert.equal(f.state().required,true);assert.equal(f.state().busy,false);});
test('select exception is caught and recovery is required',()=>{const f=fixture({select:()=>{throw Error('projection')}});f.select('WAIT-0');assert.equal(f.state().latched,true);f.select('WAIT-0');assert.deepEqual(f.state().calls,['select']);});
test('phone contact and objective exceptions latch and refuse retry',()=>{for(const phone of ['threadline','chronicle']){const f=fixture({phone,stage:()=>{throw Error('projection')}});const call=()=>phone==='threadline'?f.chooseContact('C'):f.chooseObjective('exploration','T');call();assert.equal(f.state().latched,true);call();assert.equal(f.state().calls.length,1);}});
test('same-world resume remains reachable without touching storage; switching and creation denied',async()=>{const f=fixture({initial:true});await f.openPreview('open',false,'legacy');await f.openPreview('create',false,'clock');assert.equal(f.state().screen,'menu');await f.openPreview('open',false,'clock');assert.equal(f.state().screen,'game');assert.equal(f.state().phoneScreen,'story');assert.equal(f.state().latched,true);assert.deepEqual(f.state().calls,[]);});
test('normal selection, Continue and busy guard remain usable',async()=>{const f=fixture();f.select('WAIT-0');await f.act('continue');assert.equal(f.state().latched,false);assert.equal(f.state().model.view.revision,1);f.lock.current=true;await f.act('continue');f.select('WAIT-1');assert.deepEqual(f.state().calls,['select','continue']);});
test('app recovery gates cover story, phone, save admission, profile and refresh surfaces',()=>{assert.match(source,/const actionUnresolved=!!model\?\.pending\|\|recoveryRequired/);assert.match(source,/const locked=busy\|\|model\?\.busy\|\|actionUnresolved/);assert.match(source,/actionUnresolved\|\|!model\?\.view\?<Control label=\{actionUnresolved\?'Recover pending action'/);assert.match(source,/pending=\{actionUnresolved\}/);assert.match(source,/continueTarget\(saves,activeMode\.current,actionUnresolved\)/);assert.match(source,/canCreatePreview\(saves,mode,actionUnresolved\)/);assert.match(source,/function finishProfileCompletion\(\)\{\s*if\(lock\.current\|\|recoveryRef\.current/);assert.match(source,/function refreshSaves\(\)\{if\(!lock\.current&&!recoveryRef\.current\)/);});
