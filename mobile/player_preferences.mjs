// Local presentation preferences, deliberately outside world saves.
// v1 remains valid for the existing settings importer/bootstrap. Reads migrate
// in memory; only an explicit preference update writes v2 to the same key.
export const DEFAULT_PREFS=Object.freeze({version:2,textSize:18,alignment:'justify',motion:true,spacing:'normal',theme:'dark'});
export const TEXT_SIZES=Object.freeze([16,18,20,22,24]);
export const LINE_SPACINGS=Object.freeze(['compact','normal','wide']);
export const READING_THEMES=Object.freeze(['dark','light','paper']);
const palettes=Object.freeze({dark:Object.freeze({color:'#eee',backgroundColor:'#111'}),light:Object.freeze({color:'#171717',backgroundColor:'#fff'}),paper:Object.freeze({color:'#25211b',backgroundColor:'#f2efe7'})});
const factors=Object.freeze({compact:1.35,normal:1.6,wide:1.85});
const keys1=['version','textSize','alignment','motion'],keys2=[...keys1,'spacing','theme'];
const exact=(p,keys)=>p&&typeof p==='object'&&!Array.isArray(p)&&Object.keys(p).length===keys.length&&keys.every(k=>Object.hasOwn(p,k));
export function validatePrefs(p){
 if(!p||!exact(p,p.version===1?keys1:keys2)||![1,2].includes(p.version)||!TEXT_SIZES.includes(p.textSize)||!['left','justify'].includes(p.alignment)||typeof p.motion!=='boolean')return false;
 return p.version===1||(LINE_SPACINGS.includes(p.spacing)&&READING_THEMES.includes(p.theme));
}
function normalize(p){
 if(!validatePrefs(p))throw Error('Invalid preferences');
 return p.version===1?{...p,version:2,spacing:DEFAULT_PREFS.spacing,theme:DEFAULT_PREFS.theme}:{...p};
}
export function readPrefs(raw){
 if(raw===null)return {...DEFAULT_PREFS};
 try{return normalize(JSON.parse(raw));}catch{return {...DEFAULT_PREFS};}
}
export function changePrefs(p,patch){
 if(!patch||typeof patch!=='object'||Array.isArray(patch)||Object.keys(patch).some(k=>!keys2.includes(k))||(Object.hasOwn(patch,'version')&&patch.version!==2))throw Error('Invalid preferences');
 const next={...normalize(p),...patch};
 if(!validatePrefs(next)||next.version!==2)throw Error('Invalid preferences');return next;
}
export function readingStyle(p){
 const v=normalize(p);return {fontSize:v.textSize,lineHeight:Math.round(v.textSize*factors[v.spacing]),textAlign:v.alignment};
}
export function readingColors(p){return {...palettes[normalize(p).theme]};}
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
