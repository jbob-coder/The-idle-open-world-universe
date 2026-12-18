import {P02_REVIEW_PACKAGE,SKELETON_REVIEW_PACKAGE,isolatedReviewScope} from '../../mobile/p02_review_scope.mjs';

// Pure validation of the result from the TRUSTED native module only.
// This function is not a substitute for native proof.
export function selectReviewDocumentUri(input,proof){
 if(input?.os!=='android'||input.development!==false||typeof input.documentUri!=='string'||!input.documentUri.startsWith('file:///')||typeof input.databaseDirectory!=='string')return null;
 try{
  const raw=decodeURIComponent(input.documentUri.slice(7)).replace(/[/]+$/,'');
  const root=proof?.canonicalRoot;
  const pkg=[P02_REVIEW_PACKAGE,SKELETON_REVIEW_PACKAGE].find(pkg=>{
   const roots=['/data/user/0/','/data/data/'].map(p=>p+pkg+'/files');
   return roots.includes(raw)&&roots.includes(root);
  });
  if(!pkg||!['absent','directory'].includes(proof.sqliteState))return null;
  const documentUri='file://'+root+'/';
  return isolatedReviewScope({...input,documentUri},pkg)?documentUri:null;
 }catch{return null;}
}
