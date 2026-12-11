// M1 shared fictional calendar boundary for detached purchase stage.
// Run exact sources: node check_purchase_calendar.mjs <candidate checkout>
// This is a pure source characterization, not world CAS, native or Android acceptance.
export function run({purchase,calendar,test}){
 const insist=(v,m)=>{if(!v)throw Error(m)};
 const cal=new Function(calendar.replace(/^export /gm,"")+"\nreturn {MAX_TICK,fromTick,toTick}")();
 const M=cal.MAX_TICK;
 insist(cal.toTick(cal.fromTick(M))===M,"calendar upper bound did not roundtrip");
 const reject=fn=>{try{fn();return false}catch{return true}};
 insist(reject(()=>cal.fromTick(M+1)),"calendar permits overflow");
 const changes=[
 ["const uint=x=>Number.isSafeInteger(x)&&x>=0;","const uint=x=>Number.isSafeInteger(x)&&x>=0;\nconst tick=x=>uint(x)&&x<=MAX_TICK;"],
 ["uint(s.now_ms)","tick(s.now_ms)"],
 ["uint(o.expires_ms)","tick(o.expires_ms)"],
 ["uint(fact.quote_expires_ms)","tick(fact.quote_expires_ms)"]
 ];
 let fixed=purchase;
 for(const [a,b] of changes){insist(fixed.split(a).length===2,"purchase source changed: "+a);fixed=fixed.replace(a,b)}
 const lines=test.split("\n").filter(l=>l.startsWith("const fresh=")||l.startsWith("const fact="));
 insist(lines.length===2,"original fixture constructors changed");
 const {fresh,fact}=new Function(lines.join("\n")+"\nreturn {fresh,fact}")();
 const results=[];
 for(const [name,source] of [["original",purchase],["calendar-guarded",fixed]]){
  const {buy,stageEffect,own}=new Function("MAX_TICK",source.replace(/^export /gm,"")+"\nreturn {buy:stageM1aPurchaseCandidate,stageEffect:stageM1aPurchaseWithOwnEffectCandidate,own:projectM1aOwnBalanceCandidate}")(M);
  const check=(label,fn)=>{try{results.push({name,label,ok:!!fn()})}catch(e){results.push({name,label,ok:false,error:String(e)})}};
  const s=(now,expiry)=>{const a=fresh();a.now_ms=now;a.offer.expires_ms=expiry;return a};
  const deny=(a,f=fact(a))=>{const before=JSON.stringify(a);return reject(()=>buy(a,f))&&JSON.stringify(a)===before};
  check("ordinary purchase and conservation",()=>{const a=fresh(),r=stageEffect(a,fact(a));return r.state.inventory[0].quantity===1&&r.state.offer.stock===1&&own(r.state,"FIX-P").clean_minor===150&&r.state.seller.lots[0].amount_minor===100&&r.own_effect.clean_spent_minor===100&&a.inventory.length===0});
  check("last valid quote instant",()=>buy(s(M-1,M),fact(s(M-1,M))).state.inventory[0].quantity===1);
  check("exact upper-bound expiry",()=>deny(s(M,M)));
  check("ordinary expired quote",()=>deny(s(2000,2000)));
  check("reject future calendar overflow",()=>deny(s(M+1,M+2)));
  check("reject expiry outside calendar while current time valid",()=>deny(s(M-1,M+1)));
  check("reject unrepresentable historical quote fingerprint",()=>{const a=s(1000,M+1),f=fact(a);try{const b=buy(a,f).state;b.offer.expires_ms=M;b.now_ms=2000;return deny(b,f)}catch{return true}});
  check("reject malformed current tick on balance projection",()=>reject(()=>own(s(M+1,M+2),"FIX-P")));
  check("reject malformed offer expiry on balance projection",()=>reject(()=>own(s(1000,M+1),"FIX-P")));
  check("valid retry after expiry and later price",()=>{const a=s(M-2,M-1),f=fact(a),b=buy(a,f).state;b.now_ms=M;b.offer.version=2;b.offer.expires_ms=M;b.offer.unit_price_minor=200;const before=JSON.stringify(b),r=stageEffect(b,f);return r.replayed&&r.own_effect===null&&JSON.stringify(r.state)===before});
  check("divergent historical quote rejected",()=>{const a=fresh(),f=fact(a),b=buy(a,f).state;return deny(b,{...f,quote_expires_ms:3000})});
  check("noninteger current and negative expiry rejected",()=>deny(s(1000.5,2000))&&deny(s(1000,-1)));
 }
 const summary=Object.fromEntries(["original","calendar-guarded"].map(n=>[n,results.filter(x=>x.name===n&&x.ok).length]));
 insist(summary.original===7&&summary["calendar-guarded"]===12,JSON.stringify({summary,results}));
 return {summary,results,changes};
}
