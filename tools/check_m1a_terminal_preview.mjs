import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseTerminalPreview,terminalPassage,runClockEncounterSmoke} from './m1a_terminal_preview.mjs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createNarrativePlayerFlow} from './narrative_player_flow.mjs';
import {createAtomicMemoryStore} from './world_persistence_reference.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
test('default and legacy save options preserve fixture identity',()=>{
 for(const args of [[],['--smoke'],['--save-create','a.db'],['--save-open','a.db'],['--segmented-create','b.db'],['--segmented-open','b.db']]){
  const p=parseTerminalPreview(args);assert.equal(p.npcClock,false);assert.equal(p.identity.seed,'M1A-FIXTURE-v1');
 }
});
test('clock explicitly selects distinct identity for all store modes',()=>{
 for(const args of [[],['--smoke'],['--save-create','a.db'],['--save-open','a.db'],['--segmented-create','b.db'],['--segmented-open','b.db']]){
  const p=parseTerminalPreview(['--npc-clock',...args]);assert.equal(p.npcClock,true);assert.equal(p.identity.seed,NPC_CLOCK_FIXTURE_SEED);
 }
});
test('bad flags, duplicate flags and destructive or existing-save smoke combinations reject',()=>{
 for(const args of [['--npc-clock','--npc-clock'],['--smoke','--smoke'],['--reset'],['--save-create'],['--save-create','--bad'],['--npc-clock','--smoke','--save-open','a.db'],['--segmented-open','a.db','--smoke']])assert.throws(()=>parseTerminalPreview(args));
});
test('clock terminal smoke commits actual observation and greeting, reopens identical history',async()=>{
 const p=parseTerminalPreview(['--npc-clock','--smoke']),store=createAtomicMemoryStore();
 const make=()=>createM1aDemoGateway({store,fixture,routeCatalog,seed:p.identity.seed,npcClock:p.npcClock});
 let n=0;const flow=g=>createNarrativePlayerFlow({gateway:g,newCommandId:()=> 'CLI-'+(++n)});
 const g=make(),lines=await runClockEncounterSmoke(flow(g)),bytes=store.read();
 assert.equal(lines.length,7);assert.match(lines[5],/Someone else is present/);assert.match(lines[6],/Not right now/);
 const s=await flow(make()).refresh();assert.deepEqual(s.segments.map(x=>terminalPassage(x,true)),lines);assert.equal(store.read(),bytes);
 assert.ok(!/FIX-W|earned_minor|npc_clock/.test(lines.join(' ')));
 assert.throws(()=>createM1aDemoGateway({store,fixture,routeCatalog}),/invalid fixture checkpoint/);
 assert.equal(store.read(),bytes);
});
test('legacy passage rendering remains unchanged',()=>{assert.equal(terminalPassage({text:'original'},false),'original')});
