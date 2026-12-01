// Decorative motion only; no clock, save, or gameplay dependencies.
export const FRAGMENT_COUNT=85;
export const GROUP_COUNT=5;
// Begin on the visible portion of each cycle, not at the transparent wrap.
export function initialPhase(group){
  if(!Number.isInteger(group)||group<0||group>=GROUP_COUNT)throw Error('invalid group');
  return .22+group*.09;
}
export function motionEnabled({preference,reduced,appState,width,height}){
  return preference===true&&reduced===false&&(appState===null||appState==='active')&&width>0&&height>0;
}
export function fragmentSpec(i,width,height,menu=false){
  const group=i%GROUP_COUNT;
  return {group,x:((i*83+17)%370-15)*width/340,y:((i*47+12)%590)*height/580,
    size:(i%13===0?29:i%7===0?19:7+(i*3)%8)*Math.min(1.25,width/340),
    opacity:.12+(i%9)*(menu?.065:.075),word:(i*7)%18,color:(i*7)%5};
}
export function motionSpec(group,width,height){
  if(!Number.isInteger(group)||group<0||group>=GROUP_COUNT)throw Error('invalid group');
  const duration=7200+group*1300;
  return {duration,delay:group*530,dx:(group%2===0?1:-1)*(6+group*3)*width/340,
    dy:-(30+group*12)*height/580,
    // The loop resets position only when fully invisible.
    input:[0,.18,.68,1],alpha:[0,.9,.65,0]};
}
