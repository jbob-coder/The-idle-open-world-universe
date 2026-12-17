// Review candidate: rebuild an actor-scoped presentation index from a trusted,
// immutable committed segment prefix. This never submits a gameplay command.
// The gateway must authenticate the current scope, pin the source prefix, and
// invalidate this handle on epoch change. All methods are trusted internal API.
import {openTranscriptCursor,MAX_PAGE_SIZE} from './transcript_projection.mjs';
const require=(ok,message)=>{if(!ok)throw Error(message)};

export function createTranscriptReconciler(scope,through,index,readCommitted){
  const pinned=openTranscriptCursor(scope,through);
  const bound=Object.freeze({world_id:pinned.world_id,epoch_id:pinned.epoch_id,actor_id:pinned.actor_id});
  require(index&&['cursor','append','read'].every(k=>typeof index[k]==='function')&&typeof readCommitted==='function','invalid reconciliation dependencies');
  let verified=0,busy=false;
  const checkHead=()=>{
    const h=index.cursor(bound).through;
    require(Number.isSafeInteger(h)&&h>=verified&&h<=through,'index/source prefix mismatch; refresh or rebuild');
  };
  checkHead();
  // Reopening starts verification at zero, not at the cache's untrusted head.
  const status=()=>Object.freeze({verified,through,done:verified===through,read_cursor:openTranscriptCursor(bound,verified)});
  function step(limit=MAX_PAGE_SIZE){
    require(!busy,'reconciliation already running');
    require(Number.isSafeInteger(limit)&&limit>=1&&limit<=MAX_PAGE_SIZE,'invalid reconciliation budget');
    busy=true;
    try{
      checkHead();
      const count=Math.min(limit,through-verified);
      if(!count)return status();
      const cursor=Object.freeze({...pinned,after:verified});
      const rows=readCommitted(cursor,count);
      require(Array.isArray(rows)&&rows.length===count,'incomplete committed prefix page');
      require(rows.every((r,i)=>r&&r.ordinal===verified+i+1),'unexpected committed segment order');
      // Exact existing rows are replayed; divergent rows, duplicate identities,
      // gaps, private fields and unavailable content fail before publication.
      const result=index.append(bound,rows);
      require(Number.isSafeInteger(result.through)&&result.through>=verified+count&&result.through<=through,'index/source prefix changed');
      verified+=count;
      return status();
    }finally{busy=false}
  }
  function read(cursor,limit){
    require(!busy,'reconciliation already running');
    require(cursor&&Number.isSafeInteger(cursor.through)&&cursor.through<=verified,'unverified presentation prefix');
    checkHead();
    return index.read(bound,cursor,limit);
  }
  return Object.freeze({status,step,read});
}
