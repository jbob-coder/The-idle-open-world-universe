// Presentation-only Back routing. No world/session/store API.
export const PRE_GAME_SCREENS=Object.freeze(['settings','saves','clock-preview','preview']);
export function pregameBackTarget({screen,step,stageCount,origin,busy,localLock,recovery,retained,authority,development}){
 if(!PRE_GAME_SCREENS.includes(screen)||busy||localLock||recovery||retained||authority!=='idle')return null;
 if(screen==='settings')return {screen:'menu',step:null};
 if(screen==='saves'||screen==='clock-preview')return {screen:'settings',step:null};
 if(!Number.isSafeInteger(stageCount)||stageCount<1||!Number.isSafeInteger(step)||step<0||step>=stageCount)return null;
 if(step>0)return {screen:'preview',step:step-1};
 return {screen:origin==='clock-preview'&&development===true?'clock-preview':'menu',step:null};
}
