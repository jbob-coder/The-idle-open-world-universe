// Coordinates measured on unmodified owner reference 10, 1024x1536.
export const FRONT_ART=Object.freeze({width:1024,height:1536,headerHeight:740});
export const MENU_ART_ROWS=Object.freeze([
 Object.freeze({label:'NEW GAME',cy:801}),
 Object.freeze({label:'CONTINUE',cy:936}),
 Object.freeze({label:'SETTINGS',cy:1073}),
 Object.freeze({label:'EXIT',cy:1210})
]);
const MIN_TARGET=48,LEFT=222,RIGHT=802,ART_HEIGHT=101;
export function frontLayout(width,height,fontScale=1){
 if(![width,height,fontScale].every(Number.isFinite)||width<=0||height<=0||fontScale<=0)throw Error('Invalid front viewport');
 const artWidth=Math.min(width,600),scale=artWidth/FRONT_ART.width;
 const headerWidth=artWidth,headerHeight=headerWidth*FRONT_ART.headerHeight/FRONT_ART.width;
 const minGap=Math.min(...MENU_ART_ROWS.slice(1).map((row,i)=>row.cy-MENU_ART_ROWS[i].cy));
 const exact=fontScale<=1.25&&minGap*scale>=MIN_TARGET;
 const targetHeight=Math.max(MIN_TARGET,ART_HEIGHT*scale);
 const rows=exact?MENU_ART_ROWS.map(row=>({label:row.label,left:LEFT*scale,top:row.cy*scale-targetHeight/2,width:(RIGHT-LEFT)*scale,height:targetHeight})):[];
 return {headerWidth,headerHeight,artWidth,artHeight:artWidth*FRONT_ART.height/FRONT_ART.width,exact,rows};
}
