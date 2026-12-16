// Authored reading-only introduction for the existing B2 clock preview.
// Profile background is descriptive, not authority for funds, NPCs or world effects.
import {OPENING} from './b2_novel.mjs';

export const INTRO_VERSION='b2-introduction-v3';
const backgrounds=Object.freeze({
 machinery:`A repair used to begin with a closer look. In the places you grew up, a broken appliance was worth opening before anyone decided to replace it. A loose connection could look much like a more serious fault until someone examined the parts. You were familiar with that process, even when the work itself was beyond you.

That background gives you a way of looking at things. It is not the same as knowing how to fix every machine you come across.`,
 hardship:`When money was scarce, replacing something meant deciding what could wait. A broken appliance, a damaged coat or an unexpected bill could affect more than the purchase itself.

You grew accustomed to considering what was available before making a decision. The circumstances of your household then are not necessarily the circumstances you face today.`,
 family:`You were accustomed to a household with familiar routines. People had places to go and things to do, and they did not always agree about who should take care of what. Even ordinary plans depended on other people.

Those were the surroundings in which you grew up. Who is still part of your life, and what obligations you have toward them, depends on the relationships you have established.`,
 healthcare:`A medical setting is more than the examination room. There are appointments to arrange, questions to answer and people waiting for information. Familiar words do not always mean familiar conditions; two similar complaints may require entirely different care.

You grew familiar with those surroundings, but familiarity alone does not make you qualified to treat someone.`,
 moving:`You know what it is like to arrive somewhere unfamiliar. A street name tells you little until you know which way to walk, and a building can be easier to find than the people you hoped to meet.

Apartment B2 is your starting address. Your previous experience with unfamiliar places does not mean you already know this one.`,
 custom:`Your chosen background establishes the experiences you bring with you. Your present circumstances begin in Apartment B2.`
});
const common=`The front door of Apartment B2 leads onto the shared upper-floor landing. Behind it are the bedroom, bathroom, kitchen and living area. The stairs outside connect the landing to the building’s entrance hall on the ground floor.

The layout is simple enough. What you do not know yet is who you might meet downstairs or what might be happening elsewhere in the neighborhood. You have not left the apartment. Staying here and taking a look beyond the front door are both possible starting points.`;
export function introductionPages(background){
 if(typeof background!=='string'||!Object.hasOwn(backgrounds,background))return Object.freeze([]);
 return Object.freeze([Object.freeze({id:'background.'+background+'.v3',text:backgrounds[background]}),Object.freeze({id:'location.b2.v3',text:common})]);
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

// The authored location page replaces the fallback opening for this host session.
export function storyOpening(introductionPresented){
 return introductionPresented===true?null:OPENING;
}
