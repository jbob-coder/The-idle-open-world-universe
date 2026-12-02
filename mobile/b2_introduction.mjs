// Authored reading-only introduction for the existing B2 clock preview.
// Profile background is descriptive, not authority for funds, NPCs or world effects.
export const INTRO_VERSION='b2-introduction-v1';
const backgrounds=Object.freeze({
 machinery:'Loose screws and worn parts were familiar sights where you grew up. When a piece of equipment stopped working, someone would usually take a look at it before deciding whether to replace it. You grew up hearing the names of tools and listening to people talk about what had gone wrong.',
 hardship:'There were times growing up when something that had broken simply had to last a little longer. Plans changed when resources were scarce, and small expenses could mean putting something else off. You became accustomed to making do when things did not go as planned.',
 family:'You grew up around familiar people. Much of life revolved around ordinary responsibilities, the sort that have to be taken care of whether or not anything interesting happens that day. There were routines to learn and a place for you within them.',
 healthcare:'Medical facilities were familiar places while you were growing up. Conversations about illness, treatment and recovery were part of everyday life, and you became acquainted with the language people used when talking about health.',
 moving:'Growing up meant getting used to unfamiliar neighborhoods. The streets and surroundings changed, and each new place took some time to learn. You became familiar with the experience of arriving somewhere before you knew your way around.',
 custom:'Before today, you had a life of your own. The details of that history are already recorded in your chosen background.'
});
const common='Your day begins in Apartment B2. There is a bedroom, a bathroom, a kitchen and a living area. Beyond the front door lies the shared upper-floor landing. The stairs connect it to the entrance hall on the ground floor.\n\nYou are still inside the apartment. There is time to remain here or make your way downstairs.';
export function introductionPages(background){
 if(typeof background!=='string'||!Object.hasOwn(backgrounds,background))return Object.freeze([]);
 return Object.freeze([Object.freeze({id:'background.'+background+'.v1',text:backgrounds[background]}),Object.freeze({id:'location.b2.v1',text:common})]);
}
export function startIntroduction(mode,profile,state){
 if(mode!=='clock'||state?.busy||state?.pending||state?.view?.revision!==0||state.view.location!=='Apartment B2'||!Array.isArray(state.passages)||state.passages.length!==0)return null;
 return introductionPages(profile?.background).length?0:null;
}
// The expected index prevents a double tap on the same rendered page from skipping text.
export function nextIntroduction(index,expected,background){
 const pages=introductionPages(background);
 if(!Number.isInteger(index)||index!==expected||index<0||index>=pages.length)return index;
 return index+1===pages.length?null:index+1;
}
