import test from 'node:test';
import {PHONE_APPS,transitionPhone,phoneFacts,phoneAvailabilityLabel} from './phone_navigation.mjs';
const assert=(b,m)=>{if(!b)throw Error(m)};
test("unique app IDs",()=>assert(new Set(PHONE_APPS.map(a=>a.id)).size===8,"duplicate"));
test("approved names",()=>assert(PHONE_APPS.slice(2).map(a=>a.name).join(",")==="Whisper,Threadline,StreetHop,Dayframe,Pulsewire,Chronicle","names"));
test("story to home",()=>assert(transitionPhone("story","open")==="home","open"));
test("all app routes",()=>assert(PHONE_APPS.every(a=>transitionPhone("home","app",a.id)===a.id),"app"));
test("all app backs",()=>assert(PHONE_APPS.every(a=>transitionPhone(a.id,"back")==="home"),"back"));
test("home back",()=>assert(transitionPhone("home","back")==="story","home"));
test("close from every page",()=>assert(["story","home","direct-status",...PHONE_APPS.map(a=>a.id)].every(r=>transitionPhone(r,"close")==="story"),"close"));
test("reject unknown app",()=>assert(transitionPhone("home","app","secret")==="home","unknown"));
test("no direct app bypass",()=>assert(transitionPhone("story","app","whisper")==="story","bypass"));
test("direct status fallback",()=>assert(transitionPhone("story","direct-status")==="direct-status"&&transitionPhone("direct-status","back")==="story","fallback"));
test("bad route fails closed",()=>{let failed=false;try{transitionPhone("secret","open")}catch{failed=true}assert(failed,"bad route")});
test("only status ready",()=>assert(PHONE_APPS.filter(a=>a.availability==="ready").map(a=>a.id).join()==="status","ready"));
test("actual date location only",()=>{const v={date:"Day 1",location:"B2",private:"hidden",ownStatus:{secret:99}};assert(JSON.stringify(phoneFacts(v))==='{"date":"Day 1","location":"B2"}',"facts")});
test("missing data unknown",()=>assert(JSON.stringify(phoneFacts(null))==='{"date":null,"location":null}',"null"));
test("invalid data unknown",()=>assert(phoneFacts({date:123,location:" "}).date===null&&phoneFacts({date:123,location:" "}).location===null,"invalid"));
test("no mutation",()=>{const v=Object.freeze({date:"D",location:"L",selected:"C",now:1000});phoneFacts(v);for(const a of PHONE_APPS){transitionPhone("home","app",a.id)}assert(v.selected==="C"&&v.now===1000,"mutation")});
test("availability labels distinguish real functionality from placeholders",()=>{for(const a of PHONE_APPS){const expected=a.id==='status'?'Available':a.id==='maps'?'Location only':'Not connected';assert(phoneAvailabilityLabel(a.availability,a.id)===expected,a.id)}});
test("unknown availability fails closed",()=>assert([null,undefined,"unknown",true].every(v=>phoneAvailabilityLabel(v)==="Not connected"),"unknown readiness"));

test('Chronicle availability follows actual projection',()=>assert(phoneAvailabilityLabel('partial','chronicle',true)==='Exploration journal'&&phoneAvailabilityLabel('partial','chronicle',false)==='Not connected','journal'));

test('map availability reflects actual exploration projection',()=>assert(phoneAvailabilityLabel('partial','maps',false,true)==='Explored locations'&&phoneAvailabilityLabel('partial','maps',false,false)==='Location only','map'));

test('Dayframe availability follows valid calendar projection',()=>assert(phoneAvailabilityLabel('partial','dayframe',false,false,true)==='Fictional calendar'&&phoneAvailabilityLabel('partial','dayframe')==='Not connected','calendar'));

test('Threadline availability follows scoped contact projection',()=>assert(phoneAvailabilityLabel('partial','threadline',false,false,false,true)==='Contact permissions'&&phoneAvailabilityLabel('partial','threadline')==='Not connected','contacts'));

test('Whisper availability follows scoped message projection',()=>assert(phoneAvailabilityLabel('partial','whisper',false,false,false,false,true)==='Outgoing messages'&&phoneAvailabilityLabel('partial','whisper')==='Not connected','whisper'));

test('StreetHop readiness follows actual walking projection',()=>assert(phoneAvailabilityLabel('partial','streethop',false,false,false,false,false,true)==='Walking options'&&phoneAvailabilityLabel('partial','streethop')==='Not connected','movement'));

test('direct character status is read-only and returns to the same story route',()=>{
 const staged=Object.freeze({selected:'WAIT-7',revision:7,now:12345,pending:false});
 const recovering=Object.freeze({...staged,pending:true});
 for(const before of [staged,recovering]){
  const bytes=JSON.stringify(before),route=transitionPhone('story','direct-status');
  assert(route==='direct-status','direct status');
  assert(transitionPhone(route,'back')==='story'&&transitionPhone(route,'close')==='story','return');
  assert(JSON.stringify(before)===bytes,'preserve story state');
 }
});
