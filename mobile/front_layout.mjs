// UI-01 geometry only. Never owns navigation, saves or gameplay.
// Original top illustration (including wordmark) ends at source y=714.
// Cover viewport; top-align to avoid cropping the wordmark on short screens.
export const FRONT_ART=Object.freeze({width:1024,height:2240,headerBottom:714});
export function frontLayout(width,height,insetTop=0){
 if(![width,height,insetTop].every(Number.isFinite)||width<=0||height<=0||insetTop<0)throw new Error('Invalid front viewport');
 const scale=Math.max(width/FRONT_ART.width,height/FRONT_ART.height);
 const artWidth=FRONT_ART.width*scale,artHeight=FRONT_ART.height*scale;
 return {width:artWidth,height:artHeight,left:(width-artWidth)/2,top:0,headerSpace:Math.max(0,Math.ceil(FRONT_ART.headerBottom*scale-insetTop+16))};
}
