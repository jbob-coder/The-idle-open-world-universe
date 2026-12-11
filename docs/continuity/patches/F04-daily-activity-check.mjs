// Native reproduction of scoped F04 projection scenarios; execute after approved adoption.
import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const root=resolve(process.env.GODSEED_REVIEW_ROOT??process.cwd());
const pins={
 'tools/world_calendar.mjs':'0ff8c58a413f2d6dd99de7b41a3efc9fd960e826',
 'tools/b2_training.mjs':'7672c57c9a519a27e34857667fa6f16998fe1b90',
 'tools/b2_whisper.mjs':'ad9580d7993f0e9ccdd40c2b40a58b0cef5f7ea2',
 'tools/b2_wait.mjs':'7caae00ac847ed8d62325219e7e2a5f0bfd8a90d',
 'tools/b2_chronicle.mjs':'e01745a5e70ba380de7b3d35e11f3761742fab74',
 'tools/b2_practice_history.mjs':'774da70b68d7b802f7a2f4f92744a6a5236f9b71',
 'tools/b2_daily_activity_candidate.mjs':'705195f2990ddd96bb83448f995357bf75430d1a'
};
for(const [path,expected] of Object.entries(pins)){
 const b=readFileSync(join(root,path));
 const actual=createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
 assert.equal(actual,expected,path+' differs from reviewed bytes; review delta before changing pins');
}
const {toTick}=await import(pathToFileURL(join(root,'tools/world_calendar.mjs')));
const {projectB2DailyActivity:project}=await import(pathToFileURL(join(root,'tools/b2_daily_activity_candidate.mjs')));
const start=toTick({year:2026,month:9,day:7,hour:23,minute:58,second:0,millisecond:0});
function frame(rows,epoch='REST-REVIEW',t=start){
 const segments=[];
 for(let i=0;i<rows.length;i++){
  const [row,ms,patch={}]=rows[i];
  segments.push({receipt_bytes:JSON.stringify({world_id:'M1A-FIX',epoch_id:epoch,actor_id:'FIX-P',content_version:'m1a-demo-v1',receipt_id:'R'+i,source_row_id:row,source_choice_id:row+'-'+i,start_ms:t,end_ms:t+ms,outcome:'completed',own_effects:[],observed_facts:[],visible_counterparty_response:null,activity_view:null,resulting_public_head:{actor_visible_revision:i+1},...patch})});
  t+=ms;
 }
 return [{world_id:'M1A-FIX',epoch_id:epoch,actor_id:'FIX-P',actor_visible_revision:rows.length,now_ms:t,choices:[],location:{anchor_id:'LOC-0001',label:'Apartment B2'}},segments];
}
const rest=[['REST_HOME',300000]],wait=[['WAIT_MINUTE',60000]],mixed=[...wait,...rest,['WAIT',5000]];
const cases=[
 ['legacy wait preserved',frame(wait,'E1'),'E1',v=>v?.total.wait_ms===60000],
 ['legacy rest',frame(rest,'E1'),'E1',v=>v?.total.wait_ms===300000],
 ['fresh epoch rest',frame(rest),'REST-REVIEW',v=>v?.total.wait_ms===300000],
 ['fresh epoch wait',frame(wait),'REST-REVIEW',v=>v?.total.wait_ms===60000],
 ['mixed wait/rest totals',frame(mixed),'REST-REVIEW',v=>v?.total.recorded_ms===365000&&v.total.wait_ms===365000&&v.total.practice_ms===0],
 ['midnight split',frame(rest),'REST-REVIEW',v=>v?.recent_days.at(-2).wait_ms===120000&&v.today.wait_ms===180000],
 ['wrong trusted epoch',frame(rest),'OTHER',v=>v===null],
 ['wrong duration',frame([['REST_HOME',299999]]),'REST-REVIEW',v=>v===null],
 ['invented healing effect',frame([['REST_HOME',300000,{own_effects:[{kind:'heal',amount:1}]}]]),'REST-REVIEW',v=>v===null],
 ['foreign receipt epoch',frame([['REST_HOME',300000,{epoch_id:'OTHER'}]]),'REST-REVIEW',v=>v===null],
 ['empty fresh day',frame([]),'REST-REVIEW',v=>v?.total.recorded_ms===0],
 ['no mutation',frame(mixed),'REST-REVIEW',(v,unchanged)=>!!v&&unchanged]
];
for(const [name,args,epoch,check] of cases)test(name,()=>{
 const before=JSON.stringify(args),result=project(...args,epoch);
 assert.ok(check(result,before===JSON.stringify(args)));
});
