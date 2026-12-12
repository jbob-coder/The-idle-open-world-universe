import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolveNovelPassage,novelPassage} from './b2_novel.mjs';
import {clockContentVersion,m2Rows,drillRows,drillTechniques,encounterRows,echoFragmentRows,echoPracticeRows} from '../tools/b2_m2_receipt_contract.mjs';
import {economyRows} from '../tools/b2_economy_review.mjs';
import {messageRows,b2MessageText} from '../tools/b2_whisper.mjs';
import {trainingRows,BALANCE_PRACTICE_ROW,CONTROL_PRACTICE_ROW} from '../tools/b2_training.mjs';
import {MINUTE_WAIT_ROW,HOME_REST_ROW} from '../tools/b2_wait.mjs';
const base={world_id:'M1A-FIX',epoch_id:'REVIEW-NARRATIVE',actor_id:'FIX-P',start_ms:1000,end_ms:6000,outcome:'completed',visible_counterparty_response:null,observed_facts:[],own_effects:[],activity_view:null,resulting_public_head:{actor_visible_revision:1}};
const render=r=>resolveNovelPassage({text:'Committed factual fallback.',receipt_bytes:JSON.stringify(r)});
const receipt=(row,patch={})=>({...base,source_row_id:row,content_version:clockContentVersion(row),...patch});
const effect=(row,e,patch={})=>receipt(row,{own_effects:[e],...patch});
const fragment='M2-REVIEW-FRAGMENT-01';
const cases=[
 ...['TRAVEL','RETURN','RESUME'].map(r=>[r,effect(r,{kind:'arrival',location_label:'Upper-floor landing'},{end_ms:4000}),'arrival.landing',/reach the upper-floor landing/]),
 ...['TRAVEL','RETURN','RESUME'].map(r=>[r,effect(r,{kind:'travel_progress',traversed_mm:3000,remaining_mm:3000},{end_ms:4000,outcome:'interrupted'}),'progress.0',/not reached/]),
 ['LOOK',receipt('LOOK',{observed_facts:[{fact_id:'FACT-1',source_id:'FIX-W',as_of_ms:6000,text:'A person stands in the lobby.',certainty:'observed'}]}),'look.lobby',/You observe: “A person stands in the lobby.”/],
 ...[['GREET','greet'],['GREET_AGAIN','greet.again'],['TALK','talk'],['ASK_NAME','name'],['ASK_CONTACT','contact']].flatMap(([r,k])=>['completed','refused','failed_actual'].map(outcome=>[r,receipt(r,{outcome}),k+'.'+outcome,/^You /])),
 ['END_CONTACT',receipt('END_CONTACT'),'contact.withdraw',/withdraw your contact permission/],
 ...messageRows.map(r=>[r,receipt(r),'message.'+r,/No delivery or reply has been recorded/]),
 [BALANCE_PRACTICE_ROW,receipt(BALANCE_PRACTICE_ROW,{end_ms:61000}),'practice.balance.v1',/practice is recorded/],
 [CONTROL_PRACTICE_ROW,receipt(CONTROL_PRACTICE_ROW,{end_ms:61000}),'practice.control.v1',/practice is recorded/],
 ['WAIT',receipt('WAIT'),'wait.0',/remain where you are/],
 [MINUTE_WAIT_ROW,receipt(MINUTE_WAIT_ROW,{end_ms:61000}),'wait.minute.v1',/full minute/],
 [HOME_REST_ROW,receipt(HOME_REST_ROW,{end_ms:301000}),'rest.home.five.v1',/five minutes resting/],
 ['APPLY_JOB',effect('APPLY_JOB',{kind:'job_offer',rate_minor_per_hour:1800}),'economy.offer.v1',/18 CR per hour/],
 ['ACCEPT_JOB',effect('ACCEPT_JOB',{kind:'job_accepted',rate_minor_per_hour:1800}),'economy.accept.v1',/accept the maintenance position/],
 ['WORK_SHIFT',effect('WORK_SHIFT',{kind:'work_wage',earned_minor:30,paid_minor:10,payable_minor:20},{end_ms:61000}),'economy.work.v1',/Paid: 0\.10 CR\. Outstanding wages: 0\.20 CR/],
 ['BUY_SUPPLY',effect('BUY_SUPPLY',{kind:'purchase',quantity:1,clean_spent_minor:10,dirty_spent_minor:10}),'economy.purchase.v1',/0\.20 CR/],
 ['M2_INSPECT',effect('M2_INSPECT',{kind:'inspected',fragment},{observed_facts:[{fact_id:'FACT-2',source_id:'FIX-P',as_of_ms:6000,text:'A dark stone.',certainty:'observed'}]}),'M2-METEORITE-INSPECT-01',/has not awakened/],
 ['M2_CLAIM',effect('M2_CLAIM',{kind:'claim',fragment}),'M2-METEORITE-CLAIM-01',/has not awakened/],
 ['M2_ACTIVATE',effect('M2_ACTIVATE',{kind:'awakened',fragment,core:'AB-00001',potential:'E',basicUnderstanding:true}),'M2-METEORITE-ACTIVATE-01',/power is spent/],
 ...drillRows.flatMap((r,i)=>[0,30000].map(delta=>[r,effect(r,{kind:'contact_drill',...(i?{technique_id:drillTechniques[r]}:{}),qualifying_ms:30000,mastery_delta:delta,unlocked:[],coefficient_permille:[500,300,700][i],patch_mm2:[1000,1000,2000][i]},{end_ms:61000}),['M2-CONTACT-DRILL-01','M2-RELEASE-DRILL-01','M2-GRIP-2-DRILL-01'][i],delta?/Your mastery advances/:/No additional mastery is earned/])),
 ...echoFragmentRows.map((r,i)=>[r,effect(r,i===2?{kind:'awakened',fragment:'ECHO-REVIEW-FRAGMENT',core:'AB-00002',potential:'E',basicUnderstanding:true}:{kind:i===0?'inspected':'claim',fragment:'ECHO-REVIEW-FRAGMENT'},{epoch_id:'ECHO-REVIEW',...(i===0?{observed_facts:[{fact_id:'FACT-ECHO',source_id:'FIX-P',as_of_ms:6000,text:'Echo Census; potential rank E.',certainty:'observed'}]}:{})}),['M2-ECHO-INSPECT-01','M2-ECHO-CLAIM-01','M2-ECHO-ACTIVATE-01'][i],i===2?/power is spent/:/has not awakened/]),
 ...echoPracticeRows.flatMap((r,i)=>[false,true].map(none=>[r,effect(r,{kind:'echo_drill_review',technique_id:'AB-00002-N0'+(i+1),qualifying_ms:none?0:30000,mastery_delta:none?0:120000,unlocked:[],measurements:Array.from({length:6},(_,slot)=>({slot,start_ms:1000+slot*10000,end_ms:6000+slot*10000,estimates:none?[]:[{distanceMm:1020,uncertaintyMm:i===2?150:300},...(i===1?[{distanceMm:2040,uncertaintyMm:300}]:[])],unresolved:false}))},{epoch_id:'ECHO-REVIEW',end_ms:61000}),'M2-ECHO-'+r+'-01',none?/No resolvable return/:/Your mastery advances/])),
 ...encounterRows.map((r,i)=>[r,effect(r,{kind:'m3_encounter',action:r,result:['entered','exchanged','guarded','withdrawn'][i],exchange_count:i===0?0:1,ending:i===3?'withdrawn':null,own_hp_lost:i===1?2:0,own_injury_added:i===1}), 'M3-'+r.slice(3)+'-01',/^You /])
];
test('every current declared row has deterministic authored receipt projection',()=>{
 const gateway=readFileSync(new URL('../tools/m1a_demo_gateway.mjs',import.meta.url),'utf8');
 const declared=[...gateway.matchAll(/makeChoice\(world,'([A-Z_]+)'/g)].map(m=>m[1]);
 const rows=new Set([...declared,'TRAVEL','RETURN','GREET','GREET_AGAIN',...messageRows,...trainingRows,MINUTE_WAIT_ROW,HOME_REST_ROW,...economyRows,...m2Rows,...encounterRows]);
 assert.equal(rows.size,37);
 assert.deepEqual([...new Set(cases.map(c=>c[0]))].sort(),[...rows].sort());
 for(const [row,r,variant,pattern] of cases){
  const before=JSON.stringify(r),v=render(r);
  assert.equal(v.variant_id,variant,row);assert.ok(v.version,row);assert.equal(v.reason,null,row);assert.match(v.text,pattern,row);
  assert.deepEqual(render(JSON.parse(before)),v,row);assert.equal(JSON.stringify(r),before,row);
  assert.equal(novelPassage({text:'Changed cache',receipt_bytes:before}),v.text,row);
  assert.doesNotMatch(v.text,/FIX-P|FIX-W|FACT-[12]|AB-00001|earned_minor|mastery_delta|actor_visible_revision/,row);
 }
});
test('unsupported facts and versions preserve validated factual fallback; no false rewards or delivery',()=>{
 const r=receipt('WAIT');
 for(const bad of [{...r,world_id:'FOREIGN'},{...r,actor_id:'FOREIGN'},{...r,content_version:'unknown'},{...r,own_effects:[{kind:'unapproved_reward'}]},{...r,observed_facts:[{fact_id:'F',source_id:'S',as_of_ms:6001,text:'Future fact'}]},{...r,observed_facts:[{fact_id:'F',source_id:'S',as_of_ms:6000,text:'A fact',private_motive:'secret'}]}]){
  const v=render(bad);assert.equal(v.variant_id,null);assert.equal(v.text,'Committed factual fallback.');assert.ok(v.reason);
 }
 for(const r of messageRows){const v=render(receipt(r));assert.ok(v.text.includes(b2MessageText(r)));assert.match(v.text,/No delivery or reply has been recorded/);}
 for(const row of trainingRows){const v=render(receipt(row,{end_ms:61000}));assert.doesNotMatch(v.text,/attribute increased|earned credits|experience gained/i);}
 const full=render(effect('M3_GUARD',{kind:'m3_encounter',action:'M3_GUARD',result:'guarded',exchange_count:2,ending:'completed',own_hp_lost:0,own_injury_added:false}));assert.match(full.text,/The bout ends\./);
});
test('bundled presentation is passive and current shell is text-only',()=>{
 const prose=readFileSync(new URL('./b2_novel.mjs',import.meta.url),'utf8'),app=readFileSync(new URL('./index.js',import.meta.url),'utf8'),pkg=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8'));
 assert.doesNotMatch(prose,/\bfetch\s*\(|\bMath\.random\s*\(|\bDate\.now\s*\(|\bXMLHttpRequest\b|\bWebSocket\b/);
 assert.ok(app.includes('data={latest?[latest]:[]}'));assert.ok(app.includes('data={passages}'));assert.ok(app.includes('onPress={()=>act(\'continue\')}'));
 assert.doesNotMatch(app,/\bAssetSlot\b|\bscenePanelHeight\b|<Image\b/);
 assert.ok(Object.keys(pkg.dependencies).every(k=>!/openai|anthropic|transformers|tensorflow|onnx|ollama|llama/i.test(k)));
});
