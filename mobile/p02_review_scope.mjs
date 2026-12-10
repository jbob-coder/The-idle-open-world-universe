// Review package only. Never authorize the historical production/preview package.
// Native private directory is a runtime scope check; manifest/build review and
// device verification remain mandatory, not inferred from a JS string.
export const P02_REVIEW_PACKAGE='com.godseed.p02review';

/** Diagnostic only. Never use these labels to authorize a path. */
export function reviewScopeEvidence({os,development,documentUri,databaseDirectory}){
 const rootOf=(v,uri)=>{
  try{
   if(typeof v!=='string'||(uri&&!v.startsWith('file:///')))return null;
   return (uri?decodeURIComponent(v.slice(7)):v).replace(/[/]+$/,'');
  }catch{return null;}
 };
 const doc=rootOf(documentUri,true),db=rootOf(databaseDirectory,false);
 const family=(v,suffix)=>{
  if(v==='/data/user/0/'+P02_REVIEW_PACKAGE+'/files'+suffix)return 'user-zero';
  if(v==='/data/data/'+P02_REVIEW_PACKAGE+'/files'+suffix)return 'data-alias';
  return 'other';
 };
 return 'os='+(os==='android'?'android':'other')+';release='+(development===false?'yes':development===true?'no':'unknown')+';document='+family(doc,'')+';sqlite='+family(db,'/SQLite')+';agreement='+(doc!==null&&db===doc+'/SQLite'?'yes':'no');
}

export function isolatedReviewScope({os,development,documentUri,databaseDirectory}){
 if(os!=='android'||development!==false||typeof documentUri!=='string'||typeof databaseDirectory!=='string')return false;
 try{
  const root=decodeURIComponent(documentUri.startsWith('file:///')?documentUri.slice(7):'').replace(/[/]+$/,'');
  return ['/data/user/0/','/data/data/'].some(prefix=>root===prefix+P02_REVIEW_PACKAGE+'/files')&&databaseDirectory.replace(/[/]+$/,'')===root+'/SQLite';
 }catch{return false;}
}
