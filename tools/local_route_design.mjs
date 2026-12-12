// Review-only structural geography. Never use these records as actor knowledge or access.
const LOCATION=/^LOC-[0-9]{4}$/;
const ROUTE=/^RTE-[0-9]{4}$/;
const fail=()=>{throw TypeError("invalid local route design")};
function record(o,keys){
  if(!o||![Object.prototype,null].includes(Object.getPrototypeOf(o)))fail();
  const d=Object.getOwnPropertyDescriptors(o);
  if(Reflect.ownKeys(d).length!==keys.length||!keys.every(k=>Object.hasOwn(d,k)&&d[k].enumerable&&Object.hasOwn(d[k],"value")))fail();
  return Object.fromEntries(keys.map(k=>[k,d[k].value]));
}
function dense(a,max){
  if(!Array.isArray(a)||a.length>max)fail();
  const d=Object.getOwnPropertyDescriptors(a);
  if(Reflect.ownKeys(d).length!==a.length+1)fail();
  return Array.from({length:a.length},(_,i)=>{if(!d[i]?.enumerable||!Object.hasOwn(d[i],"value"))fail();return d[i].value});
}
const label=x=>typeof x==="string"&&x.length>0&&x.length<=160&&x.trim()===x;
const ident=(x,re)=>typeof x==="string"&&re.test(x);
export function compileLocalRouteDesign(catalog){
  const c=record(catalog,["version","status","source_blob","locations","routes"]);
  if(c.version!=="local-route-design-v1"||c.status!=="review_only"||typeof c.source_blob!=="string"||!/^[a-f0-9]{40}$/.test(c.source_blob))fail();
  const locations=new Map(),routes=new Map(),adjacent=new Map(),pairs=new Set();
  for(const raw of dense(c.locations,1000)){
    const l=record(raw,["id","name","area","kind"]);
    if(!ident(l.id,LOCATION)||locations.has(l.id)||!label(l.name)||(l.area!==null&&!label(l.area))||!["anchor","dwelling"].includes(l.kind))fail();
    locations.set(l.id,Object.freeze(l));adjacent.set(l.id,[]);
  }
  for(const raw of dense(c.routes,4000)){
    const r=record(raw,["id","from","to","distance_m","modes","direction","access"]);
    if(!ident(r.id,ROUTE)||routes.has(r.id)||!locations.has(r.from)||!locations.has(r.to)||r.from===r.to||
       !Number.isSafeInteger(r.distance_m)||r.distance_m<=0||r.distance_m>1000000||r.direction!=="both"||r.access!=="unresolved")fail();
    const modes=dense(r.modes,3);
    if(!modes.includes("walk")||new Set(modes).size!==modes.length||modes.some(m=>!["walk","stairs","road_vehicle"].includes(m))||(modes.includes("stairs")&&modes.includes("road_vehicle")))fail();
    const pair=[r.from,r.to].sort().join("/");
    if(pairs.has(pair))fail();pairs.add(pair);
    const item=Object.freeze({...r,modes:Object.freeze(modes)});
    routes.set(r.id,item);
    for(const [from,to] of [[r.from,r.to],[r.to,r.from]])adjacent.get(from).push(Object.freeze({route_id:r.id,from,to,distance_m:r.distance_m,requires_stairs:modes.includes("stairs"),road_vehicle_design:modes.includes("road_vehicle"),access:"unresolved"}));
  }
  if(!locations.size)fail();
  const seen=new Set(),queue=[locations.keys().next().value];
  while(queue.length){const here=queue.pop();if(seen.has(here))continue;seen.add(here);for(const leg of adjacent.get(here))queue.push(leg.to)}
  if(seen.size!==locations.size)fail();
  return Object.freeze({version:c.version,source_blob:c.source_blob,location_count:locations.size,route_count:routes.size,
    location:id=>locations.get(id)??null,route:id=>routes.get(id)??null,
    // Structural candidates only; never a prepared choice or permission.
    designLegsFrom:id=>Object.freeze([...(adjacent.get(id)??[])]),
    // Distance in the authored graph under hypothetical full access, not an itinerary/admission.
    designDistance(from,to,mode="walk"){
      if(!locations.has(from)||!locations.has(to)||!["walk","road_vehicle"].includes(mode))return null;
      const remaining=new Set(locations.keys()),dist=new Map([[from,0]]);
      while(remaining.size){
        let best=null,n=Infinity;
        for(const id of remaining){const d=dist.get(id)??Infinity;if(d<n){best=id;n=d}}
        if(best===null)return null;if(best===to)return n;remaining.delete(best);
        for(const leg of adjacent.get(best)){
          if(mode==="road_vehicle"&&!leg.road_vehicle_design)continue;
          const next=n+leg.distance_m;if(next<(dist.get(leg.to)??Infinity))dist.set(leg.to,next);
        }
      }return null;
    }
  });
}
