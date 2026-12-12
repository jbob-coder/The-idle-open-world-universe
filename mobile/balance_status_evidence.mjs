// The B2 session already validates scoped committed receipts. This read-only adapter
// cross-checks its two projections; it never grants an attribute, XP or mastery.
import {BALANCE_PRACTICE_MS,FOUNDATION_REQUIRED,CONTROL_SPACING_MS,BALANCE_PRACTICE_ROW,CONTROL_PRACTICE_ROW} from '../tools/b2_training.mjs';
import {catalogRows} from './scoped_action_catalog.mjs';
const nonnegative=n=>Number.isSafeInteger(n)&&n>=0;
export function projectBalanceEvidence(view,{busy=false,pending=false}={}){
 if(busy||pending||view?.actor!=='FIX-P'||!nonnegative(view.revision))return null;
 const p=view.practice,a=view.activity;
 if(!p||!a)return null;
 const {total_ms,sessions,foundation_sessions,control_sessions,today_ms,last_seven_days_ms,distinct_days}=p;
 if(![total_ms,sessions,foundation_sessions,control_sessions,today_ms,last_seven_days_ms,distinct_days].every(nonnegative))return null;
 if(total_ms!==sessions*BALANCE_PRACTICE_MS||sessions>view.revision||control_sessions>sessions||foundation_sessions!==Math.min(FOUNDATION_REQUIRED,sessions-control_sessions))return null;
 if(control_sessions>0&&foundation_sessions!==FOUNDATION_REQUIRED)return null;
 if(today_ms>last_seven_days_ms||last_seven_days_ms>total_ms||distinct_days>sessions*2||((sessions===0)!==(distinct_days===0)))return null;
 if(a.balance_practice_ms!==total_ms||a.balance_sessions!==sessions||a.balance_foundation_sessions!==foundation_sessions||a.balance_control_sessions!==control_sessions)return null;
 // Course progress is a receipt-backed milestone, not a natural attribute increase.
 // Current choice admission remains authoritative. A zero timer does not grant an action.
 const remaining=a.control_spacing_remaining_ms;
 let course=null;
 if(nonnegative(remaining)&&remaining<=CONTROL_SPACING_MS&&(control_sessions>0||remaining===0)){
  const foundationComplete=foundation_sessions===FOUNDATION_REQUIRED;
  const nextRow=foundationComplete?CONTROL_PRACTICE_ROW:BALANCE_PRACTICE_ROW;
  const choice=catalogRows(view).find(c=>c.id===nextRow+'-'+view.revision);
  const available=!!choice&&(!foundationComplete||remaining===0);
  course=Object.freeze({foundationComplete,remainingMs:remaining,nextAction:available?choice.label:null});
 }
 return Object.freeze({sessions,totalMs:total_ms,todayMs:today_ms,foundationSessions:foundation_sessions,foundationRequired:FOUNDATION_REQUIRED,controlSessions:control_sessions,course});
}
