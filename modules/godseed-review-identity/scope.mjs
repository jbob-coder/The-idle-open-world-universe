import {P02_REVIEW_PACKAGE,isolatedReviewScope} from '../../mobile/p02_review_scope.mjs';

// Pure validation of the result from the TRUSTED native module only.
// This function is not a substitute for native proof.
export function selectReviewDocumentUri(input,proof){
 if(input?.os!=='android'||input.development!==false||typeof input.documentUri!=='string'||!input.documentUri.startsWith('file:///')||typeof input.databaseDirectory!=='string')return null;
 try{
  const roots=['/data/user/0/','/data/data/'].map(p=>p+P02_REVIEW_PACKAGE+'/files');
  const raw=decodeURIComponent(input.documentUri.slice(7)).replace(/[/]+$/,'');
  const root=proof?.canonicalRoot;
  if(!roots.includes(raw)||!roots.includes(root)||!['absent','directory'].includes(proof.sqliteState))return null;
  const documentUri='file://'+root+'/';
  return isolatedReviewScope({...input,documentUri})?documentUri:null;
 }catch{return null;}
}
