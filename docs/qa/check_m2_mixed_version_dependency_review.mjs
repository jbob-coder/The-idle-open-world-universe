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
  replace("function recoverHistory(receipts, view) {", 
    "function versionAt(boundary,index) { return boundary!==null&&index>=boundary?'m1a-demo-v2':'m1a-demo-v1'; }\nfunction recoverHistory(receipts, view, boundary) {\n  if(boundary!==null&&(!ms(boundary)||boundary>view.actor_visible_revision)) fail('invalid narrative activation boundary');");
  replace("raw.content_version !== 'm1a-demo-v1' ||",
    "raw.content_version !== versionAt(boundary,i) ||");
  // Capture a detached scope and boundary for ONE admitted root/session.
  // Fixture inputs only; actual root authentication is the host's responsibility.
  replace("let view = null, restoredView = null, selected = null, pending = null;",
    "const review=gateway.narrativeVersionReview===true;\n  const boundary=review?gateway.narrativeActivationRevision:null;\n  if(review&&(!ms(boundary)||typeof gateway.readFrame!=='function')) fail('invalid narrative activation boundary');\n  const admittedScope=review?snapshotData(gateway.narrativeReviewScope,'invalid narrative review scope'):null;\n  const scopeFields=['world_id','epoch_id','actor_id'];\n  if(review&&(!keys(admittedScope,scopeFields)||!scopeFields.every(k=>id(admittedScope[k])))) fail('invalid narrative review scope');\n  const requireReviewScope=value=>{if(review&&!scopeFields.every(k=>value[k]===admittedScope[k])) fail('foreign narrative review scope');};\n  let view = null, restoredView = null, selected = null, pending = null;");
  replace("restoredView = saved.view === null ? null : checkView(saved.view);",
    "restoredView = saved.view === null ? null : checkView(saved.view);\n    if(restoredView!==null) requireReviewScope(restoredView);");
  replace("const next = checkView(framed ? response.view : response);",
    "const next = checkView(framed ? response.view : response);\n    requireReviewScope(next);");
  replace("const receipt = checkReceipt(result.receipt, pending);",
    "const receipt = checkReceipt(result.receipt, pending);\n    requireReviewScope(receipt);");
  // Review mode requires complete frames throughout the admitted session.
  replace("const framed = typeof gateway.readFrame === 'function';",
    "if(review&&typeof gateway.readFrame!=='function') fail('missing required narrative frame');\n    const framed = typeof gateway.readFrame === 'function';");
  replace("if (typeof gateway.readFrame === 'function' && receipt.content_version",
    "if ((review || typeof gateway.readFrame === 'function') && receipt.content_version");
  replace("recoverHistory(response.receipts, next)","recoverHistory(response.receipts, next, boundary)");
  replace("receipt.content_version !== 'm1a-demo-v1')\n      fail('invalid framed receipt version');",
    "receipt.content_version !== versionAt(boundary,pending.actor_visible_revision))\n      fail('invalid framed receipt version');");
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
    reconcile:async()=>({status:'pending'}),narrativeReviewScope:{...scope},...patch});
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
    const rs=[receipt(0),receipt(1,'m1a-demo-v2')],g={narrativeVersionReview:true,narrativeActivationRevision:1,readFrame:async()=>({view:makeView(2,102),receipts:rs})};
    const a=await flow(adapted,g).refresh();
    assert.deepEqual(a.segments.map(x=>x.content_version),['m1a-demo-v1','m1a-demo-v2']);
    assert.deepEqual(a.segments.map(x=>x.receipt_bytes),rs.map(r=>JSON.stringify(r)));
    await assert.rejects(()=>flow(adapted,{...g,narrativeVersionReview:false}).refresh(),/invalid committed history chain/);
    await assert.rejects(()=>flow(current,g).refresh(),/invalid committed history chain/);
  });
  test('review frame rejects downgrade, unknown version, zero duration',async()=>{
    for(const rs of [[receipt(0,'m1a-demo-v2'),receipt(1)],[receipt(0,'future-unknown'),receipt(1,'m1a-demo-v2')],
      [receipt(0),{...receipt(1,'m1a-demo-v2'),end_ms:101}]]){
      await assert.rejects(()=>flow(adapted,{narrativeVersionReview:true,narrativeActivationRevision:1,readFrame:async()=>({view:makeView(2,102),receipts:rs})}).refresh());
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
    const f=flow(adapted,{narrativeVersionReview:true,narrativeActivationRevision:0,
      readFrame:async()=>done?{view:makeView(1,101),receipts:[r]}:{view:makeView(0,100,[choice()]),receipts:[]},
      submit:async()=>{done=true;return {status:'committed',receipt:r,view:makeView(1,101)};}});
    await f.refresh();f.select('WAIT-0');assert.equal((await f.continueSelection()).status,'committed');
    const before=f.state();assert.equal(before.segments.length,1);
    assert.deepEqual(await f.refresh(),before);
  });
  test('malformed live acknowledgement retains exact pending command and no history',async()=>{
    const f=flow(adapted,{narrativeVersionReview:true,narrativeActivationRevision:0,
      readFrame:async()=>({view:makeView(0,100,[choice()]),receipts:[]}),
      submit:async()=>({status:'committed',receipt:receipt(0,'m1a-demo-v2'),unexpected:'PRIVATE'})});
    await f.refresh();f.select('WAIT-0');await assert.rejects(()=>f.continueSelection(),/invalid gateway result envelope/);
    assert.equal(f.state().pending.command_id,'C0');assert.equal(f.state().segments.length,0);
  });
  test('new receipt version in wrong mode or mismatched public head retains pending',async()=>{
    for(const [review,r,v] of [[false,receipt(0,'m1a-demo-v2'),makeView(1,101)],[true,receipt(),makeView(1,101)],[true,receipt(0,'m1a-demo-v2'),makeView(1,102)]]){
      const f=flow(adapted,{narrativeVersionReview:review,narrativeActivationRevision:0,
        readFrame:async()=>({view:makeView(0,100,[choice()]),receipts:[]}),submit:async()=>({status:'committed',receipt:r,view:v})});
      await f.refresh();f.select('WAIT-0');await assert.rejects(()=>f.continueSelection());
      assert.equal(f.state().pending.command_id,'C0');assert.equal(f.state().segments.length,0);
    }
  });
  test('exact immutable boundary accepts only the correct version at each index',async()=>{
    for(const [B,versions] of [[0,['m1a-demo-v2','m1a-demo-v2']],[1,['m1a-demo-v1','m1a-demo-v2']],[2,['m1a-demo-v1','m1a-demo-v1']]]){
      const rs=versions.map((v,i)=>receipt(i,v));
      const f=flow(adapted,{narrativeVersionReview:true,narrativeActivationRevision:B,readFrame:async()=>({view:makeView(2,102),receipts:rs})});
      assert.deepEqual((await f.refresh()).segments.map(s=>s.receipt_bytes),rs.map(r=>JSON.stringify(r)));
    }
  });
  test('early and late versions rejected even when chain is monotonic',async()=>{
    for(const v of ['m1a-demo-v1','m1a-demo-v2']){
      const f=flow(adapted,{narrativeVersionReview:true,narrativeActivationRevision:1,readFrame:async()=>({view:makeView(2,102),receipts:[receipt(0,v),receipt(1,v)]})});
      await assert.rejects(()=>f.refresh(),/invalid committed history chain/);
      assert.equal(f.state().segments.length,0);
    }
  });
  test('missing, malformed and future activation boundary rejected',async()=>{
    for(const B of [undefined,-1,0.5,Infinity,'1']){
      assert.throws(()=>flow(adapted,{narrativeVersionReview:true,narrativeActivationRevision:B,readFrame:async()=>({view:makeView(),receipts:[]})}),/invalid narrative activation boundary/);
    }
    const f=flow(adapted,{narrativeVersionReview:true,narrativeActivationRevision:3,readFrame:async()=>({view:makeView(2,102),receipts:[receipt(0),receipt(1)]})});
    await assert.rejects(()=>f.refresh(),/invalid narrative activation boundary/);
  });
  test('lost acknowledgement resolves only the correctly versioned historical receipt',async()=>{
    for(const index of [0,1]){
      const selected={...binding(index)};delete selected.command_id;
      const saved={view:makeView(index,100+index,[choice(index)]),selected,pending:binding(index)};
      const rs=[receipt(0),receipt(1,'m1a-demo-v2')];
      const f=flow(adapted,{narrativeVersionReview:true,narrativeActivationRevision:1,readFrame:async()=>({view:makeView(2,102),receipts:rs})},saved);
      const s=await f.refresh();assert.equal(s.pending,null);assert.equal(s.segments.length,2);
      assert.equal(s.segments[index].content_version,rs[index].content_version);
    }
  });
  test('wrong-version lost acknowledgement preserves pending snapshot and history',async()=>{
    for(const index of [0,1]){
      const selected={...binding(index)};delete selected.command_id;
      const saved={view:makeView(index,100+index,[choice(index)]),selected,pending:binding(index)};
      const wrong=index===0?'m1a-demo-v2':'m1a-demo-v1';
      const f=flow(adapted,{narrativeVersionReview:true,narrativeActivationRevision:1,readFrame:async()=>({view:makeView(2,102),receipts:[receipt(0,wrong),receipt(1,wrong)]})},saved);
      await assert.rejects(()=>f.refresh(),/invalid committed history chain/);
      assert.deepEqual(f.snapshot(),saved);assert.equal(f.state().segments.length,0);
    }
  });
  test('captured boundary cannot be moved by later gateway property changes',async()=>{
    const g=baseGateway({narrativeVersionReview:true,narrativeActivationRevision:1,readFrame:async()=>({view:makeView(2,102),receipts:[receipt(0),receipt(1,'m1a-demo-v2')]})});
    const f=adapted.createNarrativePlayerFlow({gateway:g,newCommandId:()=> 'C0'});
    const before=await f.refresh();
    g.narrativeActivationRevision=0;
    assert.deepEqual(await f.refresh(),before);
  });
  test('explicit null boundary rejected in review mode but legacy null still allowed',async()=>{
    const g={narrativeActivationRevision:null,readFrame:async()=>({view:makeView(),receipts:[]})};
    assert.throws(()=>flow(adapted,{...g,narrativeVersionReview:true}),/invalid narrative activation boundary/);
    assert.equal((await flow(adapted,g).refresh()).view.actor_visible_revision,0);
  });
  test('review scope must contain exactly three plain valid identifiers',()=>{
    const g={narrativeVersionReview:true,narrativeActivationRevision:0,readFrame:async()=>({view:makeView(),receipts:[]})};
    const hook={...scope};Object.defineProperty(hook,'actor_id',{enumerable:true,get(){throw Error('getter invoked');}});
    for(const bad of [null,undefined,{}, {...scope,actor_id:''},{...scope,extra:'x'},hook])
      assert.throws(()=>flow(adapted,{...g,narrativeReviewScope:bad}),/invalid narrative review scope/);
  });
  test('foreign initial world epoch or actor rejected before publishing a view',async()=>{
    for(const k of Object.keys(scope)){
      const f=flow(adapted,{narrativeVersionReview:true,narrativeActivationRevision:0,readFrame:async()=>({view:{...makeView(),[k]:'FOREIGN'},receipts:[]})});
      await assert.rejects(()=>f.refresh(),/foreign narrative review scope/);
      assert.equal(f.state().view,null);assert.equal(f.state().segments.length,0);
    }
  });
  test('foreign replacement frame cannot clear a previously accepted history',async()=>{
    let foreign=false;const rs=[receipt(0,'m1a-demo-v2')];
    const f=flow(adapted,{narrativeVersionReview:true,narrativeActivationRevision:0,readFrame:async()=>({view:{...makeView(1,101),epoch_id:foreign?'FOREIGN':'E'},receipts:rs.map(r=>({...r,epoch_id:foreign?'FOREIGN':'E'}))})});
    const before=await f.refresh();foreign=true;
    await assert.rejects(()=>f.refresh(),/foreign narrative review scope/);assert.deepEqual(f.state(),before);
  });
  test('foreign saved view and pending scope rejected at construction',()=>{
    const g={narrativeVersionReview:true,narrativeActivationRevision:0,readFrame:async()=>({view:makeView(),receipts:[]})};
    for(const k of Object.keys(scope)){
      const v={...makeView(0,100,[{...choice(),[k]:'FOREIGN'}]),[k]:'FOREIGN'};
      const pending={...binding(),[k]:'FOREIGN'},selected={...pending};delete selected.command_id;
      assert.throws(()=>flow(adapted,g,{view:v,selected,pending}),/foreign narrative review scope/);
    }
  });
  test('mutating gateway scope and boundary cannot move the admitted root',async()=>{
    let foreign=false;
    const g=baseGateway({narrativeVersionReview:true,narrativeActivationRevision:0,
      readFrame:async()=>({view:{...makeView(),actor_id:foreign?'FOREIGN':'A'},receipts:[]})});
    const f=adapted.createNarrativePlayerFlow({gateway:g,newCommandId:()=> 'C0'});
    const before=await f.refresh();g.narrativeReviewScope.actor_id='FOREIGN';g.narrativeActivationRevision=1;foreign=true;
    await assert.rejects(()=>f.refresh(),/foreign narrative review scope/);assert.deepEqual(f.state(),before);
  });
  test('foreign acknowledgement retains the original pending command and snapshot',async()=>{
    const f=flow(adapted,{narrativeVersionReview:true,narrativeActivationRevision:0,
      readFrame:async()=>({view:makeView(0,100,[choice()]),receipts:[]}),
      submit:async()=>({status:'committed',receipt:{...receipt(0,'m1a-demo-v2'),epoch_id:'FOREIGN'},view:{...makeView(1,101),epoch_id:'FOREIGN'}})});
    await f.refresh();f.select('WAIT-0');await assert.rejects(()=>f.continueSelection());
    assert.deepEqual(f.state().pending,binding());assert.equal(f.state().segments.length,0);
  });
  test('same admitted scope can continue from legacy history across exact boundary',async()=>{
    let later=false;const r0=receipt(),r1=receipt(1,'m1a-demo-v2');
    const f=flow(adapted,{narrativeVersionReview:true,narrativeActivationRevision:1,
      readFrame:async()=>later?{view:makeView(2,102),receipts:[r0,r1]}:{view:makeView(1,101),receipts:[r0]}});
    const before=await f.refresh();later=true;const after=await f.refresh();
    assert.deepEqual(after.segments[0],before.segments[0]);assert.deepEqual(after.segments.map(s=>s.content_version),['m1a-demo-v1','m1a-demo-v2']);
  });
  test('loss of framed read capability cannot downgrade refresh to bare view',async()=>{
    const g=baseGateway({narrativeVersionReview:true,narrativeActivationRevision:0,
      readFrame:async()=>({view:makeView(0,100,[choice()]),receipts:[]}),
      readView:async()=>makeView(1,101)});
    const f=adapted.createNarrativePlayerFlow({gateway:g,newCommandId:()=> 'C0'});
    const before=await f.refresh();
    delete g.readFrame;
    await assert.rejects(()=>f.refresh(),/missing required narrative frame/);
    assert.deepEqual(f.state(),before);
  });
  test('loss of frame capability cannot admit unknown version acknowledgement',async()=>{
    const g=baseGateway({narrativeVersionReview:true,narrativeActivationRevision:0,
      readFrame:async()=>({view:makeView(0,100,[choice()]),receipts:[]}),
      submit:async()=>({status:'committed',receipt:receipt(0,'future-unknown'),view:makeView(1,101)})});
    const f=adapted.createNarrativePlayerFlow({gateway:g,newCommandId:()=> 'C0'});
    await f.refresh();f.select('WAIT-0');delete g.readFrame;
    await assert.rejects(()=>f.continueSelection(),/invalid framed receipt version/);
    assert.deepEqual(f.state().pending,binding());assert.equal(f.state().segments.length,0);
  });
  test('missing-frame retry preserves exact pending command and never resubmits',async()=>{
    let calls=0;
    const g=baseGateway({narrativeVersionReview:true,narrativeActivationRevision:0,
      readFrame:async()=>({view:makeView(0,100,[choice()]),receipts:[]}),
      submit:async()=>{calls++;return {status:'pending'};}});
    const f=adapted.createNarrativePlayerFlow({gateway:g,newCommandId:()=> 'C0'});
    await f.refresh();f.select('WAIT-0');await f.continueSelection();const before=f.snapshot();delete g.readFrame;
    assert.equal((await f.retryPending()).status,'pending');
    assert.equal(calls,1);assert.deepEqual(f.snapshot(),before);
  });
  test('restored frame capability can resolve pending without history duplication',async()=>{
    const r=receipt(0,'m1a-demo-v2');
    const g=baseGateway({narrativeVersionReview:true,narrativeActivationRevision:0,
      readFrame:async()=>({view:makeView(0,100,[choice()]),receipts:[]}),
      submit:async()=>({status:'pending'})});
    const f=adapted.createNarrativePlayerFlow({gateway:g,newCommandId:()=> 'C0'});
    await f.refresh();f.select('WAIT-0');await f.continueSelection();delete g.readFrame;
    assert.equal((await f.retryPending()).status,'pending');
    g.readFrame=async()=>({view:makeView(1,101),receipts:[r]});
    assert.equal((await f.retryPending()).status,'resolved');
    assert.equal(f.state().pending,null);assert.equal(f.state().segments.length,1);
    assert.deepEqual((await f.refresh()).segments.map(s=>s.receipt_bytes),[JSON.stringify(r)]);
  });
  test('legacy bare-view refresh remains available without a review frame',async()=>{
    const f=flow(adapted,{readView:async()=>makeView(1,101)});
    const s=await f.refresh();assert.equal(s.view.actor_visible_revision,1);assert.equal(s.segments.length,0);
  });
}

registerTests({current:load(v1),older:load(mixed),adapted:load(candidateFromCurrent(v1)),test,assert});
