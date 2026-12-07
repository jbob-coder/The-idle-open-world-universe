// UI-01 geometry. No navigation, save or world authority.
export const FRONT_ART=Object.freeze({width:1024,headerHeight:740,bodyHeight:1500});
export function frontLayout(width,height,insetTop=0){
 if(![width,height,insetTop].every(Number.isFinite)||width<=0||height<=0||insetTop<0)throw new Error('Invalid front viewport');
 // Keep the wordmark completely visible, including on wider or shorter screens.
 const headerWidth=Math.min(width,height*.46*FRONT_ART.width/FRONT_ART.headerHeight);
 const headerHeight=headerWidth*FRONT_ART.headerHeight/FRONT_ART.width;
 return {headerWidth,headerHeight,headerLeft:(width-headerWidth)/2,bodyTop:headerHeight,bodyHeight:height-headerHeight,headerSpace:Math.max(0,Math.ceil(headerHeight-insetTop+8))};
}
