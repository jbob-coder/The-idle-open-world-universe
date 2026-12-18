import assert from 'node:assert/strict';
import test from 'node:test';
import {instrument,gitBlob} from './trace_mixed_m1_m3_gameplay_review.mjs';
import {spawnSync} from 'node:child_process';
const fixture=`const gateway={readView:async()=>1,readFrame:async()=>2,submit:async()=>3};
const session={continue:async()=>4,refresh:async()=>5};
const opts={},store={read:()=>''},s={view:{revision:7}},activated={},withdrawn={};
const createM1aDemoGateway=()=>gateway;
createM1aDemoGateway(opts);createM1aDemoGateway(opts);
await session.refresh();await session.refresh();
const act=async row=>{await session.continue();${'await gateway.readView();'.repeat(18)}${'await gateway.readFrame();'.repeat(4)}await gateway.submit({choice_id:activated.source_choice_id,command_id:activated.command_id});await gateway.submit({choice_id:withdrawn.source_choice_id,command_id:withdrawn.command_id});};
await act('WAIT');const finalBytes=store.read();`;
function run(s){return spawnSync(process.execPath,['--input-type=module'],{input:instrument(s),encoding:'utf8'});}
test('git blob hash',()=>assert.equal(gitBlob(Buffer.from('hello\n')),'ce013625030ba8dba906f756967f9e9ca394464a'));
test('all anchors and ordered paired events',()=>{const r=run(fixture);assert.equal(r.status,0,r.stderr);const logs=r.stderr.trim().split('\n').map(JSON.parse);assert.equal(logs.length,58);for(let i=0;i<logs.length;i+=2){assert.equal(logs[i].event,'start');assert.equal(logs[i+1].event,'end');assert.equal(logs[i].id,logs[i+1].id);assert.ok(logs[i+1].ms>=0);}assert.ok(logs.some(x=>x.row==='WAIT'&&x.revision===7));});
test('changed anchor rejected',()=>assert.throws(()=>instrument(fixture.replace('await session.continue()','await session.refresh()')),/anchor mismatch/));
test('original rejection not swallowed',()=>{const r=run(fixture.replace('continue:async()=>4','continue:async()=>{throw Error("original failure")}'));assert.notEqual(r.status,0);assert.match(r.stderr,/original failure/);assert.match(r.stderr,/"event":"end","op":"session.continue"/);});
