// Exact owner-approved Library map reference; no unverified geometry or pin coordinates.
export const APPROVED_MAP=Object.freeze({file:'godseed-approved-map-v1.png',width:1536,height:1024,bytes:3955318,sha256:'147888d5cd44cd3be5be0a2acdc81d4808c244df5f85bcced03f50d96e790620'});
export function verifyApprovedMap(bytes,digest){
 if(!(bytes instanceof Uint8Array)||bytes.length!==APPROVED_MAP.bytes||typeof digest!=='function')return false;
 const magic=[137,80,78,71,13,10,26,10];
 if(!magic.every((v,i)=>bytes[i]===v))return false;
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 return view.getUint32(16)===APPROVED_MAP.width&&view.getUint32(20)===APPROVED_MAP.height&&digest(bytes)===APPROVED_MAP.sha256;
}
