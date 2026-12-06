// Review-only D4/M1 detached purchase stage. No storage, clock or UI authority.
// Caller must derive this snapshot and fact from the same trusted world stage,
// reserve the causal ID globally, validate actual access, and publish via world CAS.
const ID=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const uint=x=>Number.isSafeInteger(x)&&x>=0;
const ok=(v,m)=>{if(!v)throw Error(m)};
const exact=(o,keys)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const clone=x=>JSON.parse(JSON.stringify(x));
const add=(a,b)=>{const n=BigInt(a)+BigInt(b);ok(n<=BigInt(Number.MAX_SAFE_INTEGER),'integer overflow');return Number(n)};
function totals(account){
  const result={clean_minor:0,dirty_minor:0};
  for(const lot of account.lots){const key=lot.class+'_minor';result[key]=add(result[key],lot.amount_minor);}
  return result;
}
function validate(s){
  ok(exact(s,['version','world_id','epoch_id','revision','now_ms','buyer','seller','buyer_location_id','buyer_in_transit','offer','inventory','processed'])&&s.version==='m1a-purchase-stage-review-v3'&&ID(s.world_id)&&ID(s.epoch_id)&&uint(s.revision)&&uint(s.now_ms)&&typeof s.buyer_in_transit==='boolean'&&ID(s.buyer_location_id),'invalid purchase snapshot');
  const lots=new Set();
  for(const a of [s.buyer,s.seller]){
    ok(exact(a,['id','owner_id','lots'])&&ID(a.id)&&ID(a.owner_id)&&Array.isArray(a.lots),'invalid account');
    for(const l of a.lots){
      ok(l&&ID(l.id)&&!lots.has(l.id)&&['clean','dirty'].includes(l.class)&&uint(l.amount_minor)&&ID(l.origin_kind)&&ID(l.origin_event_id),'invalid or duplicate provenance lot');lots.add(l.id);
    }
    totals(a);
  }
  ok(s.buyer.id!==s.seller.id&&s.buyer.owner_id!==s.seller.owner_id,'accounts must be distinct');
  const o=s.offer;
  ok(exact(o,['id','version','seller_account_id','location_id','item_id','unit_price_minor','currency','expires_ms','stock','open'])&&ID(o.id)&&uint(o.version)&&o.version>0&&o.seller_account_id===s.seller.id&&ID(o.location_id)&&ID(o.item_id)&&uint(o.unit_price_minor)&&o.unit_price_minor>0&&o.currency==='CR'&&uint(o.expires_ms)&&uint(o.stock)&&typeof o.open==='boolean','invalid offer');
  ok(Array.isArray(s.inventory),'invalid inventory');const items=new Set();
  for(const i of s.inventory){ok(exact(i,['item_id','quantity'])&&ID(i.item_id)&&uint(i.quantity)&&!items.has(i.item_id),'invalid inventory row');items.add(i.item_id);}
  ok(s.processed&&typeof s.processed==='object'&&!Array.isArray(s.processed)&&Object.keys(s.processed).every(k=>ID(k)&&typeof s.processed[k]==='string'),'invalid processed facts');
  return s;
}
const fields=['world_id','epoch_id','causal_event_id','actor_id','buyer_account_id','seller_account_id','offer_id','offer_version','item_id','quantity','quote_unit_price_minor','quote_currency','quote_expires_ms','funding','expected_subject_revision'];
export function stageM1aPurchaseCandidate(source,fact){
  const s=validate(clone(source));
  ok(exact(fact,fields)&&['world_id','epoch_id','causal_event_id','actor_id','buyer_account_id','seller_account_id','offer_id','item_id'].every(k=>ID(fact[k]))&&uint(fact.offer_version)&&uint(fact.quantity)&&fact.quantity>0&&uint(fact.quote_unit_price_minor)&&fact.quote_unit_price_minor>0&&fact.quote_currency==='CR'&&uint(fact.quote_expires_ms)&&uint(fact.expected_subject_revision),'invalid purchase fact');
  ok(fact.world_id===s.world_id&&fact.epoch_id===s.epoch_id&&fact.actor_id===s.buyer.owner_id&&fact.buyer_account_id===s.buyer.id&&fact.seller_account_id===s.seller.id,'foreign purchase authority');
  // Explicit trusted allocation; no automatic clean/dirty preference.
  ok(Array.isArray(fact.funding)&&fact.funding.length>0&&fact.funding.length<=32,'invalid funding allocation');
  const funding=Array.from(fact.funding),sources=new Set(),transfers=new Set();
  for(const p of funding){
    ok(exact(p,['source_lot_id','transfer_lot_id','amount_minor'])&&ID(p.source_lot_id)&&ID(p.transfer_lot_id)&&uint(p.amount_minor)&&p.amount_minor>0,'invalid funding allocation');
    ok(!sources.has(p.source_lot_id)&&!transfers.has(p.transfer_lot_id),'duplicate funding source or transfer');
    sources.add(p.source_lot_id);transfers.add(p.transfer_lot_id);
  }
  const fingerprint=JSON.stringify(fields.map(k=>k==='funding'?funding.map(p=>[p.source_lot_id,p.transfer_lot_id,p.amount_minor]):fact[k]));
  if(Object.hasOwn(s.processed,fact.causal_event_id)){
    ok(s.processed[fact.causal_event_id]===fingerprint,'divergent purchase fact');return {state:s,replayed:true};
  }
  const o=s.offer;
  ok(fact.expected_subject_revision===s.revision&&fact.offer_id===o.id&&fact.offer_version===o.version&&fact.item_id===o.item_id,'stale offer or revision');
  ok(fact.quote_unit_price_minor===o.unit_price_minor&&fact.quote_currency===o.currency&&fact.quote_expires_ms===o.expires_ms,'quote terms changed');
  ok(s.now_ms<fact.quote_expires_ms,'quote expired');
  ok(o.open&&!s.buyer_in_transit&&s.buyer_location_id===o.location_id&&fact.quantity<=o.stock,'unavailable purchase');
  const costBig=BigInt(o.unit_price_minor)*BigInt(fact.quantity);
  ok(costBig<=BigInt(Number.MAX_SAFE_INTEGER),'purchase cost overflow');
  ok(funding.reduce((sum,p)=>sum+BigInt(p.amount_minor),0n)===costBig,'funding total differs from quote cost');
  const existing=new Set([...s.buyer.lots,...s.seller.lots].map(l=>l.id));
  const debits=funding.map(p=>{
    const lot=s.buyer.lots.find(l=>l.id===p.source_lot_id);
    ok(lot&&lot.amount_minor>=p.amount_minor&&!existing.has(p.transfer_lot_id),'insufficient authorized lot or duplicate transfer');
    return {lot,p};
  });
  const row=s.inventory.find(i=>i.item_id===o.item_id),quantity=add(row?.quantity??0,fact.quantity);
  const revision=add(s.revision,1);
  for(const {lot,p} of debits){
    lot.amount_minor-=p.amount_minor;
    s.seller.lots.push({id:p.transfer_lot_id,class:lot.class,amount_minor:p.amount_minor,origin_kind:lot.origin_kind,origin_event_id:lot.origin_event_id,source_lot_id:lot.id,transfer_event_id:fact.causal_event_id});
  }
  o.stock-=fact.quantity;
  if(row)row.quantity=quantity;else s.inventory.push({item_id:o.item_id,quantity});
  s.processed[fact.causal_event_id]=fingerprint;s.revision=revision;
  return {state:validate(s),replayed:false};
}
// Quote fields must be derived from the trusted prepared choice, never UI overrides.
// Private own-balance projection only; coordinator must authenticate the viewer.
export function projectM1aOwnBalanceCandidate(source,actor_id){
  const s=validate(clone(source));ok(actor_id===s.buyer.owner_id,'foreign balance request');return totals(s.buyer);
}

