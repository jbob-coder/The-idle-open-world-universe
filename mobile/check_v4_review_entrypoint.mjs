import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const app=readFileSync(new URL('./index.js',import.meta.url),'utf8');
test('isolated app admits only age-free V4 review creation and Continue',()=>{
 assert.doesNotMatch(app,/openNativePreview|profileFromDraft|profileForNewPreview|createM1aDemoGateway|createPendingActionJournal|Starting age|<CharacterCreation/);
 assert.match(app,/<AgeFreeCharacterCreation[^\n]*onProfile=\{chosen=>openReview\('create',chosen\)\}/);
 assert.ok(app.includes('onPress={()=>openReview(\'open\')}'));
 assert.ok(app.includes('const opened=reviewRef.current.open(mode,chosen)'));
 assert.ok(app.includes('sessionRef.current=opened.session'));
 assert.ok(app.includes("if(!first.view||first.pending||first.busy)throw Error('initial review view unavailable')"));
});
test('normal Menu closes the owned host before dropping the session; Exit requires idle',()=>{
 const body=app.slice(app.indexOf(' const showMenu=()=>'),app.indexOf(' const select=id=>'));
 assert.ok(body.indexOf('reviewRef.current.close()')>=0);
 assert.ok(body.indexOf('reviewRef.current.close()')<body.indexOf('sessionRef.current=null'));
 assert.ok(body.indexOf('sessionRef.current=null')<body.indexOf("setScreen('menu')"));
 assert.match(body,/catch\{[\s\S]*setError\([\s\S]*return;/);
 assert.ok(app.includes("reviewRef.current.state()==='idle')BackHandler.exitApp()"));
});
test('normal gameplay actions use only the admitted session and no stale blocked host',()=>{
 assert.ok(app.includes("if(lock.current||!sessionRef.current||reviewRef.current.state()!=='active')return;"));
 assert.ok(app.includes("const locked=busy||model?.busy||model?.pending||reviewState==='blocked'"));
 assert.ok(app.includes("if(!locked&&sessionRef.current&&reviewRef.current.state()==='active')"));
 assert.ok(app.includes("screen==='game'&&phoneScreen==='story'"));
 assert.ok(app.includes("onCompleteProfile={null}"));
});

test('actual synchronous Phone callbacks deny blocked, busy, stale or wrong-route hosts and catch selection failures',()=>{
 for(const [name,params,route,call] of [['chooseContact','id','threadline',['C']],['chooseObjective','kind,id','chronicle',['exploration','C']]]){
  const start=app.indexOf(' function '+name+'('+params+')'),end=app.indexOf('\n }',start);
  assert.ok(start>=0&&end>start);
  const source=app.slice(start,end+3);
  for(const config of [{locked:true},{localLock:true},{state:'blocked'},{state:'idle'},{route:'story'},{missing:true},{}, {fail:true}]){
   let stages=0,updates=0,closed=0,errors=0;
   const session={state:()=>({view:{revision:0}})};
   const stage=()=>{stages++;if(config.fail)throw Error('lost authority');return {selected:'C'};};
   const invoke=new Function('lock','locked','reviewRef','phoneScreen','sessionRef','stageContactAction','stageChronicleAction','setModel','dispatchPhone','reportActionFailure',source+';return '+name+';');
   const fn=invoke({current:!!config.localLock},!!config.locked,{current:{state:()=>config.state??'active'}},config.route??route,{current:config.missing?null:session},stage,stage,()=>updates++,()=>closed++,()=>errors++);
   fn(...call);
   const denied=config.locked||config.localLock||config.state&&config.state!=='active'||config.route&&config.route!==route||config.missing;
   assert.equal(stages,denied?0:1);
   assert.equal(updates,!denied&&!config.fail?1:0);
   assert.equal(closed,!denied&&!config.fail?1:0);
   assert.equal(errors,!denied&&config.fail?1:0);
  }
 }
});
