// Offline inactive content preview. No model, network, gameplay authority or publication.
export function compileAuthoredInteractionDraft(fixture,catalog){
  const fail=()=>{throw new TypeError("invalid inactive interaction content")};
  const record=(o,keys)=>{
    if(!o||typeof o!=="object"||Array.isArray(o)||![Object.prototype,null].includes(Object.getPrototypeOf(o)))fail();
    const d=Object.getOwnPropertyDescriptors(o);
    if(Reflect.ownKeys(d).length!==keys.length||!keys.every(k=>Object.hasOwn(d,k)&&d[k].enumerable&&Object.hasOwn(d[k],"value")))fail();
    return Object.fromEntries(keys.map(k=>[k,d[k].value]));
  };
  if(!fixture||fixture.status!=="draft_inactive"||!Array.isArray(fixture.rows))fail();
  const root=record(catalog,["version","source_version","status","note","rows"]);
  if(root.version!=="authored-interactions-v0.1"||root.source_version!==fixture.version||root.status!=="draft_inactive"||typeof root.note!=="string"||!Array.isArray(root.rows))fail();
  const expected=new Set(fixture.rows.map(r=>{if(r.status!=="draft_inactive"||!/^I-[0-9]{3}$/.test(r.id))fail();return r.id;}));
  if(expected.size!==fixture.rows.length||root.rows.length!==expected.size)fail();
  const outcomes=["completed","interrupted","failed_actual","refused"];
  const entries=new Map();
  for(const item of root.rows){
    const row=record(item,["row_id","variants"]);
    if(!expected.has(row.row_id)||entries.has(row.row_id))fail();
    const variants=record(row.variants,outcomes);
    for(const k of outcomes){
      const a=variants[k];
      if(!Array.isArray(a)||!a.length||a.length>8||new Set(a).size!==a.length||a.some(t=>typeof t!=="string"||!t.trim()||t!==t.trim()||t.length>500||/[\u0000-\u001f\u007f{}]/.test(t)))fail();
      variants[k]=Object.freeze([...a]);
    }
    entries.set(row.row_id,Object.freeze(variants));
  }
  return Object.freeze({
    version:root.version,
    ids:Object.freeze([...entries.keys()].sort()),
    // Preview only: caller MUST supply a trusted committed scoped receipt projection.
    // This function cannot verify authorization, commit status, or publish a segment.
    preview(input){
      const v=record(input,["row_id","outcome","receipt_id","content_version"]);
      if(!entries.has(v.row_id)||!outcomes.includes(v.outcome)||v.content_version!==root.version||typeof v.receipt_id!=="string"||!/^[A-Za-z0-9_-]{1,128}$/.test(v.receipt_id))fail();
      const choices=entries.get(v.row_id)[v.outcome];
      let h=2166136261;
      for(const ch of v.receipt_id)h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0;
      return choices[h%choices.length];
    }
  });
}
