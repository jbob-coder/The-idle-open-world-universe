// Review only: exact cache policy, synthetic counted transition. No gameplay or timing claim.
// GODSEED_CACHE_SOURCE=/absolute/path/to/pinned/helper node --test this-file.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const bytes=readFileSync(process.env.GODSEED_CACHE_SOURCE);
assert.equal(createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex'),'ff3a9de78e35d6cebc31c6b8751cbbb5e85e970c');
const url=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const stub=url(`let calls=0;export const count=()=>calls;export const reset=()=>calls=0;
export function stageNpcClockWindows(s,{start_ms,end_ms}){calls++;if(s.at!==start_ms||end_ms<=start_ms)throw Error('invalid interval');return {...s,at:end_ms,index:s.index+1};}`);
const counters=await import(stub);
const source=bytes.toString('utf8');
function exactly(s,from,to){assert.equal(s.split(from).length-1,1,'changed review anchor');return s.replace(from,to);}
const linked=exactly(source,"'./m1a_npc_clock_windows.mjs'",JSON.stringify(stub));
const before=`  if(prior){chars-=prior.size;entries.delete(key);}
  while(entries.size>=maxEntries||chars+size>maxChars){
   const first=entries.keys().next().value,old=entries.get(first);
   chars-=old.size;entries.delete(first);
  }`;
// Candidate admission only, not installed in runtime. Keep existing earlier entries on saturation.
const after=`  const replaced=prior?.size??0;
  if((!prior&&entries.size>=maxEntries)||chars-replaced+size>maxChars)return result;
  if(prior){chars-=prior.size;entries.delete(key);}`;
const original=(await import(url(linked))).createHistoricalNpcClockReplay;
const prefix=(await import(url(exactly(linked,before,after)))).createHistoricalNpcClockReplay;
const interval=i=>({start_ms:i*60000,end_ms:(i+1)*60000});
function scan(stage,n,branch='a',payload=''){let s={at:0,index:0,branch,payload};for(let i=0;i<n;i++)s=stage(s,interval(i));return s;}
function measure(factory,n,opts={},payload=''){const replay=factory(opts);counters.reset();const cold=scan(replay,n,'a',payload);const coldCalls=counters.count();counters.reset();const warm=scan(replay,n,'a',payload);assert.deepEqual(cold,warm);return {cold:coldCalls,warm:counters.count(),head:warm};}
test('16 entries fit; 17 sequential entries evict the entire warm scan',()=>{for(const [n,warm] of [[16,0],[17,17],[32,32]]){const a=measure(original,n);assert.equal(a.cold,n);assert.equal(a.warm,warm);console.log('LRU',n,'cold',a.cold,'warm',a.warm);}});
test('bounded prefix proposal avoids entry-cap scan pollution',()=>{for(const n of [16,17,32]){const a=measure(original,n),b=measure(prefix,n);assert.equal(b.cold,n);assert.equal(b.warm,Math.max(0,n-16));assert.deepEqual(a.head,b.head);console.log('PREFIX',n,'cold',b.cold,'warm',b.warm);}});
test('byte cap also causes repeated LRU misses; prefix retains fitting entries',()=>{const a=measure(original,8,{maxChars:1800},'x'.repeat(256)),b=measure(prefix,8,{maxChars:1800},'x'.repeat(256));assert.equal(a.warm,8);assert.ok(b.warm<8&&b.warm>0);assert.deepEqual(a.head,b.head);console.log('BYTE_CAP',a.warm,b.warm);});
test('divergent input, returned mutation, denied transition and disabled budgets retain parity',()=>{for(const factory of [original,prefix]){const f=factory({maxEntries:1});const a=scan(f,1);a.branch='mutated';assert.equal(scan(f,1).branch,'a');assert.equal(scan(f,1,'b').branch,'b');assert.equal(scan(f,1).branch,'a');assert.throws(()=>f({at:1},interval(0)),/invalid interval/);assert.equal(scan(f,1).index,1);const d=measure(factory,3,{maxEntries:0});assert.equal(d.warm,3);}});
