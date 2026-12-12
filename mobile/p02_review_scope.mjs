// Only these fixed private review packages are admitted. Historical P02 retains
// its existing default-off gameplay; the skeleton review has an isolated root.
// Native physical proof and existing lock/PRAGMA checks are still mandatory.
export const P02_REVIEW_PACKAGE='com.godseed.p02review';
export const SKELETON_REVIEW_PACKAGE='com.godseed.skeletonreview';
const packages=[P02_REVIEW_PACKAGE,SKELETON_REVIEW_PACKAGE];
const rootOf=(v,uri)=>{
 try{
  if(typeof v!=='string'||(uri&&!v.startsWith('file:///')))return null;
  return (uri?decodeURIComponent(v.slice(7)):v).replace(/[/]+$/,'');
 }catch{return null;}
};
const roots=p=>['/data/user/0/'+p+'/files','/data/data/'+p+'/files'];
export function reviewScopeEvidence({os,development,documentUri,databaseDirectory}){
 const doc=rootOf(documentUri,true),db=rootOf(databaseDirectory,false);
 const family=(v,suffix)=>{
  for(const pkg of packages){const [u,d]=roots(pkg);if(v===u+suffix)return 'user-zero';if(v===d+suffix)return 'data-alias';}
  return 'other';
 };
 return 'os='+(os==='android'?'android':'other')+';release='+(development===false?'yes':development===true?'no':'unknown')+';document='+family(doc,'')+';sqlite='+family(db,'/SQLite')+';agreement='+(doc!==null&&db===doc+'/SQLite'?'yes':'no');
}
export function isolatedReviewScope({os,development,documentUri,databaseDirectory},expectedPackage=null){
 if(os!=='android'||development!==false||typeof documentUri!=='string'||typeof databaseDirectory!=='string')return false;
 if(expectedPackage!==null&&!packages.includes(expectedPackage))return false;
 const doc=rootOf(documentUri,true),db=rootOf(databaseDirectory,false);
 return (expectedPackage===null?packages:[expectedPackage]).some(p=>roots(p).includes(doc))&&db===doc+'/SQLite';
}
