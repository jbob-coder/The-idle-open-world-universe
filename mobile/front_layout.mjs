// Coordinates measured on unmodified owner reference 10, 1024x1536.
export const FRONT_ART=Object.freeze({width:1024,height:1536});
export const MENU_ART_ROWS=Object.freeze([
 Object.freeze({label:'NEW GAME',cy:801}),
 Object.freeze({label:'CONTINUE',cy:936}),
 Object.freeze({label:'SETTINGS',cy:1073}),
 Object.freeze({label:'EXIT',cy:1210})
]);
const MIN_TARGET=48,LEFT=222,RIGHT=802,ART_HEIGHT=101;
export function frontLayout(width,height,fontScale=1){
 if(![width,height,fontScale].every(Number.isFinite)||width<=0||height<=0||fontScale<=0)throw Error('Invalid front viewport');
 // Contain all four edges of the approved image within the safe viewport.
 const artWidth=Math.min(width,height*FRONT_ART.width/FRONT_ART.height,600),scale=artWidth/FRONT_ART.width;
 const artHeight=artWidth*FRONT_ART.height/FRONT_ART.width;
 // Keep artwork undistorted. On compact portrait displays, space the touch
 // rectangles (not the artwork) at 48dp around their original mean center.
 // Fall back if any painted button would fall outside its own touch target.
 const natural=MENU_ART_ROWS.map(row=>row.cy*scale);
 const targetHeight=Math.max(MIN_TARGET,ART_HEIGHT*scale);
 const minGap=Math.min(...natural.slice(1).map((cy,i)=>cy-natural[i]));
 const mean=natural.reduce((sum,cy)=>sum+cy,0)/natural.length;
 const centers=minGap>=targetHeight?natural:natural.map((_,i)=>mean+(i-(natural.length-1)/2)*targetHeight);
 const exact=fontScale<=1.25&&(RIGHT-LEFT)*scale>=MIN_TARGET&&centers.every((cy,i)=>Math.abs(cy-natural[i])+ART_HEIGHT*scale/2<=targetHeight/2+1e-8&&cy-targetHeight/2>=0&&cy+targetHeight/2<=artWidth*FRONT_ART.height/FRONT_ART.width);
 // Compact art keeps functioning targets; full-size accessible equivalents follow.
 const rows=MENU_ART_ROWS.map((row,i)=>({label:row.label,left:LEFT*scale,top:exact?centers[i]-targetHeight/2:natural[i]-ART_HEIGHT*scale/2,width:(RIGHT-LEFT)*scale,height:exact?targetHeight:ART_HEIGHT*scale}));
 return {viewportHeight:height,artWidth,artHeight,exact,rows,marginX:(width-artWidth)/2,marginY:Math.max(0,(height-artHeight)/2)};
}
