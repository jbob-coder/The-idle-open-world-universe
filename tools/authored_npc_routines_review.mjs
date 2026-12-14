// Owner-directed review: authored routines, not autonomous life simulation.
// Pure lookup on existing fictional clock. No NPC scheduler, new writer,
// travel simulation, rewards, private address disclosure or runtime admission.
import {MAX_TICK,fromTick} from './world_calendar.mjs';
const DAY=86400000,HOUR=3600000;
const check=(v,m)=>{if(!v)throw Error(m)};
const exact=(x,keys)=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const label=x=>typeof x==='string'&&x.length>0&&x.length<=600&&x.trim()===x;
const npcId=x=>typeof x==='string'&&/^NPC-\d{4}$/.test(x);
const actId=x=>typeof x==='string'&&/^A[1-9][0-9]?$/.test(x);
function hash(text){let h=2166136261;for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);return h>>>0;}
export function compileAuthoredNpcRoutines(graph,catalog){
 check(graph&&typeof graph.location==='function'&&exact(catalog,['version','status','characters'])&&catalog.version==='npc-authored-routines-v1'&&catalog.status==='review_only'&&Array.isArray(catalog.characters)&&catalog.characters.length>0&&catalog.characters.length<=1000,'invalid routine catalog');
 const version=catalog.version,chars=new Map();
 for(const raw of catalog.characters){
  check(exact(raw,['id','name','background','personality','voice','activities','patterns'])&&npcId(raw.id)&&!chars.has(raw.id)&&[raw.name,raw.background,raw.personality,raw.voice].every(label)&&Array.isArray(raw.activities)&&raw.activities.length>=3&&raw.activities.length<=20&&Array.isArray(raw.patterns)&&raw.patterns.length>=2&&raw.patterns.length<=12,'invalid NPC profile');
  const acts=new Map();
  for(const a of raw.activities){
   check(exact(a,['id','location_id','label'])&&actId(a.id)&&!acts.has(a.id)&&label(a.label)&&graph.location(a.location_id)?.kind==='anchor','invalid public activity');
   acts.set(a.id,Object.freeze({...a}));
  }
  const seen=new Set(),patterns=raw.patterns.map(p=>{
   check(Array.isArray(p)&&p.length===3&&new Set(p).size===3&&p.every(a=>acts.has(a)),'invalid daily pattern');
   const k=p.join('/');check(!seen.has(k),'duplicate pattern');seen.add(k);return Object.freeze([...p]);
  });
  chars.set(raw.id,Object.freeze({profile:Object.freeze({id:raw.id,name:raw.name,background:raw.background,personality:raw.personality,voice:raw.voice}),acts,patterns:Object.freeze(patterns)}));
 }
 // Fixed blocks are presentation-oriented draft policy, not a movement simulation.
 // Every cycle uses every authored variant once, in a seed-dependent order.
 function routine(seed,actor,tick){
  check(typeof seed==='string'&&seed.length>0&&seed.length<=128&&npcId(actor)&&chars.has(actor)&&Number.isSafeInteger(tick)&&tick>=0&&tick<=MAX_TICK,'invalid routine scope');
  const c=chars.get(actor),day=Math.floor(tick/DAY),n=c.patterns.length,cycle=Math.floor(day/n),position=day%n;
  const prefix=JSON.stringify([version,seed,actor,cycle]);
  const order=Array.from({length:n},(_,i)=>i).sort((a,b)=>hash(prefix+':'+a)-hash(prefix+':'+b)||a-b);
  const variant=order[position],hour=fromTick(tick).hour,slot=hour<6||hour>=21?-1:hour<12?0:hour<17?1:2;
  const endHour=hour<6?6:hour<12?12:hour<17?17:hour<21?21:24;
  const next_ms=Math.min(MAX_TICK+1,day*DAY+endHour*HOUR);
  return Object.freeze({actor_id:actor,day,variant,slot,activity:slot===-1?null:c.acts.get(c.patterns[variant][slot]),next_ms});
 }
 // Internal schedule is not player knowledge and does not guarantee interaction.
 // Coordinator must additionally admit presence/access and respect committed
 // exceptions (encounter, injury, story commitment). No offstage simulation.
 return Object.freeze({count:chars.size,profile:actor=>chars.get(actor)?.profile??null,routine});
}
