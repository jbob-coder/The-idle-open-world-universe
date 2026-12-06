// Exact-source cross-domain QA. Tests document both working composition and known limits.
// Not a new account registry, new clock, production integration, or player employment.
// Run: node tools/check_m1a_wage_purchase_boundary.mjs
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as npc from './npc_life_m1a.mjs';
import {stageM1aPurchaseCandidate as buy,projectM1aOwnBalanceCandidate as own} from './m1a_purchase_stage_candidate.mjs';
import {canonicalWorldJson} from './world_persistence_reference.mjs';
import {toTick} from './world_calendar.mjs';
import * as clock from './m1a_npc_clock_windows.mjs';
import * as audit from './m1a_npc_clock_audit.mjs';
const pins={
  "tools/npc_life_m1a.mjs": "e43a8b3ee18beb79639627a0e54bd164d10f8606",
  "tools/m1a_purchase_stage_candidate.mjs": "3f1fe44935f29030d71910a6d3f392d8951eb431",
  "data/npcs/m1a_synthetic.json": "b26c80dc296bbb6821b511a49d97a2e076ad08e5",
  "tools/world_persistence_reference.mjs": "351280acb8b1ff6bae5deec4133ce3bb658d3894",
  "tools/world_calendar.mjs": "0ff8c58a413f2d6dd99de7b41a3efc9fd960e826",
  "tools/m1a_npc_clock_windows.mjs": "dabcabd84c57727117e3b785cd964016c8a38849",
  "tools/m1a_npc_clock_audit.mjs": "e458679348d434e4ccf12fd12f8edceb1b5cc9cd",
  "tools/m1a_npc_intents.mjs": "88061e750723992e5d367e7775e9ce0f213aa45a",
  "tools/npc_cognition_reference.mjs": "fa6fbada18f89efa10f013dccd66f49d226ae697"
};
const root=new URL('../',import.meta.url);
for(const [path,sha] of Object.entries(pins)){
  const b=readFileSync(new URL(path,root));
  if(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')!==sha)throw Error('pinned source changed: '+path);
}
function run({npc,buy,own,canonicalWorldJson,toTick,clock,audit,fixture}){
 const t=toTick(fixture.opening_civil),copy=x=>JSON.parse(JSON.stringify(x)),eq=(a,b)=>canonicalWorldJson(a)===canonicalWorldJson(b);
 const fresh=()=>npc.openM1aNpc(fixture,{world_id:'M1A-FIX',epoch_id:'E1',region_id:'FIX-REGION',reservation_id:'FIX-RESERVATION',generation_version:'g1',opening_key:fixture.opening_key,opening_ms:t,opening_event_id:'FIX-OPEN-ENDOW'});
 const cash=a=>a.lots.reduce((n,l)=>n+l.amount_minor,0);
 const work=(s,from,to,key)=>npc.stageM1aWork(s,{world_id:s.world_id,epoch_id:s.epoch_id,causal_event_id:'WORK-'+key,activity_id:'ACT-WORK-1',actor_id:s.actor_id,agreement_id:s.agreement.id,agreement_version:s.agreement.version,employer_entity_id:s.agreement.employer_entity_id,employer_account_id:s.agreement.employer_account_id,worksite_id:s.agreement.worksite_id,start_ms:t+from,end_ms:t+to,eligible_elapsed_ms:to-from,authorization_evidence_id:s.agreement.accepted_event_id,task_evidence_id:s.agreement.task_id,expected_subject_revision:s.revision}).state;
 const payment=(s,key,amount)=>({world_id:s.world_id,epoch_id:s.epoch_id,causal_event_id:'PAY-'+key,actor_id:s.actor_id,agreement_id:s.agreement.id,employer_account_id:s.accounts.employer.id,worker_account_id:s.accounts.worker.id,source_lot_id:'FIX-LOT-ORG-OPEN',transfer_lot_id:'WAGE-'+key,amount_minor:amount,expected_subject_revision:s.revision});
 const settle=(s,key,amount)=>npc.stageM1aPayment(s,payment(s,key,amount)).state;
 const shop=(s,price=20)=>({version:'m1a-purchase-stage-review-v3',world_id:s.world_id,epoch_id:s.epoch_id,revision:0,now_ms:t,buyer:copy(s.accounts.worker),seller:{id:'FIX-SELLER',owner_id:'FIX-SHOP',lots:[]},buyer_location_id:s.location_id,buyer_in_transit:false,offer:{id:'FIX-OFFER',version:1,seller_account_id:'FIX-SELLER',location_id:s.location_id,item_id:'FIX-ITEM',unit_price_minor:price,currency:'CR',expires_ms:t+600000,stock:3,open:true},inventory:[],processed:{}});
 const fact=(s,{source_lot_id='WAGE-1',transfer_lot_id='SALE-1',...patch}={})=>({world_id:s.world_id,epoch_id:s.epoch_id,causal_event_id:'BUY-1',actor_id:s.buyer.owner_id,buyer_account_id:s.buyer.id,seller_account_id:s.seller.id,offer_id:s.offer.id,offer_version:s.offer.version,item_id:s.offer.item_id,quantity:1,quote_unit_price_minor:s.offer.unit_price_minor,quote_currency:s.offer.currency,quote_expires_ms:s.offer.expires_ms,funding:[{source_lot_id,transfer_lot_id,amount_minor:Math.min(Number.MAX_SAFE_INTEGER,(patch.quantity??1)*s.offer.unit_price_minor)}],expected_subject_revision:s.revision,...patch});
 const rejects=(f,re)=>{try{f();return false}catch(e){return re.test(String(e))}};
 const results=[];const check=(name,fn)=>{try{results.push({name,pass:fn()===true})}catch(e){results.push({name,pass:false,error:String(e)})}};
 const earned=work(fresh(),0,60000,'1'),paid=settle(earned,'1',30),offer=shop(paid),f=fact(offer),bought=buy(offer,f).state;
 check('earned obligation cannot be spent before funded settlement',()=>rejects(()=>buy(shop(earned),fact(shop(earned))),/insufficient/));
 check('actual wage transfer lot funds purchase, no second endowment',()=>cash(paid.accounts.worker)===30&&cash(bought.buyer)===10&&cash(bought.seller)===20&&bought.inventory[0].quantity===1&&bought.offer.stock===2);
 check('purchase retains wage origin and causal lot chain',()=>bought.seller.lots[0].source_lot_id==='WAGE-1'&&bought.seller.lots[0].origin_event_id==='FIX-OPEN-ENDOW'&&paid.accounts.worker.lots[0].source_lot_id==='FIX-LOT-ORG-OPEN');
 check('one canonical account yields conservation',()=>cash(paid.accounts.employer)+cash(bought.buyer)+cash(bought.seller)===100);
 check('keeping both independent buyer copies would overcount funds (known boundary)',()=>cash(paid.accounts.employer)+cash(paid.accounts.worker)+cash(bought.buyer)+cash(bought.seller)===130);
 check('own balance changes and private seller is inaccessible',()=>eq(own(bought,'FIX-W'),{clean_minor:10,dirty_minor:0})&&rejects(()=>own(bought,'FIX-SHOP'),/foreign/));
 check('exact retry after serialization does not buy again',()=>{const x=buy(copy(bought),f);return x.replayed&&eq(x.state,bought)});
 check('divergent retry and wrong actor rejected',()=>rejects(()=>buy(bought,{...f,quantity:2}),/divergent/)&&rejects(()=>buy(offer,{...f,actor_id:'FIX-P'}),/foreign/));
 const more=settle(work(paid,60000,120000,'2'),'2',30),split=shop(more,40);
 check('two actual wage deposits fund one purchase without a second stock movement',()=>{const f=fact(split,{funding:[{source_lot_id:'WAGE-1',transfer_lot_id:'SALE-1',amount_minor:30},{source_lot_id:'WAGE-2',transfer_lot_id:'SALE-2',amount_minor:10}]}),a=buy(split,f).state;return cash(a.buyer)===20&&cash(a.seller)===40&&cash(more.accounts.employer)+cash(a.buyer)+cash(a.seller)===100&&a.offer.stock===2&&a.inventory[0].quantity===1&&a.seller.lots.length===2&&buy(a,f).replayed;});
 check('global event collision accepted by detached stage (known boundary)',()=>Object.hasOwn(paid.processed,'PAY-1')&&buy(offer,{...f,causal_event_id:'PAY-1'}).state.processed['PAY-1']!==undefined);
 check('global lot collision with employer accepted by detached stage (known boundary)',()=>buy(offer,fact(offer,{transfer_lot_id:'FIX-LOT-ORG-OPEN'})).state.seller.lots[0].id===paid.accounts.employer.lots[0].id);
 const initial=fresh(),cursor=clock.openNpcClockWindows(initial),first=clock.stageNpcClockWindows({npc:initial,cursor},{start_ms:t,end_ms:t+60000}),checkAudit=audit.createNpcClockAudit({npc:initial,cursor});
 check('original clock replay still valid',()=>{checkAudit({now_ms:t+60000,npc:first.npc,npc_clock:first.cursor});return true});
 const payOutside=settle(first.npc,'1',30),purchasedOutside=buy(shop(payOutside),fact(shop(payOutside))).state;
 const projected=copy(payOutside);projected.accounts.worker=copy(purchasedOutside.buyer);
 check('out-of-band wage settlement rejected by original clock',()=>rejects(()=>clock.stageNpcClockWindows({npc:payOutside,cursor:first.cursor},{start_ms:t+60000,end_ms:t+65000}),/invalid NPC clock cursor/));
 check('cursor revision patch cannot prove combined economic replay',()=>rejects(()=>checkAudit({now_ms:t+60000,npc:projected,npc_clock:{...first.cursor,npc_revision:projected.revision}}),/causal mismatch/));
 check('failed audit does not poison previous valid clock replay',()=>{checkAudit({now_ms:t+60000,npc:first.npc,npc_clock:first.cursor});return true});
 check('worker proxy is not the real player and sources unmodified',()=>paid.actor_id==='FIX-W'&&offer.buyer.owner_id==='FIX-W'&&cash(offer.buyer)===30&&offer.offer.stock===3&&cash(initial.accounts.employer)===100);
 return results;
}
const fixture=JSON.parse(readFileSync(new URL('data/npcs/m1a_synthetic.json',root),'utf8'));
const results=run({npc,buy,own,canonicalWorldJson,toTick,clock,audit,fixture});
for(const x of results)console.log((x.pass?'PASS ':'FAIL ')+x.name+(x.error?' — '+x.error:''));
console.log(results.filter(x=>x.pass).length+'/'+results.length+' checks matched expected behavior; known boundaries are not fixes');
if(results.some(x=>!x.pass))process.exitCode=1;
