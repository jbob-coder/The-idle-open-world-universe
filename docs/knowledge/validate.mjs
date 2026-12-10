// Development-only index validation; no network access or game-state mutation.
import {readFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,relative,isAbsolute} from 'node:path';
export function validateIndex(index,hasFile){
 const errors=[],check=(v,m)=>{if(!v)errors.push(m);};
 const sha=s=>typeof s==='string'&&/^[0-9a-f]{40}$/.test(s);
 const id=s=>typeof s==='string'&&/^[A-Z][A-Z0-9-]+$/.test(s);
 const local=p=>typeof p==='string'&&p.length>0&&!p.includes('\\')&&!p.startsWith('/')&&p.split('/').every(x=>x!==''&&x!=='.'&&x!=='..');
 if(!index||typeof index!=='object')return ['missing index'];
 check(index.schema===1,'schema');
 check(index.repository==='jbob-coder/The-idle-open-world-universe','repository');
 check(sha(index.snapshot_base),'snapshot base');
 check(index.branches&&Object.values(index.branches).every(sha),'branch pins');
 for(const k of ['sources','records','work','evidence'])if(!Array.isArray(index[k]))errors.push('missing '+k);
 if(errors.length)return errors;
 const all=new Set();
 for(const item of [...index.sources,...index.records,...index.work,...index.evidence]){
  if(!item||!id(item.id)){errors.push('invalid ID');continue;}
  check(!all.has(item.id),'duplicate '+item.id);all.add(item.id);
 }
 const sourceIds=new Set(index.sources.map(s=>s?.id)),recordIds=new Set(index.records.map(s=>s?.id)),workIds=new Set(index.work.map(s=>s?.id));
 for(const s of index.sources)if(s){
  check(sha(s.commit)&&sha(s.blob),'invalid source pin '+s.id);
  check(local(s.path),'unsafe source path '+s.id);
  check(typeof s.kind==='string'&&s.kind.length>0&&typeof s.note==='string','source metadata '+s.id);
 }
 const paths=new Set();
 for(const r of index.records)if(r){
  check(['decision','audit'].includes(r.kind),'record kind '+r.id);
  check((r.kind==='decision'?/^KD-\d+$/:/^KA-\d+$/).test(r.id),'record ID '+r.id);
  check(['proposed','verified_observations','accepted','rejected','superseded','blocked'].includes(r.status),'record status '+r.id);
  const prefix=r.kind==='decision'?'decisions/':'audits/';
  const safe=local(r.path)&&r.path.startsWith(prefix+r.id+'-')&&r.path.endsWith('.md');
  check(safe&&hasFile(r.path),'record path '+r.id);
  check(!paths.has(r.path),'duplicate path '+r.path);paths.add(r.path);
  check(Array.isArray(r.sources)&&r.sources.every(x=>sourceIds.has(x)),'unknown record source '+r.id);
  check(Array.isArray(r.supersedes)&&r.supersedes.every(x=>x!==r.id&&recordIds.has(x)),'invalid supersession '+r.id);
 }
 for(const w of index.work)if(w){
  check(['blocked','preparation_only','ready','in_progress','verified','parked','superseded'].includes(w.status),'work status '+w.id);
  check(typeof w.next==='string'&&w.next.trim().length>0,'missing next action '+w.id);
  check((w.sources??[]).every(x=>sourceIds.has(x)),'unknown work source '+w.id);
  check((w.depends_on??[]).every(x=>x!==w.id&&workIds.has(x)),'unknown work dependency '+w.id);
 }
 function cycles(items,edges){
  const map=new Map(items.filter(Boolean).map(x=>[x.id,x])),visiting=new Set(),done=new Set();
  function visit(key){if(visiting.has(key))return true;if(done.has(key)||!map.has(key))return false;visiting.add(key);for(const x of edges(map.get(key))??[])if(visit(x))return true;visiting.delete(key);done.add(key);return false;}
  return [...map.keys()].some(visit);
 }
 check(!cycles(index.records,r=>r.supersedes),'cyclic supersession');
 check(!cycles(index.work,w=>w.depends_on),'cyclic dependency');
 for(const e of index.evidence)if(e){
  check(sha(e.commit)&&Number.isSafeInteger(e.run)&&e.run>0,'evidence pin '+e.id);
  check(['emulator_verified_review','native_verified_candidate','source_verified','physical_verified_review'].includes(e.scope),'evidence scope '+e.id);
  check(Array.isArray(e.limitations)&&e.limitations.length>0,'evidence limitations '+e.id);
  check(e.checks&&Object.values(e.checks).every(c=>Number.isSafeInteger(c.passed)&&Number.isSafeInteger(c.total)&&c.passed>=0&&c.total>=c.passed),'evidence counts '+e.id);
 }
 check(local(index.active_handoff)&&index.active_handoff.startsWith('handoffs/')&&hasFile(index.active_handoff),'missing active handoff');
 return errors;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const root=fileURLToPath(new URL('.',import.meta.url));
 const data=JSON.parse(readFileSync(resolve(root,'STATE.json'),'utf8'));
 const errors=validateIndex(data,p=>{const path=resolve(root,p),r=relative(root,path);return r!==''&&!r.startsWith('..')&&!isAbsolute(r)&&existsSync(path);});
 if(errors.length){console.error(errors.join('\n'));process.exitCode=1;}else console.log('Knowledge index structure valid; live refs and claims require separate verification.');
}
