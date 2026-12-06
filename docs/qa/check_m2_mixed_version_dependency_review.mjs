// Review-only exact-source regression harness, not a new controller or host.
// Set GODSEED_V1_CONTROLLER_PATH to #291 tools/narrative_player_flow.mjs
// and GODSEED_MIXED_CONTROLLER_PATH to #284 tools/narrative_player_flow.mjs.
// node --test docs/qa/check_m2_mixed_version_dependency_review.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
function pinned(path,sha){
  assert(path,'missing pinned controller path');
  const b=readFileSync(path);
  assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha);
  return b.toString('utf8');
}
const v1=pinned(process.env.GODSEED_V1_CONTROLLER_PATH,'4f2b6ada1ab2db819e7b281db1deb0cca8e01635');
const mixed=pinned(process.env.GODSEED_MIXED_CONTROLLER_PATH,'076ad2f13b67f2119149d326b48a4648f0d48ab6');

// Local review patch: preserve ALL current strict snapshot and envelope
// checks. Port only the prospective narrative-version semantics from #284.
// This is not approval of mixed-root admission, migration, or any ability row.
function candidateFromCurrent(source) {
  const replace=(old,next)=>{
    if(source.split(old).length!==2)throw Error('unexpected source pin: '+old);
    source=source.replace(old,next);
  };
  replace("if (receipt.content_version === 'm1a-demo-v1' &&",
    "if (['m1a-demo-v1','m1a-demo-v2'].includes(receipt.content_version) &&");
  replace("function recoverHistory(receipts, view) {","function recoverHistory(receipts, view, narrativeVersionReview=false) {");
  replace("let end = null;","let end = null, seenV2=false;");
  replace("raw.content_version !== 'm1a-demo-v1' ||",
    "(raw.content_version !== 'm1a-demo-v1' && !(narrativeVersionReview && raw.content_version === 'm1a-demo-v2')) ||\n        (seenV2 && raw.content_version !== 'm1a-demo-v2') ||");
  replace("const receipt = validateM1aScopedReceipt(raw,","if (raw.content_version === 'm1a-demo-v2') seenV2=true;\n    const receipt = validateM1aScopedReceipt(raw,");
  replace("recoverHistory(response.receipts, next)","recoverHistory(response.receipts, next, gateway.narrativeVersionReview===true)");
  replace("receipt.content_version !== 'm1a-demo-v1')\n      fail('invalid framed receipt version');",
    "receipt.content_version !== (gateway.narrativeVersionReview===true?'m1a-demo-v2':'m1a-demo-v1'))\n      fail('invalid framed receipt version');");
  replace("(receipt.content_version === 'm1a-demo-v1' ? nextView.now_ms",
    "(['m1a-demo-v1','m1a-demo-v2'].includes(receipt.content_version) ? nextView.now_ms");
  return source;
}
function load(source) {
  // Pinned test sources, not a runtime loader or untrusted executable content.
  return new Function(source.replace(/^export /gm,'')+'\nreturn {createNarrativePlayerFlow,validateM1aScopedReceipt};')();
}
function registerTests({current,older,adapted,test,assert}) {
  const scope={world_id:'W',epoch_id:'E',actor_id:'A'};
  const version='ActorViewM1A-v1';
  const makeView=(rev=0,time=100,choices=[])=>({version,...scope,actor_visible_revision:rev,
    now_ms:time,calendar_version:'gregorian-ms-v1',display_date:'test',
    location:{anchor_id:'LOC'},own_status:{},visible_facts:[],known_capabilities:[],active_activity:null,choices});
  const binding=(i=0)=>({...scope,actor_visible_revision:i,command_id:'C'+i,
    choice_id:'WAIT-'+i,row_id:'WAIT',prepared_ms:100+i});
  const receipt=(i=0,v='m1a-demo-v1')=>({receipt_id:'RCPT-C'+i,command_id:'C'+i,...scope,
    source_choice_id:'WAIT-'+i,source_row_id:'WAIT',start_ms:100+i,end_ms:101+i,
    outcome:'completed',visible_event_ids:['EV'+i],observed_facts:[],own_effects:[],
    visible_counterparty_response:null,activity_view:null,resulting_public_head:{actor_visible_revision:i+1},content_version:v});
  const choice=(i=0)=>({...scope,actor_visible_revision:i,choice_id:'WAIT-'+i,row_id:'WAIT',row_version:'m1a-demo-v1',
    prepared_ms:100+i,expires_ms:200+i,label:'Wait',preview:{kind:'unresolved'},warnings:[]});
  const baseGateway=patch=>({readView:async()=>makeView(),submit:async()=>({status:'pending'}),
    reconcile:async()=>({status:'pending'}),...patch});
  const flow=(api,gateway,saved=null)=>api.createNarrativePlayerFlow({gateway:baseGateway(gateway),newCommandId:()=> 'C0',saved});
  const variants=[
    ['getter',()=>{let n=0;const o={};Object.defineProperty(o,'display_name',{enumerable:true,get(){return ++n===1?'Jack':'PRIVATE';}});return {...makeView(),own_status:o};}],
    ['nonenumerable',()=>{const v=makeView();Object.defineProperty(v.own_status,'private',{value:'PRIVATE',enumerable:false});return v;}],
    ['custom prototype',()=>({...makeView(),own_status:Object.create({private:'PRIVATE'})})],
    ['sparse capability',()=>({...makeView(),known_capabilities:Array(1)})],
    ['hidden toJSON',()=>{const v=makeView();Object.defineProperty(v.own_status,'toJSON',{value:()=>({private:'PRIVATE'}),enumerable:false});return v;}]
  ];
  test('all three controllers accept plain view',async()=>{
    for(const api of [current,older,adapted])assert.deepEqual((await flow(api,{}).refresh()).view,makeView());
  });
  for(const [name,make] of variants) {
    test('regression '+name+': older mixed accepts, current and adaptation reject',async()=>{
      assert((await flow(older,{readView:async()=>make()}).refresh()).view);
      for(const api of [current,adapted]){
        const f=flow(api,{readView:async()=>make()});
        await assert.rejects(()=>f.refresh(),/invalid actor view/);
        assert.equal(f.state().view,null);
      }
    });
  }
  test('older mixed serialization hooks expose private value, adapted never publishes it',async()=>{
    for(const name of ['getter','hidden toJSON']){
      const make=variants.find(x=>x[0]===name)[1];
      const s=await flow(older,{readView:async()=>make()}).refresh();
      assert(JSON.stringify(s.view.own_status).includes('PRIVATE'));
      const f=flow(adapted,{readView:async()=>make()});
      await assert.rejects(()=>f.refresh());assert.equal(f.state().view,null);
    }
  });
  test('saved presentation with serialization hook rejected on restore',()=>{
    const make=variants.find(x=>x[0]==='hidden toJSON')[1];
    assert(flow(older,{}, {view:make(),selected:null,pending:null}));
    for(const api of [current,adapted])assert.throws(()=>flow(api,{}, {view:make(),selected:null,pending:null}),/invalid saved presentation state/);
  });
  test('receipt serialization hook rejected before history publication',()=>{
    function hostile(){
      const r=receipt();Object.defineProperty(r,'toJSON',{value:()=>({...receipt(),private:'PRIVATE'}),enumerable:false});return r;
    }
    assert.equal(older.validateM1aScopedReceipt(hostile(),binding()).private,'PRIVATE');
    for(const api of [current,adapted])assert.throws(()=>api.validateM1aScopedReceipt(hostile(),binding()),/invalid scoped receipt/);
  });
  test('legacy frame bytes and rendered history remain identical',async()=>{
    const rs=[receipt(0),receipt(1)], g={readFrame:async()=>({view:makeView(2,102),receipts:rs})};
    const a=await flow(current,g).refresh(),b=await flow(adapted,g).refresh();
    assert.deepEqual(a,b);
    assert.deepEqual(b.segments.map(s=>s.receipt_bytes),rs.map(r=>JSON.stringify(r)));
  });
  test('mixed frame allowed only in explicit review mode; no historical relabel',async()=>{
    const rs=[receipt(0),receipt(1,'m1a-demo-v2')],g={narrativeVersionReview:true,readFrame:async()=>({view:makeView(2,102),receipts:rs})};
    const a=await flow(adapted,g).refresh();
    assert.deepEqual(a.segments.map(x=>x.content_version),['m1a-demo-v1','m1a-demo-v2']);
    assert.deepEqual(a.segments.map(x=>x.receipt_bytes),rs.map(r=>JSON.stringify(r)));
    await assert.rejects(()=>flow(adapted,{...g,narrativeVersionReview:false}).refresh(),/invalid committed history chain/);
    await assert.rejects(()=>flow(current,g).refresh(),/invalid committed history chain/);
  });
  test('review frame rejects downgrade, unknown version, zero duration',async()=>{
    for(const rs of [[receipt(0,'m1a-demo-v2'),receipt(1)],[receipt(0,'future-unknown'),receipt(1,'m1a-demo-v2')],
      [receipt(0),{...receipt(1,'m1a-demo-v2'),end_ms:101}]]){
      await assert.rejects(()=>flow(adapted,{narrativeVersionReview:true,readFrame:async()=>({view:makeView(2,102),receipts:rs})}).refresh());
    }
  });
  test('v2 receipt enforces exact prepared revision/time/positive interval',()=>{
    const r=receipt(0,'m1a-demo-v2');
    assert.deepEqual(adapted.validateM1aScopedReceipt(r,binding()),r);
    for(const patch of [{start_ms:101,end_ms:102},{end_ms:100},{resulting_public_head:{actor_visible_revision:0}}])
      assert.throws(()=>adapted.validateM1aScopedReceipt({...r,...patch},binding()),/invalid scoped receipt binding/);
  });
  test('v2 live acknowledgement commits once and refresh preserves mixed version',async()=>{
    const r=receipt(0,'m1a-demo-v2');let done=false;
    const f=flow(adapted,{narrativeVersionReview:true,
      readFrame:async()=>done?{view:makeView(1,101),receipts:[r]}:{view:makeView(0,100,[choice()]),receipts:[]},
      submit:async()=>{done=true;return {status:'committed',receipt:r,view:makeView(1,101)};}});
    await f.refresh();f.select('WAIT-0');assert.equal((await f.continueSelection()).status,'committed');
    const before=f.state();assert.equal(before.segments.length,1);
    assert.deepEqual(await f.refresh(),before);
  });
  test('malformed live acknowledgement retains exact pending command and no history',async()=>{
    const f=flow(adapted,{narrativeVersionReview:true,
      readFrame:async()=>({view:makeView(0,100,[choice()]),receipts:[]}),
      submit:async()=>({status:'committed',receipt:receipt(0,'m1a-demo-v2'),unexpected:'PRIVATE'})});
    await f.refresh();f.select('WAIT-0');await assert.rejects(()=>f.continueSelection(),/invalid gateway result envelope/);
    assert.equal(f.state().pending.command_id,'C0');assert.equal(f.state().segments.length,0);
  });
  test('new receipt version in wrong mode or mismatched public head retains pending',async()=>{
    for(const [review,r,v] of [[false,receipt(0,'m1a-demo-v2'),makeView(1,101)],[true,receipt(),makeView(1,101)],[true,receipt(0,'m1a-demo-v2'),makeView(1,102)]]){
      const f=flow(adapted,{narrativeVersionReview:review,
        readFrame:async()=>({view:makeView(0,100,[choice()]),receipts:[]}),submit:async()=>({status:'committed',receipt:r,view:v})});
      await f.refresh();f.select('WAIT-0');await assert.rejects(()=>f.continueSelection());
      assert.equal(f.state().pending.command_id,'C0');assert.equal(f.state().segments.length,0);
    }
  });
}

registerTests({current:load(v1),older:load(mixed),adapted:load(candidateFromCurrent(v1)),test,assert});
