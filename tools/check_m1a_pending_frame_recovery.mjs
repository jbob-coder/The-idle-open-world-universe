// Regression for #127: pending Continue recovery from an authoritative frame.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createNarrativePlayerFlow as create} from './narrative_player_flow.mjs';

const view=rev=>({version:'ActorViewM1A-v1',world_id:'W',epoch_id:'E',actor_id:'P',
  actor_visible_revision:rev,now_ms:rev*5000,calendar_version:'gregorian-ms-v1',
  display_date:'date',location:{anchor_id:'B2'},own_status:{},visible_facts:[],
  known_capabilities:[],active_activity:null,choices:[{choice_id:'WAIT-'+rev,row_id:'WAIT',
    row_version:'v1',actor_id:'P',world_id:'W',epoch_id:'E',actor_visible_revision:rev,
    prepared_ms:rev*5000,expires_ms:rev*5000+5000,label:'Wait',
    preview:{kind:'conditional'},warnings:[]}]});
const receipt=(command='C1',row='WAIT')=>({receipt_id:'RCPT-'+command,command_id:command,
  world_id:'W',epoch_id:'E',actor_id:'P',source_choice_id:row+'-0',source_row_id:row,
  start_ms:0,end_ms:5000,outcome:'completed',visible_event_ids:['V1'],observed_facts:[],
  own_effects:[],visible_counterparty_response:null,activity_view:null,
  resulting_public_head:{actor_visible_revision:1},content_version:'m1a-demo-v1'});

for(const mode of ['lost-ack','other-command','mismatched-binding','delayed-ack','legacy']){
  test('pending frame recovery: '+mode,async()=>{
    let rev=0,resolve;
    const unrelated=mode==='other-command'||mode==='legacy';
    const rcpt=receipt(unrelated?'OTHER':'C1',mode==='mismatched-binding'?'TRAVEL':'WAIT');
    const gateway={
      readView:async()=>view(rev),
      submit:async()=>{
        rev=1;
        if(mode==='delayed-ack')return new Promise(r=>resolve=r);
        throw Error('lost response');
      },
      reconcile:async()=>unrelated?{status:'rejected'}:{status:'committed',receipt:rcpt}
    };
    if(mode!=='legacy')gateway.readFrame=async()=>({view:view(rev),receipts:rev?[rcpt]:[]});
    const p=create({gateway,newCommandId:()=> 'C1'});
    await p.refresh();
    p.select('WAIT-0');
    const inFlight=p.continueSelection();
    if(mode!=='delayed-ack')assert.equal((await inFlight).status,'uncertain');
    if(mode==='mismatched-binding'){
      const before=p.snapshot();
      await assert.rejects(()=>p.refresh(),/invalid scoped receipt/);
      assert.deepEqual(p.snapshot(),before);
      assert.equal(p.state().segments.length,0);
    }else if(unrelated){
      const state=await p.refresh();
      assert.ok(state.pending&&state.selected);
      assert.equal(state.view.actor_visible_revision,1);
      assert.equal(p.snapshot().view.actor_visible_revision,0);
      const restored=create({gateway,newCommandId:()=> 'C2',saved:p.snapshot()});
      await restored.refresh();
      assert.equal((await restored.reconcile()).status,'rejected');
      assert.equal((await restored.refresh()).view.actor_visible_revision,1);
    }else{
      const state=await p.refresh();
      assert.equal(state.pending,null);
      assert.equal(state.selected,null);
      assert.equal(state.segments.length,1);
      assert.equal(state.view.actor_visible_revision,1);
      const restored=create({gateway,newCommandId:()=> 'C2',saved:p.snapshot()});
      assert.equal((await restored.refresh()).segments.length,1);
      if(mode==='delayed-ack'){
        resolve({status:'committed',receipt:rcpt});
        assert.equal((await inFlight).status,'stale');
        assert.equal(p.state().segments.length,1);
      }
    }
  });
}
