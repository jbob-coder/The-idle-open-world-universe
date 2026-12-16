// Explicit provisional review formula; not a historical receipt or final balance rule.
export const NATURAL_DURABILITY_REVIEW='H1-natural15-physical-review-v1';
export function resolveNaturalPhysicalImpact(rawHpLoss,durability){
 if(!Number.isSafeInteger(rawHpLoss)||rawHpLoss<1)throw new RangeError('invalid physical impact');
 if(!Number.isSafeInteger(durability)||durability<1||durability>20)throw new RangeError('invalid natural durability');
 // Each landed impact retains at least one HP loss; baseline 1 changes nothing.
 const mitigation=Math.min(rawHpLoss-1,Math.floor((durability-1)/4));
 return Object.freeze({raw_hp_loss:rawHpLoss,mitigation,hp_loss:rawHpLoss-mitigation});
}
