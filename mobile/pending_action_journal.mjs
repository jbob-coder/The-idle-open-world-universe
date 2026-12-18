// Review-only journal adapter. The host owns one live session; the world gateway
// still validates prepared choices and committed receipts. No save migration.
const FORMAT='godseed-pending-action-v1', MAX=262144;
const exact=(o,keys)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const ok=(v,m)=>{if(!v)throw Error(m)};
const id=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(v);
export function createPendingActionJournal(storage,{worldMode,identity,expectedEpoch='E1'}){
 ok(typeof expectedEpoch==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(expectedEpoch)&&(worldMode==='clock'||expectedEpoch==='E1'),'invalid journal epoch');
 ok(['legacy','clock'].includes(worldMode)&&exact(identity,['name','appId','seed'])&&typeof identity.name==='string'&&/^[a-z0-9-]+\.db$/.test(identity.name)&&Number.isSafeInteger(identity.appId)&&identity.appId>0&&id(identity.seed),'invalid journal identity');
 ok(storage&&['getItemSync','setItemSync','removeItemSync'].every(k=>typeof storage[k]==='function'),'invalid journal storage');
 const scope={worldMode,name:identity.name,appId:identity.appId,seed:identity.seed};
 const key=worldMode==='legacy'?'godseed-b2-legacy-pending-v1':`godseed-pending:${scope.name}:${scope.seed}`;
 function checked(s){
  const fields=['world_id','epoch_id','actor_id','actor_visible_revision','choice_id','row_id','prepared_ms'];
  ok(exact(s,['view','selected','pending'])&&s.view&&typeof s.view==='object'&&!Array.isArray(s.view)&&
    exact(s.selected,fields)&&exact(s.pending,[...fields,'command_id'])&&
    ['world_id','epoch_id','actor_id','choice_id','row_id','command_id'].every(k=>id(s.pending[k]))&&
    ['actor_visible_revision','prepared_ms'].every(k=>Number.isSafeInteger(s.pending[k])&&s.pending[k]>=0),
    'invalid pending snapshot');
  for(const field of ['world_id','epoch_id','actor_id','actor_visible_revision'])ok(s.view[field]===s.pending[field]&&s.selected[field]===s.pending[field],'invalid pending scope');
  // Both developer previews have a fixed actor/world/epoch. Envelope
  // identity alone does not establish the scope of a restored snapshot.
  ok(s.pending.world_id==='M1A-FIX'&&s.pending.epoch_id===expectedEpoch&&s.pending.actor_id==='FIX-P','foreign pending actor scope');
  for(const field of ['choice_id','row_id','prepared_ms'])ok(s.selected[field]===s.pending[field],'invalid pending binding');
  return s;
 }
 function read(){
  const raw=storage.getItemSync(key);
  if(raw===null)return null;
  ok(typeof raw==='string'&&raw.length>0&&raw.length<=MAX,'invalid pending journal size');
  const record=JSON.parse(raw);
  // #157 used a raw snapshot in this one legacy key. Never accept raw clock data.
  if(worldMode==='legacy'&&exact(record,['view','selected','pending']))return checked(record);
  ok(exact(record,['format','identity','snapshot'])&&record.format===FORMAT&&exact(record.identity,Object.keys(scope))&&Object.keys(scope).every(k=>record.identity[k]===scope[k]),'foreign pending journal');
  return checked(record.snapshot);
 }
 function write(snapshot){
  const prior=read(); // Refuse to overwrite or erase malformed/foreign records.
  if(snapshot===null){storage.removeItemSync(key);return;}
  checked(snapshot);
  if(prior)ok(JSON.stringify(prior.pending)===JSON.stringify(snapshot.pending),'different pending action already exists');
  const raw=JSON.stringify({format:FORMAT,identity:scope,snapshot});
  ok(raw.length<=MAX,'invalid pending journal size');
  storage.setItemSync(key,raw);
 }
 return Object.freeze({read,write});
}
