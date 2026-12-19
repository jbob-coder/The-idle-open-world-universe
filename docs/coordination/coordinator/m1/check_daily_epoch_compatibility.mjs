// Cross-revision compatibility review; no runtime authority or committed receipts.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const specs=[
  [
    "world_calendar",
    "0ff8c58a413f2d6dd99de7b41a3efc9fd960e826",
    "abf19ed97a4a256719d44c40fc6f2984f958b619"
  ],
  [
    "b2_training",
    "7672c57c9a519a27e34857667fa6f16998fe1b90",
    "abf19ed97a4a256719d44c40fc6f2984f958b619"
  ],
  [
    "b2_wait",
    "7ea512735fa3c4c2df43b34550028958d63b1d37",
    "abf19ed97a4a256719d44c40fc6f2984f958b619"
  ],
  [
    "b2_whisper",
    "ad9580d7993f0e9ccdd40c2b40a58b0cef5f7ea2",
    "abf19ed97a4a256719d44c40fc6f2984f958b619"
  ],
  [
    "b2_chronicle",
    "729ea2ae9b8b700248b49224913432b846f38d1b",
    "abf19ed97a4a256719d44c40fc6f2984f958b619"
  ],
  [
    "b2_practice_history",
    "774da70b68d7b802f7a2f4f92744a6a5236f9b71",
    "abf19ed97a4a256719d44c40fc6f2984f958b619"
  ],
  [
    "b2_daily_activity_candidate",
    "60ecf9ae9020cb59267b59023c10c29713827290",
    "ffbdf2918b59003e8d6099a59df8e8d99dd5bc7a"
  ]
];
const [dailyRoot,foundationRoot]=process.argv.slice(2);if(!dailyRoot||!foundationRoot)throw Error('provide exact #309 and #319 checkout roots');
const sources={};for(const [name,expected,ref] of specs){const bytes=readFileSync(join(name==='b2_daily_activity_candidate'?dailyRoot:foundationRoot,'tools',name+'.mjs'));const hash=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');if(hash!==expected)throw Error(name+' identity mismatch');sources[name]=bytes.toString('utf8');}
const run=function(sources){
 const edits=[
 ["export function projectB2DailyActivity(view,segments){","export function projectB2DailyActivity(view,segments,expectedEpoch='E1'){"],
 ["projectB2Exploration(view,segments);","projectB2Exploration(view,segments,expectedEpoch);"],
 ["projectB2PracticeHistory(view,segments,exploration);","projectB2PracticeHistory(view,segments,exploration,expectedEpoch);"]];
 const original=sources.b2_daily_activity_candidate;let corrected=original;
 for(const [a,b] of edits){if(corrected.split(a).length!==2)throw Error("source changed "+a);corrected=corrected.replace(a,b);}
 function load(daily){
  const exports={};
  for(const name of ["world_calendar","b2_training","b2_wait","b2_whisper","b2_chronicle","b2_practice_history","b2_daily_activity_candidate"]){
   const source=name==="b2_daily_activity_candidate"?daily:sources[name],imports={},keys=[...source.matchAll(/^export (?:const|function|let|class) (\w+)/gm)].map(m=>m[1]);
   const code=source.replace(/^import \{([^}]+)\} from '\.\/([^']+)\.mjs';\n/gm,(_,names,mod)=>{for(const key of names.split(",").map(s=>s.trim())){if(!Object.hasOwn(exports[mod],key))throw Error("missing "+key);imports[key]=exports[mod][key];}return "";}).replace(/^export /gm,"");
   exports[name]=new Function(...Object.keys(imports),code+"\nreturn {"+keys.join(",")+"};")(...Object.values(imports));
  }
  return exports;
 }
 const old=load(original),next=load(corrected),{toTick}=old.world_calendar;
 const t=toTick({year:2024,month:2,day:29,hour:23,minute:59,second:30,millisecond:0});
 const A="E-"+"a".repeat(32),B="E-"+"b".repeat(32);
 const fixture=(epoch,rows=["TRAIN_BALANCE","WAIT_MINUTE"])=>{
  const sc={world_id:"M1A-FIX",epoch_id:epoch,actor_id:"FIX-P"},h=rows.map((row,i)=>({receipt_bytes:JSON.stringify({...sc,content_version:"m1a-demo-v1",receipt_id:"D-"+i,source_row_id:row,source_choice_id:row+"-"+i,resulting_public_head:{actor_visible_revision:i+1},start_ms:t+i*60000,end_ms:t+(i+1)*60000,outcome:"completed",own_effects:[],observed_facts:[],visible_counterparty_response:null,activity_view:null})}));
  return {h,v:{...sc,now_ms:t+h.length*60000,actor_visible_revision:h.length,choices:[],location:{anchor_id:"LOC-0001",label:"Apartment B2"}}};
 };
 const tests=(p)=>{
  const rows=[],check=(label,fn)=>{let pass=false;try{pass=!!fn()}catch{}rows.push({label,pass})};
  const good=x=>x?.total.recorded_ms===120000&&x?.total.practice_ms===60000&&x?.total.wait_ms===60000&&x?.today.date==="2024-03-01"&&x?.today.practice_ms===30000;
  const e=fixture("E1"),a=fixture(A),b=fixture(B),empty=fixture(A,[]),invalid=fixture("bad epoch");
  const f=(o,...args)=>p(o.v,o.h,...args);
  check("legacy default remains valid",()=>good(f(e)));
  check("legacy explicit E1 remains valid",()=>good(f(e,"E1")));
  check("generated epoch A accepted with trusted A",()=>good(f(a,A)));
  check("generated epoch B accepted with trusted B",()=>good(f(b,B)));
  check("generated empty history accepted",()=>f(empty,A)?.total.recorded_ms===0);
  check("generated epoch without explicit authority denied",()=>f(a)===null);
  check("wrong expected epoch denied",()=>f(a,B)===null);
  check("legacy view under generated authority denied",()=>f(e,A)===null);
  check("generated view under legacy authority denied",()=>f(a,"E1")===null);
  check("mixed receipt epochs denied",()=>p(a.v,[a.h[0],b.h[1]],A)===null);
  check("invalid epoch format denied",()=>f(invalid,"bad epoch")===null);
  check("null epoch denied",()=>f(e,null)===null);
  check("explicit legacy cannot accept mixed history",()=>p(e.v,[e.h[0],a.h[1]],"E1")===null);
  check("same arithmetic and no input mutation",()=>{let before=JSON.stringify(a);const x=f(a,A),y=f(e,"E1");return !!x&&JSON.stringify(x)===JSON.stringify(y)&&JSON.stringify(a)===before;});
  return rows;
 };
 const baseline=tests(old.b2_daily_activity_candidate.projectB2DailyActivity),proposed=tests(next.b2_daily_activity_candidate.projectB2DailyActivity);
 return {baseline,proposed,corrected,edits};
};
const result=run(sources);for(const key of ['baseline','proposed']){console.log(key,JSON.stringify(result[key]));console.log(result[key].filter(x=>x.pass).length+'/'+result[key].length);}if(result.baseline.filter(x=>x.pass).length!==8||result.proposed.some(x=>!x.pass))process.exitCode=1;
