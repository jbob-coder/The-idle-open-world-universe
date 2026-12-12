// GS-QUEST-001 independent contract review. This executes ordinary conversation
// behavior, NOT an appointment engine, admission, or native app test.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {toTick} from './world_calendar.mjs';
import {conversationWindow,resolveM1aConversation,replayM1aConversation} from './m1a_conversation.mjs';
test('appointment proposal must account for actual aligned conversation and NPC work',()=>{
 const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic_agefree.review.json',import.meta.url),'utf8'));
 const open=toTick(fixture.opening_civil),start=open+60000,end=open+120000;
 const npc={opening_ms:open,actor_id:fixture.actor.id,world_id:'M1A-FIX',epoch_id:'QUEST-REVIEW',location_id:fixture.actor.initial_location_id,condition:fixture.actor.condition,goals:fixture.actor.goals,allocations:[]};
 const prior={world_id:npc.world_id,epoch_id:npc.epoch_id,recipient_id:npc.actor_id,visitor:'LOBBY-VISITOR',heard_action:'greeting',acquired_ms:open};
 const examples=[];
 for(const [name,at,work] of [['exact opening',start,false],['one ms before opening',start-1,false],['last timely start',end-10000,false],['one ms after last timely start',end-9999,false],['end minus 5000',end-5000,false],['deadline itself',end,false],['working at valid window',start,true]]){
  const w=conversationWindow(open,at),result=resolveM1aConversation(npc,at,w.end,prior,work);
  const actualReplay=replayM1aConversation({...npc,allocations:work?[{start_ms:w.begin,end_ms:w.end}]:[]},at,w.end,prior);
  assert.deepEqual(result,actualReplay,name);
  examples.push({requestOffset:at-open,occupancyStart:w.begin-open,resolution:w.end-open,outcome:result.outcome});
 }
 assert.equal(examples[0].outcome,'completed');
 assert.equal(examples[1].occupancyStart,60000);
 assert.equal(examples[2].resolution,115000);
 assert.equal(examples[3].resolution,120000);
 assert.equal(examples[4].resolution,120000);
 assert.equal(examples[5].resolution,125000);
 assert.equal(examples[6].outcome,'refused');
 for(const bad of [{...prior,epoch_id:'OTHER'},{...prior,recipient_id:'OTHER'},{...prior,acquired_ms:start+1}])assert.throws(()=>resolveM1aConversation(npc,start,start+5000,bad,false));
 // Ordinary conversation can succeed even at/after a proposed deadline; the
 // future quest-specific action must enforce its own versioned deadline policy.
});
