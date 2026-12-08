// Approved status navigation only. No world action or storage authority.
export const STATUS_PAGES=Object.freeze([{"id":"character","label":"Character","description":"Identity, personal details and current condition."},{"id":"attributes","label":"Attributes","description":"Physical, mental and social capabilities."},{"id":"abilities","label":"Abilities","description":"Core ability, mastery, techniques and evolution."},{"id":"development","label":"Development","description":"Level, experience, attribute points and progression."},{"id":"field-mastery","label":"Field Mastery","description":"Disciplines, learned skills and practical expertise."},{"id":"public-standing","label":"Public Standing","description":"Rank, reputation, recognition and affiliations."},{"id":"finances","label":"Finances & Employment","description":"Credits, income, work, contracts and qualifications."}].map(Object.freeze));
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
