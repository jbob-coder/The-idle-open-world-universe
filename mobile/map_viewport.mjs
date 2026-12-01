// Local presentation state. No route, clock, or world authority.
export const MAP_ZOOMS=Object.freeze([1,2,4,8]);
const validPoint=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1;
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
export function mapCamera(zoom=1,point={x:.5,y:.5}){
 if(!MAP_ZOOMS.includes(zoom)||!validPoint(point))throw Error('invalid map camera');
 const half=1/(2*zoom);
 return {zoom,x:clamp(point.x,half,1-half),y:clamp(point.y,half,1-half)};
}
export function zoomMap(camera,direction,focus=null){
 const c=mapCamera(camera.zoom,camera);
 if(![-1,1].includes(direction))throw Error('invalid zoom direction');
 const zoom=MAP_ZOOMS[clamp(MAP_ZOOMS.indexOf(c.zoom)+direction,0,MAP_ZOOMS.length-1)];
 return mapCamera(zoom,focus??c);
}
export function panMap(camera,dx,dy){
 const c=mapCamera(camera.zoom,camera);
 if(!Number.isFinite(dx)||!Number.isFinite(dy)||Math.abs(dx)>1||Math.abs(dy)>1)throw Error('invalid pan');
 return mapCamera(c.zoom,{x:clamp(c.x+dx/c.zoom,0,1),y:clamp(c.y+dy/c.zoom,0,1)});
}
export function focusMap(camera,point){return mapCamera(camera.zoom,point);}
export function mapViewport(width,aspect,camera){
 if(!Number.isFinite(width)||width<=0||!Number.isFinite(aspect)||aspect<=0)throw Error('invalid map viewport');
 const c=mapCamera(camera.zoom,camera),height=width*aspect,imageWidth=width*c.zoom,imageHeight=height*c.zoom;
 return {width,height,imageWidth,imageHeight,left:width/2-c.x*imageWidth,top:height/2-c.y*imageHeight};
}
export function visibleMapPins(pins,viewport){
 return pins.flatMap(pin=>{
  if(!validPoint(pin))return [];
  const x=viewport.left+pin.x*viewport.imageWidth,y=viewport.top+pin.y*viewport.imageHeight;
  return x>=0&&x<=viewport.width&&y>=0&&y<=viewport.height?[{...pin,screenX:x,screenY:y}]:[];
 });
}
