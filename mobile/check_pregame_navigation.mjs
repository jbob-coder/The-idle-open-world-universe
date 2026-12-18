import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PRE_GAME_SCREENS,pregameBackTarget} from './pregame_navigation.mjs';
import {ageFreeStages} from './age_free_creation.mjs';
const source=readFileSync(new URL('./index.js',import.meta.url),'utf8');
const frame={screen:'preview',step:0,stageCount:ageFreeStages.length,origin:'menu',busy:false,localLock:false,recovery:false,retained:false,authority:'idle',development:false};
test('all pre-game destinations and creation steps are passive and contextual',()=>{
 for(const screen of ['settings','saves','clock-preview'])assert.deepEqual(pregameBackTarget({...frame,screen}),{screen:screen==='settings'?'menu':'settings',step:null});
 assert.deepEqual(pregameBackTarget(frame),{screen:'menu',step:null});
 for(let step=1;step<ageFreeStages.length;step++)assert.deepEqual(pregameBackTarget({...frame,step}),{screen:'preview',step:step-1});
 assert.deepEqual(pregameBackTarget({...frame,origin:'clock-preview',development:true}),{screen:'clock-preview',step:null});
 assert.deepEqual(pregameBackTarget({...frame,origin:'clock-preview'}),{screen:'menu',step:null});
 for(const step of [-1,ageFreeStages.length,0.5,null])assert.equal(pregameBackTarget({...frame,step}),null);
 for(const screen of ['menu','game','intro','other'])assert.equal(pregameBackTarget({...frame,screen}),null);
 for(const screen of PRE_GAME_SCREENS){
  for(const key of ['busy','localLock','recovery','retained'])assert.equal(pregameBackTarget({...frame,screen,[key]:true}),null);
  for(const authority of ['active','blocked','unknown',null])assert.equal(pregameBackTarget({...frame,screen,authority}),null);
 }
});
test('actual App handler returns only to presentation route or step, never closes a retained world',()=>{
 const start=source.indexOf('function pregameBack()'),end=source.indexOf(' const select=',start);assert.ok(start>=0&&end>start);
 const make=(screen,step,opts={})=>{
  const result={screen,step,writes:0};
  const lock={current:!!opts.localLock},actionRecovery={current:!!opts.recovery};
  const reviewRef={current:{retained:()=>!!opts.retained,state:()=>opts.authority??'idle'}};
  const deps={pregameBackTarget,screen,step,ageFreeStages,creationOrigin:opts.origin??'menu',locked:!!opts.busy,lock,actionRecovery,reviewRef,__DEV__:!!opts.development,setStep:n=>{result.step=n;result.writes++},setScreen:n=>{result.screen=n;result.writes++}};
  const run=new Function(...Object.keys(deps),source.slice(start,end)+'\nreturn pregameBack;')(...Object.values(deps));
  assert.equal(run(),true);return result;
 };
 assert.deepEqual(make('saves',0),{screen:'settings',step:0,writes:1});
 assert.deepEqual(make('settings',0),{screen:'menu',step:0,writes:1});
 assert.deepEqual(make('preview',2),{screen:'preview',step:1,writes:1});
 assert.deepEqual(make('preview',0,{origin:'clock-preview',development:true}),{screen:'clock-preview',step:0,writes:1});
 for(const opts of [{busy:true},{localLock:true},{recovery:true},{retained:true},{authority:'blocked'},{authority:'active'}])assert.deepEqual(make('preview',2,opts),{screen:'preview',step:2,writes:0});
});
test('visible and Android Back share the same handler and existing session operations stay separate',()=>{
 assert.ok(source.includes("BackHandler.addEventListener('hardwareBackPress',pregameBack)"));
 assert.ok(source.includes('[screen,step,creationOrigin,locked]'));
 assert.ok(source.includes('onBack={pregameBack} onSavedCharacters'));
 assert.ok(source.includes('step={step} setStep={setStep} onBack={pregameBack}'));
 assert.equal((source.match(/label="Back" disabled=\{busy\} onPress=\{pregameBack\}/g)||[]).length,2);
 assert.ok(source.includes('setCreationOrigin(screen);setError(null);setDraft(newAgeFreeDraft());'));
 assert.ok(source.includes("screen==='clock-preview'&&__DEV__!==true"));
 assert.ok(source.includes("onProfile={chosen=>openReview('create',chosen)}"));
 assert.ok(source.includes("label=\"Open saved character\" primary disabled={!canResume} onPress={()=>openReview('open')}"));
 assert.ok(source.includes("function exitMenu(){if(!lock.current&&!locked&&reviewRef.current.state()==='idle')"));
 assert.ok(source.includes("reviewRef.current.close();"));
});
