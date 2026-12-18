// Meets the mobile content/choice boundary through a real session and both SQLite adapters.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openDurableWorldStore} from './durable_world_store.mjs';
import {openSegmentedWorldStore} from './world_journal_segments.mjs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createM1aPlayerSession} from './m1a_player_session.mjs';
import {introductionPages,nextIntroduction,startIntroduction,storyOpening} from '../mobile/b2_introduction.mjs';
import {novelPassage,OPENING} from '../mobile/b2_novel.mjs';
import {chronicleAction,stageChronicleAction} from '../mobile/chronicle_actions.mjs';

const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const identity={world_id:'M1A-FIX',seed:NPC_CLOCK_FIXTURE_SEED};
const opts={identity,recordFormat:'m1a-demo-gateway-v1',segmentSize:2};

for(const [name,open] of [['durable',openDurableWorldStore],['segmented',openSegmentedWorldStore]]){
 test(name+' saves preserve the B2 opening-to-Chronicle flow and complete the objective once',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'godseed-b2-opening-'));
  const path=join(dir,'world.sqlite');
  const profile={background:'machinery'};
  let store,gateway,session,n=0;
  const bind=()=>{
   gateway=createM1aDemoGateway({store,fixture,routeCatalog,npcClock:true,seed:identity.seed});
   session=createM1aPlayerSession({gateway,newCommandId:()=> 'INTRO-'+(++n),renderPassage:novelPassage,clockObjectives:true});
  };
  const reopen=async()=>{
   const before=store.read();
   store.close();store=null;store=open(path,opts);bind();
   const state=await session.refresh();
   assert.equal(store.read(),before);
   return state;
  };
  const act=async(row,key)=>{
   const before=session.state(),bytes=store.read();
   const choice=key?chronicleAction(before,key):before.view.choices.find(c=>c.id.startsWith(row+'-'));
   assert.ok(choice?.id.startsWith(row+'-'),row+' must be currently available');
   if(key)assert.equal(stageChronicleAction(session,key,choice.id)?.selected,choice.id);
   else session.select(choice.id);
   assert.equal(store.read(),bytes);
   assert.equal(session.state().view.revision,before.view.revision);
   const after=await session.continue();
   assert.equal(after.view.revision,before.view.revision+1);
   return after;
  };
  try{
   store=open(path,{...opts,mode:'create'});bind();
   let state=await session.refresh(),page=startIntroduction('clock',profile,state);
   const start=store.read(),activity=state.view.activity;
   assert.equal(page,0);
   assert.equal(introductionPages(profile.background)[page].id,'background.machinery.v2');
   page=nextIntroduction(page,0,profile.background);
   assert.equal(nextIntroduction(page,0,profile.background),1);
   assert.equal(introductionPages(profile.background)[page].id,'location.b2.v2');
   assert.equal(nextIntroduction(page,1,profile.background),null);
   assert.equal(storyOpening(true),null);
   assert.equal(store.read(),start);
   assert.deepEqual(session.state().view.activity,activity);
   assert.equal((await gateway.readFrame()).receipts.length,0);
   await act('TRAVEL','exploration');
   for(const row of ['RESUME','TRAVEL','RESUME','RESUME'])await act(row);
   assert.equal(session.state().journal.observationObjective.status,'available');
   for(const row of ['RETURN','RESUME','RESUME','RETURN','RESUME'])await act(row);
   state=await reopen();
   assert.equal(state.view.location,'Apartment B2');
   assert.equal(startIntroduction('clock',profile,state),null);
   assert.equal(storyOpening(false),OPENING);
   for(const row of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME','LOOK'])await act(row,'observation');
   const objective=session.state().journal.observationObjective;
   assert.equal(objective.status,'completed');
   assert.ok(objective.evidence_id);
   assert.equal((await gateway.readFrame()).receipts.filter(x=>x.source_row_id==='LOOK').length,1);
   state=await reopen();
   assert.deepEqual(state.journal.observationObjective,objective);
   assert.equal(chronicleAction(state,'observation'),null);
  }finally{store?.close();rmSync(dir,{recursive:true,force:true});}
 });
}
