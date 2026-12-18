import test from 'node:test';
import assert from 'node:assert/strict';
import {INTRO_VERSION,introductionPages,startIntroduction,nextIntroduction} from './b2_introduction.mjs';
const ids=['machinery','hardship','family','healthcare','moving','custom'];
const initial={view:{revision:0,location:'Apartment B2'},passages:[],pending:false,busy:false};
test('six background-specific authored introductions have stable identities and common B2 context',()=>{
 const first=new Set();for(const id of ids){const p=introductionPages(id);assert.equal(p.length,2);assert.equal(p[0].id,'background.'+id+'.v2');assert.equal(p[1].id,'location.b2.v2');assert.match(p[1].text,/Apartment B2/);assert.ok(Object.isFrozen(p)&&p.every(Object.isFrozen));assert.deepEqual(p,introductionPages(id));first.add(p[0].text);}assert.equal(first.size,6);assert.equal(INTRO_VERSION,'b2-introduction-v2');
});
test('unknown or malformed background fails closed, no prototype lookup',()=>{
 for(const v of [undefined,null,[],['family'],{},'__proto__','constructor','unregistered'])assert.deepEqual(introductionPages(v),[]);
});
test('only the empty validated B2 clock preview may enter introduction',()=>{
 for(const background of ids)assert.equal(startIntroduction('clock',{background},initial),0);
 for(const s of [{...initial,busy:true},{...initial,pending:true},{...initial,view:{revision:1,location:'Apartment B2'}},{...initial,view:{revision:0,location:'Building lobby'}},{...initial,passages:[{}]},{...initial,passages:null},null])assert.equal(startIntroduction('clock',{background:'family'},s),null);
 assert.equal(startIntroduction('legacy',{background:'family'},initial),null);assert.equal(startIntroduction('clock',null,initial),null);
});
test('Continue advances one page only and final Continue exits, stale or invalid actions do not advance',()=>{
 assert.equal(nextIntroduction(0,0,'family'),1);assert.equal(nextIntroduction(1,0,'family'),1);assert.equal(nextIntroduction(1,1,'family'),null);assert.equal(nextIntroduction(null,1,'family'),null);assert.equal(nextIntroduction(0,0,'unknown'),0);assert.equal(nextIntroduction(-1,-1,'family'),-1);
});
test('reading and continuation leave original profile and world model byte-identical',()=>{
 const profile={background:'custom',custom:'Untrusted text',balance:100},s=structuredClone(initial),before=JSON.stringify({profile,s});let n=startIntroduction('clock',profile,s);assert.doesNotMatch(introductionPages(profile.background)[0].text,/Untrusted text|100/);n=nextIntroduction(n,n,profile.background);n=nextIntroduction(n,n,profile.background);assert.equal(n,null);assert.equal(JSON.stringify({profile,s}),before);
});
test('substantial background passages contain multiple paragraphs without imposing a custom history',()=>{
 for(const id of ids.filter(id=>id!=='custom')){
  const text=introductionPages(id)[0].text;
  assert.ok(text.split(/\s+/).length>=120,id);assert.equal(text.split('\n\n').length,3,id);
 }
 const common=introductionPages('family')[1].text;
 assert.ok(common.split(/\s+/).length>=120);assert.equal(common.split('\n\n').length,3);
 assert.ok(introductionPages('custom')[0].text.split(/\s+/).length<120);
});

test('story opens without repeating the apartment description after the authored introduction',async()=>{
 const intro=await import('./b2_introduction.mjs');
 const {OPENING}=await import('./b2_novel.mjs');
 assert.equal(typeof intro.storyOpening,'function','authored and legacy openings need an explicit handoff');
 assert.equal(intro.storyOpening(true),null);
 assert.equal(intro.storyOpening(false),OPENING);
});


test('opening refers to current Character and Journal routes, not removed phone UI',()=>{
 for(const id of ids){const text=introductionPages(id)[1].text;assert.match(text,/open Character/);assert.match(text,/Journal from the Menu/);assert.doesNotMatch(text,/\bphone\b/i);}
});
