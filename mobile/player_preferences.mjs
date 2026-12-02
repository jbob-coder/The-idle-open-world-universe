// Local presentation preferences, deliberately outside world saves.
export const DEFAULT_PREFS=Object.freeze({version:1,textSize:18,alignment:'justify',motion:true});
export const TEXT_SIZES=Object.freeze([16,18,20,22,24]);
export function validatePrefs(p){
 return !!p&&typeof p==='object'&&!Array.isArray(p)&&Object.keys(p).length===4&&p.version===1&&TEXT_SIZES.includes(p.textSize)&&['left','justify'].includes(p.alignment)&&typeof p.motion==='boolean';
}
export function readPrefs(raw){
 if(raw===null)return {...DEFAULT_PREFS};
 try{const p=JSON.parse(raw);if(validatePrefs(p))return {...p};}catch{}
 return {...DEFAULT_PREFS};
}
export function changePrefs(p,patch){
 const next={...p,...patch};if(!validatePrefs(next))throw Error('Invalid preferences');return next;
}
export function readingStyle(p){
 if(!validatePrefs(p))throw Error('Invalid preferences');
 return {fontSize:p.textSize,lineHeight:Math.round(p.textSize*1.6),textAlign:p.alignment};
}
export function formatMinor(n){
 if(!Number.isSafeInteger(n)||n<0)return null;
 const s=String(n).padStart(3,'0'),tail=s.slice(-2);
 return s.slice(0,-2)+(tail==='00'?'':'.'+tail);
}
export function statusFields(v,profile=null){
 const s=v?.ownStatus??{},h=s.health,c=s.credits;
 const validHealth=h&&typeof h==='object'&&!Array.isArray(h)&&Object.hasOwn(h,'current')&&Object.hasOwn(h,'max')&&Object.keys(h).length===2&&Number.isSafeInteger(h.current)&&Number.isSafeInteger(h.max)&&h.max>0&&h.current>=0&&h.max>=h.current;
 const path=value=>['Hero','Villain','Undefined'].includes(value)?value:null;
 return {name:s.display_name??profile?.name??v?.actor??null,health:validHealth?h.current+'/'+h.max:null,
 clean:formatMinor(c?.clean_minor),dirty:formatMinor(c?.dirty_minor),
 alignment:path(s.alignment),declaredPath:path(profile?.alignment),background:s.background??profile?.background??null};
}
