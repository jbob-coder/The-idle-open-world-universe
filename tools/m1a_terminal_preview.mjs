// Developer-only terminal policy: explicit clock mode, no implicit save migration.
import {NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {novelPassage} from '../mobile/b2_novel.mjs';
export function parseTerminalPreview(args){
 const usage='usage: [--npc-clock] [--smoke] [--save-create PATH | --save-open PATH | --segmented-create PATH | --segmented-open PATH]';
 if(!Array.isArray(args)||args.some(x=>typeof x!=='string'))throw Error(usage);
 const count=flag=>args.filter(x=>x===flag).length;
 if(count('--npc-clock')>1||count('--smoke')>1)throw Error(usage);
 const npcClock=count('--npc-clock')===1,smoke=count('--smoke')===1;
 const options=args.filter(x=>x!=='--npc-clock'&&x!=='--smoke');
 if(options.length!==0&&!(options.length===2&&['--save-create','--save-open','--segmented-create','--segmented-open'].includes(options[0])&&options[1]&&!options[1].startsWith('--')))throw Error(usage);
 if(smoke&&options[0]?.endsWith('-open'))throw Error('smoke requires a fresh world');
 return {npcClock,smoke,options,identity:{world_id:'M1A-FIX',seed:npcClock?NPC_CLOCK_FIXTURE_SEED:'M1A-FIXTURE-v1'}};
}
export function terminalPassage(segment,npcClock){
 return npcClock?novelPassage(segment):segment.text;
}
export async function runClockEncounterSmoke(player){
 const initial=await player.refresh();
 if(initial.view?.location.anchor_id!=='LOC-0001'||initial.view.actor_visible_revision!==0)throw Error('fresh B2 opening required');
 let s=initial,lines=[];
 for(const row of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME','LOOK','GREET']){
  const c=s.view.choices.find(x=>x.row_id===row);
  if(!c)throw Error('missing smoke choice: '+row);
  player.select(c.choice_id);
  const result=await player.continueSelection();
  if(result.status!=='committed')throw Error('smoke action not committed: '+row);
  lines.push(terminalPassage(result.segment,true));
  s=await player.refresh();
 }
 if(s.view.location.anchor_id!=='LOC-0003'||s.view.actor_visible_revision!==7||s.view.now_ms!==initial.view.now_ms+25000||
    !lines[5].includes('Someone else is present in the shared lobby.')||!lines[6].includes('Not right now'))throw Error('clock encounter smoke mismatch');
 return lines;
}
