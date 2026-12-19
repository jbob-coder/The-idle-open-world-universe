// Review only: exact committed job entry and Chronicle source, reconstructed receipt sequence.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
const pins={
  "tools/b2_chronicle.mjs": "671667f700b12ada4825509a31f00792795f1761",
  "tools/b2_job_entry_candidate.mjs": "46abdabd56d824494b896ecbc87a9bdd598a0502",
  "tools/m1a_player_agreement_admission_candidate.mjs": "c0c5a2f6cfc1e20aa8922f977ca69a25b2ac28b4",
  "tools/b2_training.mjs": "7672c57c9a519a27e34857667fa6f16998fe1b90",
  "tools/b2_wait.mjs": "7caae00ac847ed8d62325219e7e2a5f0bfd8a90d",
  "tools/b2_whisper.mjs": "ad9580d7993f0e9ccdd40c2b40a58b0cef5f7ea2",
  "tools/world_calendar.mjs": "0ff8c58a413f2d6dd99de7b41a3efc9fd960e826"
};
function run(s){
const cache={};function mod(p){if(cache[p])return cache[p];let src=s[p];if(!src)throw Error("missing "+p);const ports={};src=src.replace(/^import\s*\{([^}]+)\}\s*from\s*['"]\.\/([^'"]+)['"];\s*$/gm,(_,names,dep)=>{const ex=mod("tools/"+dep);for(const n of names.split(",")){const k=n.trim();if(!Object.hasOwn(ex,k))throw Error("missing export "+k);ports[k]=ex[k]}return ""});const names=[];src=src.replace(/^export\s+((?:async\s+)?function|const|class|let)\s+([A-Za-z_$][\w$]*)/gm,(_,k,n)=>{names.push(n);return k+" "+n});return cache[p]=new Function(...Object.keys(ports),src+"\nreturn {"+names.join(",")+"};")(...Object.values(ports))}
const j=mod("tools/b2_job_entry_candidate.mjs"),p=mod("tools/b2_chronicle.mjs"),scope={world_id:"M1A-FIX",epoch_id:"E1",actor_id:"FIX-P"},opening=63924365100000,player={location_id:"LOC-0003",transit:null},checks=[];
const check=(label,v)=>{if(!v)throw Error(label);checks.push({label,pass:true})};
const first=j.openB2JobEntry(),d=j.stageB2JobEntry(first,player,"JOB_DISCOVER",opening+15000,opening+20000,6,scope,opening,true),app=j.stageB2JobEntry(d.state,player,"JOB_APPLY",opening+20000,opening+25000,7,scope,opening,true);
check("existing admission reducer returns submitted application",app.state.application.status==="submitted"&&app.state.application.actor_id==="FIX-P");
check("no offer or wage",!Object.hasOwn(app.state.application,"offer_id")&&!Object.hasOwn(app.state.application,"rate_minor_per_hour"));
check("expired vacancy unavailable",j.availableB2JobEntry(d.state,player,opening+3600000-5000,opening,true).length===0);
check("transit unavailable",j.availableB2JobEntry(d.state,{location_id:"LOC-0003",transit:{}},opening+20000,opening,true).length===0);
const rows=["TRAVEL","RESUME","TRAVEL","RESUME","RESUME","JOB_DISCOVER","JOB_APPLY"],duration=[3000,3000,3000,3000,3000,5000,5000],effects=[3000,"Upper-floor landing",6000,3000,"Building lobby",null,null];let t=opening;
const segments=rows.map((row,i)=>{const start=t;t+=duration[i];const e=effects[i],isJob=j.isJobRow(row),done=typeof e==="string"||isJob;return {receipt_bytes:JSON.stringify({...scope,receipt_id:"RCPT-JOBTEST-"+(i+1),source_row_id:row,source_choice_id:row+"-"+i,content_version:"m1a-demo-v1",start_ms:start,end_ms:t,outcome:done?"completed":"interrupted",resulting_public_head:{actor_visible_revision:i+1},own_effects:isJob?[]:done?[{kind:"arrival",location_label:e}]:[{kind:"travel_progress",remaining_mm:e,traversed_mm:3000}],observed_facts:isJob?[i===5?d.fact:app.fact]:[],visible_counterparty_response:null})}});
const view={...scope,actor_visible_revision:7,now_ms:t,location:{anchor_id:"LOC-0003",label:"Building lobby"},choices:[]};
const result=p.projectB2Exploration(view,segments);
check("Chronicle preserves lobby objective",result?.journal.objective.status==="completed");
check("job time recorded separately from walking",result.activity.other_ms===10000&&result.activity.movement_ms===15000&&result.activity.elapsed_ms===25000);
check("no fake activity reward",!Object.hasOwn(result.activity,"wages")&&result.activity.walked_mm===15000);
return {checks,activity:result.activity,application:app.state.application};
}
const s=Object.fromEntries(Object.entries(pins).map(([p,h])=>{const b=readFileSync(join(process.argv[2]??'.',p));if(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')!==h)throw Error('source drift '+p);return [p,b.toString('utf8')]}));
console.log(JSON.stringify(run(s),null,2));
