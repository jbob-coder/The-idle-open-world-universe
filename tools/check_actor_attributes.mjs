import {ATTRIBUTE_CATALOG,ATTRIBUTE_STATE_VERSION,NATURAL_ATTRIBUTE_MAX,validAttributePolicy,validAttributeValues,initializeActorAttributes,validateActorAttributes} from './actor_attributes.mjs';
// Explicit synthetic fixture; these ranges are not GODSEED balance constants.
export function runAttributeChecks(){
 let count=0;
 const check=(v,label)=>{if(!v)throw Error(label);count++;};
 const denies=(fn,label)=>{let denied=false;try{fn();}catch{denied=true;}check(denied,label);};
 const ids=ATTRIBUTE_CATALOG.map(a=>a.id);
 const scope={world_id:'TEST-W',epoch_id:'TEST-E',actor_id:'TEST-P'};
 const npc={...scope,actor_id:'TEST-N'};
 const ranges=Object.fromEntries(ids.map(k=>[k,{min:2,max:10}]));
 const policy={id:'TEST-RANGES-v1',ranges};
 const open=(s=scope,p=policy,existing=null)=>initializeActorAttributes({scope:s,policy:p,existing});
 const clone=x=>JSON.parse(JSON.stringify(x));
 check(ids.length===28&&new Set(ids).size===28,'unique registry');
 check(['Physical','Mental','Social'].map(g=>ATTRIBUTE_CATALOG.filter(a=>a.group===g).length).join(',')==='10,10,8','groups');
 check(NATURAL_ATTRIBUTE_MAX===20,'natural ceiling');
 check(Object.isFrozen(ATTRIBUTE_CATALOG)&&ATTRIBUTE_CATALOG.every(Object.isFrozen),'immutable definitions');
 check(validAttributePolicy(policy),'explicit range policy');
 const before=JSON.stringify({scope,policy});
 const a=open(),b=open(npc);
 check(validateActorAttributes(a,scope,policy.id),'player initialization');
 check(validateActorAttributes(b,npc,policy.id),'NPC initialization');
 check(validAttributeValues(a.values)&&Object.keys(a.values).length===28,'complete player vector');
 check(validAttributeValues(b.values)&&Object.keys(b.values).length===28,'complete NPC vector');
 check(ids.every(k=>a.values[k]>=2&&a.values[k]<=10&&b.values[k]>=2&&b.values[k]<=10),'configured bounds');
 check(JSON.stringify(a)===JSON.stringify(open()),'deterministic');
 check(JSON.stringify(a.values)!==JSON.stringify(b.values),'identity variation for fixture');
 check(JSON.stringify({scope,policy})===before,'inputs unchanged');
 check(Object.isFrozen(a)&&Object.isFrozen(a.values),'immutable genesis');
 check(validateActorAttributes(clone(a),scope,policy.id),'JSON roundtrip');
 check(!validateActorAttributes(a,npc,policy.id),'foreign actor denied');
 check(!validateActorAttributes(a,{...scope,epoch_id:'TEST-E2'},policy.id),'foreign epoch denied');
 check(!validateActorAttributes(a,{...scope,world_id:'TEST-W2'},policy.id),'foreign world denied');
 check(!validateActorAttributes(a,scope,'OTHER-POLICY'),'wrong policy denied');
 check(!validateActorAttributes({...a,version:'unknown'},scope,policy.id),'wrong version denied');
 check(!validateActorAttributes({...a,age:18},scope,policy.id),'age rejected');
 check(!validateActorAttributes({...a,ability:1},scope,policy.id),'unrelated state rejected');
 check(!validateActorAttributes(null,scope,policy.id),'absent not zero');
 denies(()=>open(scope,policy,a),'existing never regenerated');
 denies(()=>initializeActorAttributes({scope,policy}),'explicit genesis required');
 denies(()=>open(scope,null),'no implicit policy');
 denies(()=>open({...scope,age:18}),'no age input');
 denies(()=>open({...scope,actor_id:'__proto__'}),'reserved identity');
 const first=ids[0];
 for(const n of [-1,21,1.5,'4',null,NaN,Infinity]){
  check(!validAttributeValues({...a.values,[first]:n}),'invalid value '+n);
 }
 const missing=clone(a.values);delete missing[first];
 check(!validAttributeValues(missing),'missing attribute denied');
 check(!validAttributeValues({...a.values,extra:5}),'unknown attribute denied');
 for(const r of [{min:9,max:3},{min:-1,max:2},{min:0,max:21},{min:1.5,max:2},{min:0,max:2,age:1}]){
  denies(()=>open(scope,{...policy,ranges:{...ranges,[first]:r}}),'invalid range');
 }
 const missingRange=clone(ranges);delete missingRange[first];
 denies(()=>open(scope,{...policy,ranges:missingRange}),'missing range');
 denies(()=>open(scope,{...policy,ranges:{...ranges,extra:{min:0,max:20}}}),'extra range');
 const getter={...a.values};Object.defineProperty(getter,first,{enumerable:true,get(){throw Error('getter invoked');}});
 check(!validAttributeValues(getter),'accessor denied without invocation');
 const fixed={id:'TEST-AUTHORED',ranges:Object.fromEntries(ids.map((k,i)=>[k,{min:i%2?20:0,max:i%2?20:0}]))};
 const c=open(npc,fixed);
 check(ids.every((k,i)=>c.values[k]===(i%2?20:0)),'authored endpoints including zero');
 check(validateActorAttributes(c,npc,fixed.id),'authored actor state valid');
 check(a.version===ATTRIBUTE_STATE_VERSION,'state version');
 return count;
}
const count=runAttributeChecks();
console.log('actor attribute checks: '+count);
