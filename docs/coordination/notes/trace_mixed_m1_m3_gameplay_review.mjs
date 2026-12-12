// Diagnostic only: run the pinned, unchanged acceptance assertions with timing.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const RUNNER='docs/coordination/notes/check_mixed_m1_m3_gameplay_review.mjs';
const BLOB='22c8114d809e7ca53d737d8b6612646c905f05c4';
export function gitBlob(bytes){
  return createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
}
const prefix=`import {writeSync as traceWrite} from 'node:fs';
let traceRow='setup',traceRevision=null,traceSeq=0;
function traceEvent(event,op,id,ms){
  traceWrite(2,JSON.stringify({tag:'godseed-mixed-trace',event,op,id,row:traceRow,revision:traceRevision,ms})+'\\n');
}
async function traceAsync(op,fn){
  const id=++traceSeq,t=performance.now();traceEvent('start',op,id,null);
  try{return await fn();}finally{traceEvent('end',op,id,Math.round(performance.now()-t));}
}
function traceSync(op,fn){
  const id=++traceSeq,t=performance.now();traceEvent('start',op,id,null);
  try{return fn();}finally{traceEvent('end',op,id,Math.round(performance.now()-t));}
}
`;
export function instrument(source){
  function replace(from,to,count){
    const actual=source.split(from).length-1;
    if(actual!==count)throw Error(`trace anchor mismatch: ${from} (${actual}/${count})`);
    source=source.replaceAll(from,to);
  }
  replace('const act=async row=>{','const act=async row=>{\n   traceRow=row;traceRevision=s.view.revision;',1);
  replace('await gateway.readView()','await traceAsync("gateway.readView",()=>gateway.readView())',18);
  replace('await gateway.readFrame()','await traceAsync("gateway.readFrame",()=>gateway.readFrame())',4);
  replace('await session.continue()','await traceAsync("session.continue",()=>session.continue())',1);
  replace('await session.refresh()','await traceAsync("session.refresh",()=>session.refresh())',2);
  replace('createM1aDemoGateway(opts)','traceSync("gateway.open",()=>createM1aDemoGateway(opts))',2);
  for(const name of ['activated','withdrawn']){
    const call=`gateway.submit({choice_id:${name}.source_choice_id,command_id:${name}.command_id})`;
    replace('await '+call,`await traceAsync("gateway.retry",()=>${call})`,1);
  }
  replace('const finalBytes=store.read()','traceRow="cold-reopen";traceRevision=s.view.revision;\n const finalBytes=store.read()',1);
  return prefix+source;
}
export async function main(){
  if(!process.env.GODSEED_CHECKOUT)throw Error('GODSEED_CHECKOUT is required');
  const bytes=readFileSync(resolve(process.env.GODSEED_CHECKOUT,RUNNER));
  if(gitBlob(bytes)!==BLOB)throw Error('mixed runner blob changed; review trace anchors before execution');
  const code=instrument(bytes.toString('utf8'));
  // No node --test child buffering, temporary file, save, or runtime changes.
  await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)await main();
