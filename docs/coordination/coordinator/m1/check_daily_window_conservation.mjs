// Review-only pure projection property regression; synthetic receipts, no actual game authority.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const specs=[
  [
    "world_calendar",
    "0ff8c58a413f2d6dd99de7b41a3efc9fd960e826"
  ],
  [
    "b2_training",
    "7672c57c9a519a27e34857667fa6f16998fe1b90"
  ],
  [
    "b2_wait",
    "7ea512735fa3c4c2df43b34550028958d63b1d37"
  ],
  [
    "b2_whisper",
    "34a4f08c8494e58dcf9ddc0b585ef1742f895896"
  ],
  [
    "b2_chronicle",
    "45293f1bcdc6a7d2660f2fde817eda5fb738aefc"
  ],
  [
    "b2_practice_history",
    "1042669c83945cdbe83e49c36c99faf23e057393"
  ],
  [
    "b2_daily_activity_candidate",
    "60ecf9ae9020cb59267b59023c10c29713827290"
  ]
];
const root=process.argv[2]??'.';
const sources={};
for(const [name,expected] of specs){const bytes=readFileSync(join(root,'tools',name+'.mjs'));const actual=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');if(actual!==expected)throw Error(name+' source changed');sources[name]=bytes.toString('utf8');}
const run=function(sources){
 const exports={};
 for(const name of ["world_calendar","b2_training","b2_wait","b2_whisper","b2_chronicle","b2_practice_history","b2_daily_activity_candidate"]){
  const source=sources[name],imports={},keys=[...source.matchAll(/^export (?:const|function|let|class) (\w+)/gm)].map(m=>m[1]);
  const code=source.replace(/^import \{([^}]+)\} from '\.\/([^']+)\.mjs';\n/gm,(_,names,mod)=>{for(const key of names.split(",").map(s=>s.trim())){if(!Object.hasOwn(exports[mod],key))throw Error("missing "+key);imports[key]=exports[mod][key];}return "";}).replace(/^export /gm,"");
  exports[name]=new Function(...Object.keys(imports),code+"\nreturn {"+keys.join(",")+"};")(...Object.values(imports));
 }
 const {toTick,MAX_TICK}=exports.world_calendar,{projectB2DailyActivity:p}=exports.b2_daily_activity_candidate,DAY=86400000;
 const sc={world_id:"M1A-FIX",epoch_id:"E1",actor_id:"FIX-P"};
 const time=(year,month,day,hour=0,minute=0,second=0)=>toTick({year,month,day,hour,minute,second,millisecond:0});
 const seg=(i,row,a,b)=>({receipt_bytes:JSON.stringify({...sc,content_version:"m1a-demo-v1",receipt_id:"D-"+i,source_row_id:row,source_choice_id:row+"-"+i,resulting_public_head:{actor_visible_revision:i+1},start_ms:a,end_ms:b,outcome:"completed",own_effects:[],observed_facts:[],visible_counterparty_response:null,activity_view:null})});
 const view=(t,h)=>({...sc,now_ms:t,actor_visible_revision:h.length,choices:[],location:{anchor_id:"LOC-0001",label:"Apartment B2"}});
 const h=[];let t=time(2024,2,24);
 for(let d=0;d<8;d++){for(let m=0;m<1440;m++){h.push(seg(h.length,m===0?"TRAIN_BALANCE":"WAIT_MINUTE",t,t+60000));t+=60000;}}
 const out=p(view(t,h),h);const result=[];const check=(label,pass)=>result.push({label,pass:!!pass});
 check("eight day total conserved",out?.total.recorded_ms===8*DAY);
 check("all-history practice",out?.total.practice_ms===480000);
 check("all-history wait",out?.total.wait_ms===8*DAY-480000);
 check("recent window exactly seven dates",out?.recent_days.length===7);
 check("midnight new day empty",out?.today.date==="2024-03-03"&&out?.today.recorded_ms===0);
 check("oldest two days excluded",out?.recent_days.reduce((a,b)=>a+b.recorded_ms,0)===6*DAY);
 check("leap day present and exact",out?.recent_days.find(d=>d.date==="2024-02-29")?.recorded_ms===DAY);
 check("recent practice conserved",out?.recent_days.reduce((a,b)=>a+b.practice_ms,0)===360000);
 const cross=time(2025,12,31,23,59,30),yr=[seg(0,"TRAIN_BALANCE",cross,cross+60000)],y=p(view(cross+60000,yr),yr);
 check("new year split",y?.recent_days.at(-2).date==="2025-12-31"&&y.recent_days.at(-2).practice_ms===30000&&y.today.date==="2026-01-01"&&y.today.practice_ms===30000);
 const end=[seg(0,"WAIT_MINUTE",MAX_TICK-60000,MAX_TICK)],z=p(view(MAX_TICK,end),end);
 check("last valid calendar tick",z?.today.date==="9999-12-31"&&z.total.recorded_ms===60000);
 check("overflow rejected",p(view(MAX_TICK+1,end),end)===null);
 const bad=h.slice();bad[bad.length-1]=seg(bad.length-1,"WAIT_MINUTE",t-59999,t);
 check("invalid duration/gap denied",p(view(t,bad),bad)===null);
 check("input unchanged after projection",JSON.parse(h[0].receipt_bytes).start_ms===time(2024,2,24)&&h.length===11520&&JSON.parse(h.at(-1).receipt_bytes).end_ms===t);
 check("no uncommitted rewards",!!out&&!["xp","health","rest_ms","income"].some(k=>Object.hasOwn(out.total,k)));
 return result;
};
const results=run(sources);for(const row of results)console.log(JSON.stringify(row));console.log(results.filter(x=>x.pass).length+'/'+results.length);if(results.some(x=>!x.pass))process.exitCode=1;
