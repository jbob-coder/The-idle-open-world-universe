// Approved status navigation only. No world action or storage authority.
export const STATUS_PAGES=Object.freeze([{"id":"attributes","label":"Attributes","description":"Physical, mental and social stats"},{"id":"abilities","label":"Abilities","description":"Core ability, techniques and mastery"},{"id":"inventory","label":"Inventory","description":"Owned items and equipment"},{"id":"development","label":"Development","description":"Experience and progression"},{"id":"field-mastery","label":"Field mastery","description":"Skills and practical expertise"},{"id":"public-standing","label":"Public standing","description":"Alignment and reputation"},{"id":"finances","label":"Finances & employment","description":"Currency, work and income"},{"id":"character","label":"Personal details","description":"Identity, condition and injuries"}].map(Object.freeze));
export function statusRouteParts(route){
 if(typeof route!=='string')return null;
 const [base,page,...rest]=route.split('/');
 if(rest.length||!['status','direct-status'].includes(base))return null;
 if(page!==undefined&&!STATUS_PAGES.some(p=>p.id===page))return null;
 return {base,page:page??'home'};
}
export function statusTransition(route,action,page){
 const p=statusRouteParts(route);if(!p)return null;
 if(action==='status-detail')return STATUS_PAGES.some(x=>x.id===page)?p.base+'/'+page:route;
 if(action==='status-home')return p.base;
 if(action==='status-phone')return 'home';
 if(action==='back'&&p.page!=='home')return p.base;
 return null;
}
