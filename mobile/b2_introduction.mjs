// Authored reading-only introduction for the existing B2 clock preview.
// Profile background is descriptive, not authority for funds, NPCs or world effects.
import {OPENING} from './b2_novel.mjs';

export const INTRO_VERSION='b2-introduction-v2';
const backgrounds=Object.freeze({
 machinery:`Where you grew up, a broken appliance was rarely thrown out without somebody taking it apart first. A loose wire, a worn belt or a screw that had worked its way free could be the difference between a working machine and an expensive replacement. You learned early that there was usually a reason something had stopped working, even if finding it took longer than the repair itself.

There were things you were allowed to handle and things you could only watch. The inside of a machine was often more complicated than it looked from the outside. Parts had to go back in the right order, and sometimes a repair ended with the discovery that a replacement was needed after all.

That was part of your upbringing. How much of it you remember, what you have learned since, and whether you intend to make a living from it are matters of your own development.`,
 hardship:`Money was often a subject of conversation while you were growing up. Not the sort of conversation about what to buy next, but about which things could wait. An expense that seemed small on its own could become a problem when several came due at the same time. Replacing something was not always an option simply because it had stopped working.

There were good days as well. Having little money did not mean that every conversation was about money, or that every person you met was unhappy. A meal, a visit or an afternoon spent with other people could be quite ordinary, even when the circumstances surrounding it were difficult.

That part of your life is behind your present circumstances, though it does not tell you what the future holds. It does not decide whom you owe, whom you trust, or how much you have available today. Those are matters of your life as it stands now.`,
 family:`Much of your upbringing took place around people you knew well. There was a familiar order to everyday life: things to be done, people to see, and small responsibilities that tended to come around again the following day. It was not necessary to explain every little thing to the people around you. They had their own habits, and you were accustomed to theirs.

Of course, familiarity was not the same thing as agreement. People who knew one another could still disagree over plans, obligations or how time ought to be spent. An ordinary day could contain a dozen small decisions without any of them becoming a great event.

Your present life begins with that background, but the relationships you have today depend on the people actually in it. You may continue the routines you grew up with, or establish very different ones as you develop your own interests.`,
 healthcare:`You grew up familiar with the language of medical care. A conversation about a treatment, an examination or the length of someone's recovery was not particularly unusual. The words did not always make sense at first, especially when two conditions that sounded almost alike required entirely different kinds of care.

There was also much more to a medical facility than the people treating patients. Waiting, arranging appointments and keeping information in order occupied a great deal of time. Someone who seemed to be doing very little might be waiting for a decision that would determine what happened for the rest of the day.

Being familiar with those surroundings is not the same as being qualified to treat somebody. What you can do depends on the knowledge and experience you actually possess. Whether you wish to study medicine further or spend your time elsewhere is still up to you.`,
 moving:`A new neighborhood takes some getting used to. At first, the names of its streets are just words, and the buildings along them do not mean much. After a while the important places begin to stand out: the entrance you are looking for, the road that leads back, and the places where people tend to spend their time.

You had more experience with that process growing up than someone who had always lived in one place. The difficult part of moving was not necessarily learning the route to a new address. It was getting used to the fact that people already had their own routines, and that what was familiar to them might be unfamiliar to you.

Apartment B2 is where your present story begins. Whatever places you have known before, the surroundings here still have to be learned in their own right.`,
 custom:`Your earlier life belongs to the background you chose. The details of that history remain yours; the game has not established additional events, relationships or qualifications from it. Your present circumstances begin in Apartment B2.`
});
const common=`Apartment B2 is your starting address. There is a bedroom, a bathroom, a kitchen and a living area, all behind the same front door. The upper-floor landing outside is shared with the rest of the building, and the stairs lead from there to the entrance hall on the ground floor.

For now, the part of the building you can reach is close at hand. The landing is the first place beyond your apartment, and from there you can continue downstairs to the lobby. You have not gone anywhere yet.

The morning is yours to spend on the activities available to you. You may remain in the apartment, take a look around the building, or open Character to review your status and Journal from the Menu to review your records. There is no need to settle on a larger plan before deciding how to begin the day.`;
export function introductionPages(background){
 if(typeof background!=='string'||!Object.hasOwn(backgrounds,background))return Object.freeze([]);
 return Object.freeze([Object.freeze({id:'background.'+background+'.v2',text:backgrounds[background]}),Object.freeze({id:'location.b2.v2',text:common})]);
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