// Review-only bridge for the receipt owner. Stage once; derive public evidence
// from the same detached before/after state. Never publish before world CAS.
// An exact retry emits no new effect; the coordinator returns the original receipt.
export function stageM1aPurchaseWithOwnEffectCandidate(source,fact){
  const before=validate(clone(source));
  const staged=stageM1aPurchaseCandidate(before,fact);
  if(staged.replayed)return {...staged,own_effect:null};
  const after=staged.state,item=before.offer.item_id;
  const quantityOf=s=>s.inventory.find(i=>i.item_id===item)?.quantity??0;
  const quantity=quantityOf(after)-quantityOf(before);
  const a=totals(before.buyer),b=totals(after.buyer);
  const clean=a.clean_minor-b.clean_minor,dirty=a.dirty_minor-b.dirty_minor;
  ok(uint(quantity)&&quantity>0&&before.offer.stock-after.offer.stock===quantity&&
    uint(clean)&&uint(dirty)&&BigInt(clean)+BigInt(dirty)===BigInt(quantity)*BigInt(before.offer.unit_price_minor),
    'purchase effect mismatch');
  return {...staged,own_effect:Object.freeze({kind:'purchase',item_id:item,quantity,currency:before.offer.currency,
    unit_price_minor:before.offer.unit_price_minor,clean_spent_minor:clean,dirty_spent_minor:dirty})};
}
