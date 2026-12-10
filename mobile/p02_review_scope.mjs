// Review package only. Never authorize the historical production/preview package.
// Native private directory is a runtime scope check; manifest/build review and
// device verification remain mandatory, not inferred from a JS string.
export const P02_REVIEW_PACKAGE='com.godseed.p02review';
export function isolatedReviewScope({os,development,documentUri,databaseDirectory}){
 if(os!=='android'||development!==false||typeof documentUri!=='string'||typeof databaseDirectory!=='string')return false;
 try{
  const root=decodeURIComponent(documentUri.startsWith('file:///')?documentUri.slice(7):'').replace(/[/]+$/,'');
  return ['/data/user/0/','/data/data/'].some(prefix=>root===prefix+P02_REVIEW_PACKAGE+'/files')&&databaseDirectory.replace(/[/]+$/,'')===root+'/SQLite';
 }catch{return false;}
}
