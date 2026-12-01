// Permanently retained authored catalog for m1a-demo-v1 receipts.
// Do not edit prose, variant order, IDs or eligibility in this version. A future
// catalog needs a new receipt content version; historical receipts stay on v1.
// Location descriptions are established in docs/WORLD.md.
function deepFreeze(value){
 for(const child of Object.values(value))if(child&&typeof child==='object')deepFreeze(child);
 return Object.freeze(value);
}

/**
 * Eligibility is a closed discriminated union: wait has no effects, arrival has
 * one arrival effect, and travel_progress has one positive partial movement.
 * The renderer checks these typed fields after the scoped receipt boundary.
 * @typedef {{kind:'wait', source_rows:Array<'WAIT'>, outcome:'completed', effect_count:0} |
 *   {kind:'arrival', source_rows:Array<'TRAVEL'|'RESUME'>, outcome:'completed', effect_count:1} |
 *   {kind:'travel_progress', source_rows:Array<'TRAVEL'|'RESUME'>, outcome:'interrupted', effect_count:1}} Eligibility
 */
export const B2_NOVEL_V1=deepFreeze({
 version:'b2-novel-v1',
 receipt_content_version:'m1a-demo-v1',
 scope:{world_id:'M1A-FIX',actor_id:'FIX-P',observed_fact_count:0,visible_counterparty_response:null},
 opening:'You are in Apartment B2. The apartment has a bedroom, a bathroom, a kitchen and a living area. Beyond the apartment is the shared upper-floor landing.',
 entries:[
  {
   eligibility:{kind:'wait',source_rows:['WAIT'],outcome:'completed',effect_count:0},
   variants:[
    {id:'wait.remain',text:'You remain where you are for a moment.'},
    {id:'wait.time-pass',text:'You let a little time pass without moving from your present location.'},
    {id:'wait.longer',text:'You wait a little longer, staying where you are.'}
   ]
  },
  {
   eligibility:{kind:'travel_progress',source_rows:['TRAVEL','RESUME'],outcome:'interrupted',effect_count:1},
   variants:[
    {id:'progress.farther',text:'You make your way a little farther along the route. You have not reached your destination yet.'},
    {id:'progress.distance-left',text:'You move farther along the way, but there is still some distance left to cover.'},
    {id:'progress.ahead',text:'You continue along the route. Your destination is still ahead.'}
   ]
  },
  {
   eligibility:{kind:'arrival',source_rows:['TRAVEL','RESUME'],outcome:'completed',effect_count:1},
   variants:[
    {id:'arrival.apartment-b2',location_label:'Apartment B2',text:'You reach Apartment B2.'},
    {id:'arrival.upper-floor-landing',location_label:'Upper-floor landing',text:'You reach the upper-floor landing, a shared corridor with access to the stairs.'},
    {id:'arrival.building-lobby',location_label:'Building lobby',text:'You reach the building lobby, the shared entrance hall on the ground floor.'},
    {id:'arrival.generic',template:'You arrive at {location_label}.',substitutions:['location_label']}
   ]
  }
 ]
});
