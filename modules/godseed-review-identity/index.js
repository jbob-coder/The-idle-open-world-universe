import {requireOptionalNativeModule} from 'expo';
import {selectReviewDocumentUri} from './scope.mjs';

// Do not export a fake authority callback. Missing bridge is an explicit denial.
export function proveReviewDocumentUri(input){
 try{
  if(input?.os!=='android'||input.development!==false)return null;
  const module=requireOptionalNativeModule('GodseedReviewIdentity');
  if(!module||typeof module.prove!=='function')return null;
  return selectReviewDocumentUri(input,module.prove());
 }catch{return null;}
}
