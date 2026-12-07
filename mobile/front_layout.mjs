// UI-01 geometry only; normal flow places controls directly after art.
export const FRONT_ART=Object.freeze({width:1024,headerHeight:740});
export function frontLayout(width,height){
 if(![width,height].every(Number.isFinite)||width<=0||height<=0)throw new Error('Invalid front viewport');
 const headerWidth=Math.min(width, height*.55*FRONT_ART.width/FRONT_ART.headerHeight);
 return {headerWidth,headerHeight:headerWidth*FRONT_ART.headerHeight/FRONT_ART.width};
}
