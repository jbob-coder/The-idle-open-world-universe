// Pure, pre-authored onboarding controller. No world, save, clock or ability writes.
// Content and admitted ability IDs must be supplied by the reviewed caller.
export function createNarrativeIntro(definitions, admittedAbilityIds){
 const isId=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(v)&&!['__proto__','constructor','prototype'].includes(v);
 const isRecord=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
 const assert=(condition,message)=>{if(!condition)throw Error(message);};
 assert(Array.isArray(definitions)&&definitions.length>0,'Invalid scenes');
 assert(Array.isArray(admittedAbilityIds)&&admittedAbilityIds.every(isId),'Invalid ability catalog');
 const allowed=new Set(admittedAbilityIds),seen=new Set();
 const condition=(c,prior)=>{
  assert(c===undefined||isRecord(c)&&Object.entries(c).every(([k,values])=>prior.has(k)&&Array.isArray(values)&&values.length>0&&values.every(v=>typeof v==='string')),'Invalid scene condition');
  return c===undefined?{}:Object.fromEntries(Object.entries(c).map(([k,v])=>[k,[...v]]));
 };
 const scenes=definitions.map(s=>{
  assert(isRecord(s)&&isId(s.id)&&!seen.has(s.id)&&typeof s.passage==='string'&&s.passage.trim()&&['text','choice','ability'].includes(s.kind),'Invalid scene');
  const when=condition(s.when,seen), choices=s.kind==='text'?[]:s.choices;
  assert(Array.isArray(choices)&&(s.kind==='text'||choices.length>0),'Invalid choices');
  const ids=new Set();
  const options=choices.map(o=>{
   assert(isRecord(o)&&isId(o.id)&&!ids.has(o.id)&&typeof o.text==='string'&&o.text.trim(),'Invalid option');
   assert(s.kind!=='ability'||allowed.has(o.id),'Unadmitted ability');
   ids.add(o.id);return {id:o.id,text:o.text,when:condition(o.when,seen)};
  });
  seen.add(s.id);return {id:s.id,passage:s.passage,kind:s.kind,when,options};
 });
 const matches=(when,answers)=>Object.entries(when).every(([key,values])=>Object.hasOwn(answers,key)&&values.includes(answers[key]));
 const valid=(s,value,answers)=>s.kind==='text'?typeof value==='string'&&value===value.trim()&&value.length>0&&value.length<=2000&&!/[\u0000-\u001f\u007f]/.test(value):s.options.some(o=>o.id===value&&matches(o.when,answers));
 function normalize(input){
  assert(isRecord(input),'Invalid answers');
  const answers={},active=[];
  for(const s of scenes){
   if(!matches(s.when,answers))continue;
   active.push(s);
   if(Object.hasOwn(input,s.id)&&valid(s,input[s.id],answers))answers[s.id]=input[s.id];
  }
  return {answers,active};
 }
 function state(input,cursor){
  const {answers,active}=normalize(input);
  assert(Number.isInteger(cursor)&&cursor>=0&&cursor<=active.length,'Invalid cursor');
  const first=active.findIndex(s=>!Object.hasOwn(answers,s.id));
  assert(first<0||cursor<=first,'Unanswered scene');
  return Object.freeze({answers:Object.freeze(answers),cursor});
 }
 function read(d){
  assert(isRecord(d),'Invalid draft');
  return state(d.answers,d.cursor);
 }
 function current(d){
  const clean=read(d),{active}=normalize(clean.answers),s=active[clean.cursor];
  if(!s)return null;
  return {id:s.id,passage:s.passage,kind:s.kind,choices:s.options.filter(o=>matches(o.when,clean.answers)).map(o=>({id:o.id,text:o.text})),answer:clean.answers[s.id]??null};
 }
 function choose(d,value){
  const clean=read(d),{active}=normalize(clean.answers),s=active[clean.cursor];
  assert(s&&valid(s,value,clean.answers),'Invalid answer');
  const {answers,active:next}=normalize({...clean.answers,[s.id]:value});
  const index=next.findIndex(x=>x.id===s.id);
  return state(answers,index+1);
 }
 function back(d){const clean=read(d);return state(clean.answers,Math.max(0,clean.cursor-1));}
 function prepare(d){
  const clean=read(d),{active}=normalize(clean.answers);
  assert(clean.cursor===active.length&&active.every(s=>Object.hasOwn(clean.answers,s.id)),'Introduction incomplete');
  // Intent and biography only. The existing genesis authority must validate and
  // commit the actual world once; selecting an ability never grants it here.
  return Object.freeze({version:1,answers:clean.answers});
 }
 return Object.freeze({start:()=>state({},0),current,choose,back,prepare});
}
