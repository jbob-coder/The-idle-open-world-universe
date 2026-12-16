import {reviewEmpathy,resolveEmpathy,replayEmpathy,projectEmpathyCueFromReceipt} from './natural15_empathy_review_candidate.mjs';
import {empathyResponseRow,followsEmpathyCue} from './natural15_empathy_response_receipt.mjs';
import {empathyObservationVersion,stageEmpathyObservation} from './natural15_empathy_observation.mjs';
import {openB2ClinicEconomyReview,openB2ClinicStaffReview,previewB2StaffedTreatmentReview,stageB2StaffedTreatmentReview} from './b2_clinic_service_review.mjs';
import {validB2ClinicConfig} from './b2_economy_review.mjs';
import {clinicTreatmentRow,clinicTreatmentMs} from './b2_m2_receipt_contract.mjs';
import {handcartRows,isHandcartRow} from './rpg_handcart_receipt.mjs';
// Developer-only M1-A B2 slice. Deliberately synthetic, not a production authority.
// Pinned domain code is imported unchanged on the isolated integration branch.
// This gateway owns one atomic CAS, private ledger and scoped player receipts.
// Store may be memory or the shared SQLite adapter. No production auth/scheduler/rewind.
import {toTick,fromTick,CALENDAR_VERSION,MAX_TICK} from './world_calendar.mjs';
import {compileLocalRouteDesign} from './local_route_design.mjs';
import {stageLocalTravelInterval,clockWalkSliceMs} from './local_travel_interval.mjs';
import {isClinicApproachRoute,verifyClinicApproachGraph,clinicApproachLeg,clinicApproachSliceMs} from './clinic_approach_review.mjs';
import {stageM1aTravelWorkBoundary} from './m1a_travel_work_boundary.mjs';
import {openM1aNpc,stageM1aWork,stageM1aRefusal} from './npc_life_m1a.mjs';
import {canonicalWorldJson} from './world_persistence_reference.mjs';
import {validateM1aScopedReceipt} from './narrative_player_flow.mjs';
import {decideM1aNpcIntent} from './m1a_npc_intents.mjs';
import {openNpcClockWindows,stageNpcClockWindows,hasNpcContactWindow} from './m1a_npc_clock_windows.mjs';
import {createNpcClockAudit} from './m1a_npc_clock_audit.mjs';
import {createHistoricalNpcClockReplay} from './historical_npc_clock_replay.mjs';
import {resolveM1aGreeting} from './m1a_greeting.mjs';
import {rememberM1aGreeting} from './m1a_encounter_memory.mjs';
import {conversationWindow,resolveM1aConversation,replayM1aConversation,resolveM1aWorkRole,replayM1aWorkRole,resolveNatural15CharismaRole,replayNatural15CharismaRole} from './m1a_conversation.mjs';
import {openB2Relationship,advanceB2Relationship,b2RelationshipPreview} from './m1a_relationship.mjs';
import {resolveB2Name,replayB2Name} from './m1a_name_disclosure.mjs';
import {resolveB2Contact,replayB2Contact} from './m1a_contact.mjs';
import {messageRows,isB2Message,b2MessageText} from './b2_whisper.mjs';
import {AGILITY_PRACTICE_ROW,canPracticeAgility,STRENGTH_PRACTICE_ROW,canPracticeStrength,BALANCE_PRACTICE_ROW,BALANCE_PRACTICE_MS,canPracticeBalance,isBalancePractice,CONTROL_PRACTICE_ROW,FOUNDATION_REQUIRED,trainingRows,isTrainingPractice,advanceFoundation,canPracticeTraining,controlSpacingRemaining,validNaturalBalancePolicy,openNaturalBalance,advanceNaturalBalance,projectNaturalBalance,naturalWalkingRate} from './b2_training.mjs';
import {MINUTE_WAIT_ROW,MINUTE_WAIT_MS,isMinuteWait,canWaitMinute,HOME_REST_ROW,HOME_REST_MS,isHomeRest,canHomeRest} from './b2_wait.mjs';
import {assertB2OpeningFinance,openB2EconomyReview,economyBalance,economyChoices,economyDuration,stageB2EconomyReview,isEconomyRow,economyRows,isMaintenanceJobRow,validMaintenanceQualificationReview,qualifiesB2Maintenance} from './b2_economy_review.mjs';
import {canB2ExpiredJobReapply,stageB2FixtureJobReapply} from './b2_employment_reapplication_review.mjs';
import {craftRows,isCraftRow,craftDuration,openCraftFixture,craftChoices,stageCraftFixture,technicalCraftMode,perceptiveCraftMode,accessibleCraftMode} from './natural15_craft_fixture.mjs';
import {projectOwnInventory} from './own_inventory_custody.mjs';
import {projectB2EmploymentStatus} from './b2_employment_status.mjs';
import {isAwakeningRow,awakeningRows} from './b2_awakening_review.mjs';
import {m2Duration,clockContentVersion,charismaRoleVersion} from './b2_m2_receipt_contract.mjs';
import {validateH1ClockReview} from './h1_clock_binding_review.mjs';
import {gripBraceDefinitionVersion,isDurabilityTacticalDefinition,durabilityTacticalVersion,createM3EncounterReview,allEncounterRows,isEncounterRow,isEncounterWithdrawal} from './m3_encounter_review.mjs';
export const NPC_CLOCK_FIXTURE_SEED='M1A-FIXTURE-clock-v1';

const MAX_CHECKPOINT_CHARS=3000000;
const copy=x=>JSON.parse(JSON.stringify(x));
const ok=(x,message)=>{if(!x)throw Error(message)};
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(x)&&
  !['__proto__','prototype','constructor'].includes(x);
const int=x=>Number.isSafeInteger(x)&&x>=0;
const accessible=new Set(['RTE-0001','RTE-0002','RTE-0003']); // Fixture-only explicit grants, NOT graph authority.
const formatDate=instant=>{
 const d=fromTick(instant);
 return `${d.year}-${String(d.month).padStart(2,'0')}-${String(d.day).padStart(2,'0')} `+
   `${String(d.hour).padStart(2,'0')}:${String(d.minute).padStart(2,'0')}:${String(d.second).padStart(2,'0')}`;
};
const exact=(o,keys)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&
  Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const equal=(a,b)=>canonicalWorldJson(a)===canonicalWorldJson(b);

export function createM1aDemoGateway({store,fixture,routeCatalog,playerId='FIX-P',
  seed='M1A-FIXTURE-v1',npcClock=false,expectedEpoch='E1',economyReview=false,awakeningReview=null,healthReview=null,encounterReview=null,workRoleReview=false,empathyReview=false,employmentReapplicationReview=false,employmentExitReview=false,openingFinanceReview=null,naturalBalanceReview=null,maintenanceQualificationReview=null,clinicApproachReview=false,clinicBatchedWalkingReview=false,handcartReview=false,clinicTreatmentReview=null,craftReview=false,npcPolicy=decideM1aNpcIntent,canTraverse=({route_id})=>accessible.has(route_id)||(clinicApproachReview===true&&isClinicApproachRoute(route_id))}){
 ok(store&&typeof store.read==='function'&&typeof store.compareAndSwap==='function','missing CAS store');
 const fresh=fixture?.version==='npc-m1a-synthetic-v0.3';
 ok(fixture?.status==='review_only'&&(fresh||fixture.version==='npc-m1a-synthetic-v0.2')&&(!fresh||npcClock===true),'not M1-A fixture');
 ok(id(expectedEpoch)&&(fresh?expectedEpoch!=='E1':expectedEpoch==='E1'),'incompatible fixture epoch');
 if(fresh){const raw=canonicalWorldJson(fixture);ok(raw==="{\"accounts\":[{\"id\":\"FIX-EMPLOYER\",\"opening_lot\":{\"amount_minor\":100,\"class\":\"clean\",\"id\":\"FIX-LOT-ORG-OPEN\",\"origin_event_id\":\"FIX-OPEN-ENDOW\",\"origin_kind\":\"once_only_initial_endowment\"},\"owner_id\":\"FIX-ORG\"},{\"id\":\"FIX-WORKER\",\"opening_lot\":null,\"owner_id\":\"FIX-W\"}],\"actor\":{\"ability\":{\"acquired\":null,\"basis\":\"pre_phenomenon_fixture\",\"intended\":null},\"access\":{\"locations\":[\"LOC-0015\",\"LOC-0003\"],\"routes\":[],\"worksite_task\":\"FIX-TASK-MAINTENANCE\"},\"condition\":{\"authority\":\"synthetic_initial_condition_only\",\"basic_maintenance_eligible\":true,\"illnesses\":[],\"injuries\":[],\"life_status\":\"living\",\"walking_eligible\":true},\"control\":\"autonomous\",\"goals\":[\"maintain_building\",\"preserve_privacy\",\"rest_when_chosen\"],\"history\":[{\"at_civil\":{\"day\":1,\"hour\":12,\"millisecond\":0,\"minute\":0,\"month\":6,\"second\":0,\"year\":2010},\"id\":\"FIX-H-TRAIN\",\"kind\":\"basic_maintenance_training_completed\",\"provenance\":\"synthetic_authored_initialization\"},{\"at_civil\":{\"day\":1,\"hour\":12,\"millisecond\":0,\"minute\":0,\"month\":9,\"second\":0,\"year\":2026},\"id\":\"FIX-H-HOME\",\"kind\":\"residence_access_granted\",\"location_id\":\"LOC-0015\",\"provenance\":\"synthetic_authored_initialization\"},{\"agreement_id\":\"FIX-AGREEMENT\",\"at_civil\":{\"day\":6,\"hour\":12,\"millisecond\":0,\"minute\":0,\"month\":9,\"second\":0,\"year\":2026},\"id\":\"FIX-H-AGREE\",\"kind\":\"work_agreement_accepted\",\"provenance\":\"synthetic_authored_initialization\"}],\"home_id\":\"LOC-0015\",\"household_id\":\"FIX-HH-W\",\"id\":\"FIX-W\",\"initial_location_id\":\"LOC-0003\",\"knowledge\":[{\"basis_event_id\":\"FIX-H-HOME\",\"claim\":\"own residence access LOC-0015\",\"id\":\"FIX-E-SELF-HOME\",\"recipient_id\":\"FIX-W\",\"scope\":\"self_record\"},{\"basis_event_id\":\"FIX-H-AGREE\",\"claim\":\"own accepted agreement FIX-AGREEMENT at LOC-0003\",\"id\":\"FIX-E-SELF-AGREE\",\"recipient_id\":\"FIX-W\",\"scope\":\"self_record\"}],\"opening_activity\":null,\"optional_npc_needs\":{\"fatigue\":false,\"hunger\":false,\"hygiene\":false,\"mental_health\":false,\"sleep\":false,\"thirst\":false},\"origin\":\"synthetic_local_fixture\",\"origin_region_id\":\"FIX-REGION\",\"region_reservation\":\"required_from_world_authority_bound_to_FIX-REGION\",\"species\":\"human\",\"worksite_id\":\"LOC-0003\"},\"agreement\":{\"accepted_event_id\":\"FIX-H-AGREE\",\"carry_numerator\":0,\"currency\":\"CR\",\"employer_account_id\":\"FIX-EMPLOYER\",\"employer_entity_id\":\"FIX-ORG\",\"id\":\"FIX-AGREEMENT\",\"paid_minor\":0,\"payable_minor\":0,\"rate_minor_per_hour\":1800,\"status\":\"accepted_active\",\"task_id\":\"FIX-TASK-MAINTENANCE\",\"version\":1,\"worker_account_id\":\"FIX-WORKER\",\"worker_id\":\"FIX-W\",\"worksite_id\":\"LOC-0003\"},\"calendar_version\":\"gregorian-ms-v1\",\"employer\":{\"account_id\":\"FIX-EMPLOYER\",\"authority\":\"synthetic_authored_initialization\",\"entity_id\":\"FIX-ORG\",\"task_id\":\"FIX-TASK-MAINTENANCE\",\"task_status\":\"available_at_opening_fixture_only\",\"worksite_id\":\"LOC-0003\"},\"opening_civil\":{\"day\":7,\"hour\":8,\"millisecond\":0,\"minute\":5,\"month\":9,\"second\":0,\"year\":2026},\"opening_key\":\"FIX-W-OPEN-1\",\"sample_paths\":[{\"carry_numerator\":1800000,\"decision\":\"work\",\"earned_minor\":4,\"eligible_ms\":9000},{\"carry_numerator\":0,\"decision\":\"rest_or_refuse\",\"earned_minor\":0,\"eligible_ms\":0},{\"carry_numerator\":0,\"decision\":\"work\",\"earned_minor\":30,\"eligible_ms\":60000}],\"source\":{\"authority\":\"synthetic_authored_initialization\",\"npc_reference\":\"NPC-0001 in POPULATION_AND_EMPLOYMENT.md and LOCAL_LIFE.md\",\"qa_candidates\":[\"#101 m1a_initialization_review.json\",\"#96 m1a_finance_review.json\"]},\"status\":\"review_only\",\"unit\":{\"minor_per_cr\":100,\"ms_per_hour\":3600000},\"version\":\"npc-m1a-synthetic-v0.3\"}",'unreviewed fresh fixture');fixture=JSON.parse(raw);}
 ok(id(playerId)&&playerId==='FIX-P'&&typeof npcPolicy==='function'&&typeof canTraverse==='function',
    'unsupported demo actor or trusted policy');
 ok(typeof seed==='string'&&seed.length>0&&seed.length<=128,'invalid fixture seed');
 ok(typeof npcClock==='boolean'&& (npcClock ? seed===NPC_CLOCK_FIXTURE_SEED&&npcPolicy===decideM1aNpcIntent : seed!==NPC_CLOCK_FIXTURE_SEED),'incompatible NPC clock fixture identity or policy');
 ok(clinicApproachReview===false||(clinicApproachReview===true&&fresh&&npcClock),'clinic approach requires explicit age-free Clock review');
 ok(clinicBatchedWalkingReview===false||(clinicBatchedWalkingReview===true&&clinicApproachReview===true&&[7,8,9,10].includes(naturalBalanceReview?.version)),'batched clinic walking requires an explicit compatible natural review');
 ok(workRoleReview===false||((workRoleReview===true||workRoleReview==='charisma-v1'&&naturalBalanceReview?.version===10)&&fresh&&npcClock),'work role requires explicit age-free Clock review');
 ok(empathyReview===false||(empathyReview==='cue-v1'&&fresh&&npcClock&&naturalBalanceReview?.version===10),'empathy requires explicit Natural15 Clock review');
 ok(employmentExitReview===false||(employmentExitReview===true&&economyReview===true&&fresh&&npcClock),'employment exit requires explicit economy review');
 ok(employmentReapplicationReview===false||(employmentReapplicationReview===true&&economyReview===true&&fresh&&npcClock),'employment reapplication requires explicit economy review');
 ok(economyReview===false||(economyReview===true&&fresh&&npcClock),'economy requires explicit age-free review');
 ok(openingFinanceReview===null||(economyReview===true&&fresh&&npcClock&&exact(openingFinanceReview,['version','policy_id','amount_minor'])&&openingFinanceReview.version===1&&typeof openingFinanceReview.policy_id==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(openingFinanceReview.policy_id)&&int(openingFinanceReview.amount_minor)&&openingFinanceReview.amount_minor<=Number.MAX_SAFE_INTEGER-100),'invalid opening finance policy');
 ok(naturalBalanceReview===null||(fresh&&npcClock&&validNaturalBalancePolicy(naturalBalanceReview)),'invalid natural Balance policy');
 ok(maintenanceQualificationReview===null||(economyReview===true&&fresh&&npcClock&&naturalBalanceReview?.version>=2&&validMaintenanceQualificationReview(maintenanceQualificationReview)),'invalid maintenance qualification review');
 ok(awakeningReview===null||(fresh&&npcClock&&['open','choices','advance','capabilities'].every(k=>typeof awakeningReview[k]==='function')),'awakening requires explicit age-free review');
 // Explicit disposable health fixture only. No health assumed for legacy saves.
 const healthConfig=healthReview===null?null:copy(healthReview);
 const healthBinding=healthConfig===null?null:validateH1ClockReview(healthConfig);
 ok(healthBinding===null||(fresh&&npcClock),'health requires explicit age-free Clock review');
 const healthStage=healthBinding?.domainStage??null;
 ok(craftReview===false||([true,technicalCraftMode,perceptiveCraftMode,accessibleCraftMode].includes(craftReview)&&fresh&&npcClock&&economyReview&&healthStage&&naturalBalanceReview?.version===10),'craft requires explicit Natural15, health and economy review');
 const clinicTreatment=clinicTreatmentReview===null?null:copy(clinicTreatmentReview);
 ok(clinicTreatment===null||(fresh&&npcClock&&economyReview&&clinicApproachReview&&healthStage&&exact(clinicTreatment,['config','roster'])&&validB2ClinicConfig(clinicTreatment.config)&&clinicTreatment.config.rule.duration_ms===clinicTreatmentMs&&typeof healthStage.advanceTreatment==='function'),'invalid explicit clinic treatment review');
 ok(handcartReview===false||(handcartReview===true&&clinicApproachReview&&[8,9,10].includes(naturalBalanceReview?.version)&&healthStage&&typeof awakeningReview?.createHandcart==='function'),'handcart requires compatible clinic/health/mastery review');
 const handcartStage=handcartReview?awakeningReview.createHandcart(healthStage):null;
 ok(encounterReview===null||healthStage!==null,'encounter requires explicit H1 review');
 const encounterConfig=encounterReview===null?null:copy(encounterReview);
 const receiptVersion=row=>row==='LOOK'&&empathyReview==='cue-v1'?empathyObservationVersion:row==='ASK_WORK_ROLE'&&workRoleReview==='charisma-v1'?charismaRoleVersion:row==='M3_TACTICAL_STRIKE'&&isDurabilityTacticalDefinition(encounterConfig?.version)?durabilityTacticalVersion:clockContentVersion(row);
 const brace=encounterConfig?.version===gripBraceDefinitionVersion;
 ok(!brace||(naturalBalanceReview?.version>=4&&typeof awakeningReview?.createGripBrace==='function'),'combat ability requires scoped natural and mastery review');
 const encounterStage=encounterConfig===null?null:createM3EncounterReview(encounterConfig,healthStage,{expectedEpoch,gripBraceReview:brace?awakeningReview.createGripBrace():null});
 const worldVersion=healthBinding?'m1a-clock-h1-review-v1':npcClock?'m1a-clock-review-v1':'m1a-boundary-review-v1';
 const graph=compileLocalRouteDesign(routeCatalog), opening=toTick(fixture.opening_civil);
 ok(graph.location('LOC-0001')?.name==='Apartment B2'&&graph.route('RTE-0001')?.from==='LOC-0001',
    'unexpected B2 fixture geography');
 if(clinicApproachReview)verifyClinicApproachGraph(graph);
 const admission={world_id:'M1A-FIX',epoch_id:expectedEpoch,region_id:'FIX-REGION',
    reservation_id:'FIX-RESERVATION',generation_version:fresh?'g2-review':'g1',opening_key:fixture.opening_key,
    opening_ms:opening,opening_event_id:'FIX-OPEN-ENDOW'};
 const initial={version:worldVersion,calendar_version:CALENDAR_VERSION,
    world_id:admission.world_id,epoch_id:admission.epoch_id,revision:0,now_ms:opening,
    player:{actor_id:playerId,location_id:'LOC-0001',transit:null},
    npc:openM1aNpc(fixture,admission)};
 if(naturalBalanceReview!==null)initial.natural_balance=openNaturalBalance(initial,naturalBalanceReview);
 const maintenance=maintenanceQualificationReview===null?null:Object.freeze(copy(maintenanceQualificationReview));
 if(maintenance!==null)initial.maintenance_qualification_review=copy(maintenance);
 const maintenanceAllowed=(natural,p,revision,now_ms)=>qualifiesB2Maintenance(maintenance,natural,{world_id:initial.world_id,epoch_id:initial.epoch_id,actor_id:p.actor_id,actor_visible_revision:revision,now_ms});
 // Pinned genesis speed; immutable until a future versioned speed-growth policy.
 const walkingRate=naturalWalkingRate(initial.natural_balance);
 if(clinicApproachReview)initial.clinic_approach_review=true;
 if(clinicBatchedWalkingReview)initial.clinic_batched_walking_review=true;
 if(handcartStage){initial.handcart_review=true;initial.handcart=null;}
 if(workRoleReview)initial.work_role_review=workRoleReview;
 if(empathyReview)initial.empathy_review=empathyReview;
 if(employmentReapplicationReview)initial.employment_reapplication_review=true;
 if(employmentExitReview)initial.employment_exit_review=true;
 const openingFinance=openingFinanceReview===null?null:Object.freeze({version:1,world_id:admission.world_id,epoch_id:admission.epoch_id,actor_id:playerId,policy_id:openingFinanceReview.policy_id,amount_minor:openingFinanceReview.amount_minor});
 const stageEconomy=(e,p,row,start,end,revision,natural)=>{
   ok(!isMaintenanceJobRow(row)||maintenanceAllowed(natural,p,revision-1,start),'maintenance qualification not met');
   if(employmentReapplicationReview&&row==='APPLY_JOB'&&e.application!==null){
     assertB2OpeningFinance(e,openingFinance);
     const next=stageB2FixtureJobReapply(e,p,start,end,revision);
     assertB2OpeningFinance(next.state,openingFinance);
     return next;
   }
   return stageB2EconomyReview(e,p,row,start,end,revision,openingFinance,employmentExitReview);
 };
 if(npcClock)initial.npc_clock=openNpcClockWindows(initial.npc);
 if(economyReview)initial.economy=openB2EconomyReview(initial,openingFinance);
 if(awakeningReview)initial.awakening=awakeningReview.open(initial);
 if(healthStage){
   initial.health_review_config=copy(healthConfig);
   initial.health=healthBinding.open(initial);
   if(encounterStage){initial.encounter_review_config=copy(encounterConfig);initial.encounter=encounterStage.open(initial);}
 }
 if(clinicTreatment){initial.economy=openB2ClinicEconomyReview(initial,clinicTreatment.config,healthConfig.policy,openingFinance);initial.clinic_staff_review=openB2ClinicStaffReview(initial,clinicTreatment.config,healthConfig.policy,clinicTreatment.roster,openingFinance);}
 if(craftReview)initial.economy.craft_review=openCraftFixture(craftReview);
  const craftContext=w=>[projectNaturalBalance(w.natural_balance).values,healthStage.ownHealth(w,w.health)];
  const stageCraftAction=(w,row,end)=>{if(!isCraftRow(row))return null;ok(craftReview&&w.encounter?.phase!=='active','craft review not admitted');return stageCraftFixture(w,...craftContext(w),row,end);};
  // This initial review lane admits only positive-HP, damage-free recovery.
 // Each committed interval is evaluated once for both explicit subjects.
 const healthEligible=()=>copy(healthConfig.eligible);
 // The fixture owns this single object. Player commands contain no contact data.
 const obstructed=(incident,route,from)=>incident?.passage==='fully_obstructed'&&route==='RTE-0008'&&from==='LOC-0006';
 function stageHandcart(w,row,command,end){
   if(!isHandcartRow(row))return null;
   ok(handcartStage&&w.handcart&&w.encounter?.phase!=='active','handcart not admitted');
   const contact=row.includes('_GRIP_')?{actorId:playerId,contactId:command+'-C',surfaceId:'FIX-CART-HANDLE',directionId:'FIX-CART-D',solid:true,controllable:true,maintained:true,normalLoadPresent:true,areaMm2:1000,baseCoefficientPermille:500,heldMs:5000,startMs:w.now_ms,endMs:end}:null;
   const r=handcartStage.advance(w,w.handcart,{row_id:row,command_id:command,end_ms:end,contact});
   return {...r,effect:{kind:'handcart_incident',action:row,result:r.outcome.outcome,passage:r.outcome.passage,mastery_delta:r.masteryPatch?.mastery_delta??0,unlocked:r.masteryPatch?.unlocked??[]}};
 }
 function mergeHandcartMastery(a,r){if(!r?.masteryPatch)return a;ok(a,'missing awakening stage');return {...a,state:{...a.state,masteryHistory:r.masteryPatch.masteryHistory,progression:r.masteryPatch.progression}};}
 function discoverHandcart(w,s){return handcartStage&&s===null&&w.player.location_id==='LOC-0006'&&w.player.transit===null?handcartStage.open(w):s;}

 const advanceHealth=(world,state,end)=>healthBinding.advance(world,state,end).state;
 function clinicOffer(w){
   if(!clinicTreatment||w.player.transit!==null||w.player.location_id!==clinicTreatment.config.rule.location_id||w.encounter?.phase==='active')return null;
   try{return previewB2StaffedTreatmentReview(w,clinicTreatment.config,healthConfig.policy,clinicTreatment.roster,{eligible:healthEligible()},openingFinance);}catch{return null;}
 }
 // Only an already admitted Clock row can call this; reconstruct the exact consent
 // from the current scoped choice, never accept staff or payment proof from UI.
 function clinicAction(w,row,end){
   if(row!==clinicTreatmentRow)return null;
   ok(clinicTreatment&&w.encounter?.phase!=='active'&&end===w.now_ms+clinicTreatmentMs,'clinic treatment unavailable or stale');
   const {service_id,provider_id,fee_minor}=clinicTreatment.config.rule;
   const {world_id,epoch_id,revision}=w,actor_id=w.player.actor_id,start_ms=w.now_ms,end_ms=end;
   const result=stageB2StaffedTreatmentReview(w,clinicTreatment.config,healthConfig.policy,clinicTreatment.roster,{eligible:healthEligible(),consent:{world_id,epoch_id,actor_id,revision,service_id,provider_id,start_ms,end_ms,fee_minor}},openingFinance);
   return {state:result.economy,health:result.health,effects:[{kind:'clinic_treatment',...result.own_outcome}]};
 }

 // Explicit synthetic consent is not production NPC consent. Require a complete
 // free five-second NPC clock window, with no concurrent recorded work.
 function encounterAvailability(w,clockAfter=null){
   const present=w.player.transit===null&&w.player.location_id==='LOC-0003'&&w.npc?.location_id==='LOC-0003'&&w.npc?.condition?.life_status==='living';
   const free=present&&w.npc_clock?.observed_ms===w.now_ms&&hasNpcContactWindow({npc:w.npc,cursor:w.npc_clock},'LOC-0003',clockAfter);
   return {world_id:w.world_id,epoch_id:w.epoch_id,revision:w.revision,actor_id:playerId,partner_id:'FIX-W',location_id:'LOC-0003',present,consented:present,contact_available:free};
 }
 function advanceEncounter(world,state,h,row,end,clockAfter,commandId=null){return encounterStage.advance(world,state,h,{row_id:row,command_id:commandId,end_ms:end,availability:encounterAvailability(world,isEncounterRow(row)?clockAfter:null),eligible:healthEligible()});}
 // Validate every claimed NPC state against deterministic replay. Reuse only
 // a previously verified, locally derived checkpoint within this gateway instance.
 const auditNpcClock=npcClock?createNpcClockAudit({npc:initial.npc,cursor:initial.npc_clock}):null;
 const replayHistoricalClock=encounterStage?createHistoricalNpcClockReplay():null;
 const nextLeg=(location,row)=>(clinicApproachReview?clinicApproachLeg(location,row):null)??(row==='RETURN'?
   (location==='LOC-0004'?['RTE-0003','LOC-0003']:location==='LOC-0003'?['RTE-0002','LOC-0002']:location==='LOC-0002'?['RTE-0001','LOC-0001']:null):
   row==='TRAVEL'?(location==='LOC-0003'?['RTE-0003','LOC-0004']:location==='LOC-0001'?['RTE-0001','LOC-0002']:location==='LOC-0002'?['RTE-0002','LOC-0003']:null):null);
 // Clock-mode review fixture only: the living worker remains at its opening
 // anchor throughout deterministic clock replay. A shared lobby is the only
 // admitted visibility area. Do not infer general perception from co-location.
 const canObserve=(player,npc)=>npcClock&&player.transit===null&&player.location_id==='LOC-0003'&&
   npc?.location_id===player.location_id&&npc.condition?.life_status==='living';
 const observation=(player,npc,end,revision,prior=null)=>{
   ok(canObserve(player,npc),'fixture observation not authorized');
   if(empathyReview==='cue-v1')return stageEmpathyObservation(player,npc,prior,end-5000,end,revision);
   return [{fact_id:'FIX-LOOK-'+revision,source_id:'FIX-PLAYER-'+revision,as_of_ms:end,
      text:'Someone else is present in the shared lobby.',certainty:'observed'}];
 };
 // V1/V2 fixed fixture speed preserved; V3 uses the explicit admitted rate table.
 const movementDuration=(p,row)=>{
   const t=p.transit,leg=t===null?nextLeg(p.location_id,row):null;
   const r=graph.route(t?.route_id??leg?.[0]);
   ok(r&&(t===null||row==='RESUME'&&t.paused),'invalid movement duration route');
   const remaining=r.distance_m*1000-(t?.progress_mm??0);
   ok(int(remaining)&&remaining>0,'invalid remaining distance');
   return clinicApproachReview&&isClinicApproachRoute(r.id)?clinicApproachSliceMs(remaining,t?.carry??0,walkingRate,initial.natural_balance?.policy.version??0,clinicBatchedWalkingReview):clockWalkSliceMs(remaining,t?.carry??0,walkingRate);
 };
 const moving=row=>['TRAVEL','RETURN','RESUME'].includes(row);
 const conditioningWalkContext=(p,row)=>{
   if(!clinicBatchedWalkingReview||!moving(row)||initial.natural_balance?.policy.version===10)return null;
   const route=p.transit?.route_id??nextLeg(p.location_id,row)?.[0];
   return isClinicApproachRoute(route)?{route_id:route,duration_ms:movementDuration(p,row)}:null;
 };
 function empathyContext(player,npc,natural,prior,revision,now,memory){
   if(empathyReview!=='cue-v1'||!memory||!canObserve(player,npc)||!natural||conversationWindow(opening,now).end>MAX_TICK)return null;
   const ctx={world_id:npc.world_id,epoch_id:npc.epoch_id,encounter_id:'FIX-LOOK-'+revision,actor_id:player.actor_id,subject_id:npc.actor_id,revision,now,location_id:player.location_id,present:true,can_communicate:true};
   const knowledge=projectEmpathyCueFromReceipt(prior,ctx);
   if(!knowledge)return null;
   const values=projectNaturalBalance(natural).values;
   return reviewEmpathy(values,npc,knowledge,ctx)?.choice===empathyResponseRow?{values,knowledge,ctx}:null;
 }
 function empathyReply(player,npc,natural,prior,revision,start,end,memory,workReserved=null){
   const context=empathyContext(player,npc,natural,prior,revision,start,memory);
   ok(context,'fixture empathy response not authorized');
   const {values,knowledge,ctx}=context;
   return workReserved===null?replayEmpathy(values,npc,knowledge,ctx,memory,end):resolveEmpathy(values,npc,knowledge,ctx,memory,workReserved,end);
 }
 const conversation=row=>['TALK','ASK_NAME','ASK_CONTACT','ASK_WORK_ROLE',empathyResponseRow].includes(row);
 // Replay only deterministic fixture player movement, not NPC decisions or
 // historical access policy. A shaped receipt is not proof of an actual arrival.
 function auditPlayerReceipt(player,r,revision,npc=initial.npc,observed=false,memory=null,relationship=null,knownName=null,knownContact=null,sentMessages=new Set(),foundation=0,expectedEconomyEffects=[],expectedAwakeningFacts=[],knownWorkRole=null,natural=null,priorReceipt=null){
   const start=r.start_ms,end=r.end_ms,move=moving(r.source_row_id);
   ok(end===(conversation(r.source_row_id)?conversationWindow(opening,start).end:start+(move?movementDuration(player,r.source_row_id):(isTrainingPractice(r.source_row_id)||[STRENGTH_PRACTICE_ROW,AGILITY_PRACTICE_ROW].includes(r.source_row_id))?BALANCE_PRACTICE_MS:r.source_row_id===clinicTreatmentRow?clinicTreatmentMs:isEconomyRow(r.source_row_id)?economyDuration(r.source_row_id):isCraftRow(r.source_row_id)?craftDuration(r.source_row_id):isHomeRest(r.source_row_id)?HOME_REST_MS:isMinuteWait(r.source_row_id)?MINUTE_WAIT_MS:(m2Duration(r.source_row_id)??5000))),'fixture receipt interval mismatch');
   let next=player,effects=expectedEconomyEffects,outcome=expectedEconomyEffects.some(e=>e.kind==='handcart_incident'&&e.result==='failed_actual')?'failed_actual':'completed';
   if(move){
     let transit=player.transit;
     if(transit===null){
       const leg=nextLeg(player.location_id,r.source_row_id);
       ok(leg,'fixture receipt route mismatch');
       transit={calendar_version:CALENDAR_VERSION,route_id:leg[0],from:player.location_id,
         to:leg[1],mode:'walk',started_ms:start,last_ms:start,progress_mm:0,carry:0,paused:false};
     }else ok(r.source_row_id==='RESUME'&&transit.paused,'fixture receipt route mismatch');
     const moved=stageLocalTravelInterval(graph,transit,{calendar_version:CALENDAR_VERSION,
       start_ms:start,end_ms:end,rate_mm_per_s:walkingRate,can_traverse:true,resume:transit.paused,
       interrupt_at_end:true});
     next={actor_id:playerId,location_id:moved.location_id,transit:moved.transit};
     if(moved.transit){
       outcome='interrupted';
       effects=[{kind:'travel_progress',traversed_mm:moved.advanced_mm,
         remaining_mm:graph.route(transit.route_id).distance_m*1000-moved.transit.progress_mm}];
     }else effects=[{kind:'arrival',location_label:graph.location(moved.location_id).name}];
   }
   let response=null;
   if(['GREET','GREET_AGAIN'].includes(r.source_row_id)){
     ok(observed&&canObserve(player,npc),'fixture greeting not authorized');
     const repeat=r.source_row_id==='GREET_AGAIN';
     ok(!repeat||memory,'missing prior encounter evidence');
     const greeting=resolveM1aGreeting(npc,start,end,repeat?memory:null);outcome=greeting.outcome;response=greeting.response;
   }
   if(r.source_row_id==='TALK'){
     ok(observed&&memory&&canObserve(player,npc),'fixture conversation not authorized');
     const talk=replayM1aConversation(npc,start,end,memory);outcome=talk.outcome;response=talk.response;
   }
   if(r.source_row_id===empathyResponseRow){
      ok(followsEmpathyCue(r,priorReceipt,admission.epoch_id),'fixture empathy cue mismatch');
      const answer=empathyReply(player,npc,natural,priorReceipt,revision-1,start,end,memory);outcome=answer.outcome;response=answer.response;
    }
    if(r.source_row_id==='ASK_WORK_ROLE'){
     ok(workRoleReview&&observed&&memory&&relationship?.rapport>0&&knownName&&!knownWorkRole&&canObserve(player,npc),'fixture work role not authorized');
     const role=workRoleReview==='charisma-v1'?replayNatural15CharismaRole(npc,start,end,memory,projectNaturalBalance(natural).values):replayM1aWorkRole(npc,start,end,memory);outcome=role.outcome;response=role.response;
   }
   if(r.source_row_id==='ASK_NAME'){
     ok(observed&&memory&&relationship?.rapport>0&&!knownName&&canObserve(player,npc),'fixture name request not authorized');
     const name=replayB2Name(npc,start,end,relationship);outcome=name.outcome;response=name.response;
   }
   if(r.source_row_id==='ASK_CONTACT'){
     ok(observed&&memory&&relationship?.rapport>0&&knownName&&!knownContact&&canObserve(player,npc),'fixture contact request not authorized');
     const contact=replayB2Contact(npc,start,end,relationship,knownName,admission.epoch_id);outcome=contact.outcome;response=contact.response;
   }
   if(isHomeRest(r.source_row_id))ok(canHomeRest(player,npcClock),'fixture home rest not authorized');
   if(isMinuteWait(r.source_row_id))ok(canWaitMinute(player,npcClock),'fixture minute wait not authorized');
   if(isTrainingPractice(r.source_row_id))ok(canPracticeTraining(player,npcClock,r.source_row_id,foundation),'fixture training not authorized');
   if(r.source_row_id===STRENGTH_PRACTICE_ROW)ok(canPracticeStrength(player,npcClock,natural,start),'strength practice not authorized');
   if(r.source_row_id===AGILITY_PRACTICE_ROW)ok(canPracticeAgility(player,npcClock,natural,start),'agility practice not authorized');
   if(isB2Message(r.source_row_id))ok(knownContact&&player.transit===null&&!sentMessages.has(r.source_row_id),'fixture message not authorized');
   if(r.source_row_id==='END_CONTACT')ok(knownContact&&player.transit===null,'fixture contact withdrawal not authorized');
   const activity=next.transit?{remaining_mm:graph.route(next.transit.route_id).distance_m*1000-next.transit.progress_mm}:null;
   ok(r.outcome===outcome&&equal(r.own_effects,effects)&&equal(r.activity_view,activity)&&
      equal(r.visible_event_ids,['FIX-PLAYER-'+revision])&&equal(r.observed_facts,r.source_row_id==='LOOK'?observation(player,empathyReview==='cue-v1'?npc:initial.npc,end,revision,memory):expectedAwakeningFacts)&&
      equal(r.visible_counterparty_response,response),'fixture receipt causal mismatch');
   return next;
 }
 const initialRoot={format:'m1a-demo-gateway-v1',world_id:initial.world_id,seed,revision:0,world:initial,receipts:[]};
 if(store.read()===null)ok(store.compareAndSwap(null,canonicalWorldJson(initialRoot)),
   'concurrent fixture initialization');
 function read(){
   const raw=store.read();
   ok(typeof raw==='string'&&raw.length<MAX_CHECKPOINT_CHARS,'missing or oversized fixture checkpoint');
   const root=JSON.parse(raw);
   ok(canonicalWorldJson(root)===raw&&exact(root,['format','world_id','seed','revision','world','receipts'])&&
      root.format==='m1a-demo-gateway-v1'&&root.world_id===admission.world_id&&root.seed===seed&&
      int(root.revision)&&root.revision===root.world?.revision&&Array.isArray(root.receipts)&&root.receipts.length===root.revision&&
      root.world?.version===worldVersion&&
      root.world?.world_id===admission.world_id&&root.world?.epoch_id===admission.epoch_id&&
      root.world?.player?.actor_id===playerId,'invalid fixture checkpoint');
   // A record's digest proves byte integrity, not its journal envelope semantics.
   const commands = new Set();
   ok(healthStage?equal(root.world.health_review_config,healthConfig):!Object.hasOwn(root.world,'health_review_config'),'health review config mismatch');
   ok(encounterStage?equal(root.world.encounter_review_config,encounterConfig):!Object.hasOwn(root.world,'encounter_review_config'),'encounter review config mismatch');
   ok(employmentExitReview?root.world.employment_exit_review===true:!Object.hasOwn(root.world,'employment_exit_review'),'employment exit config mismatch');
   ok(employmentReapplicationReview?root.world.employment_reapplication_review===true:!Object.hasOwn(root.world,'employment_reapplication_review'),'employment reapplication config mismatch');
   ok(clinicApproachReview?root.world.clinic_approach_review===true:!Object.hasOwn(root.world,'clinic_approach_review'),'clinic approach config mismatch');
    ok(clinicTreatment?equal(root.world.clinic_staff_review,initial.clinic_staff_review):!Object.hasOwn(root.world,'clinic_staff_review'),'clinic staff config mismatch');
   ok(clinicBatchedWalkingReview?root.world.clinic_batched_walking_review===true:!Object.hasOwn(root.world,'clinic_batched_walking_review'),'clinic batched walking config mismatch');
   ok(handcartStage?root.world.handcart_review===true:!Object.hasOwn(root.world,'handcart_review'),'handcart config mismatch');
   ok(workRoleReview?root.world.work_role_review===workRoleReview:!Object.hasOwn(root.world,'work_role_review'),'work role review config mismatch');
   ok(empathyReview?root.world.empathy_review===empathyReview:!Object.hasOwn(root.world,'empathy_review'),'empathy review config mismatch');
   ok(maintenance===null?!Object.hasOwn(root.world,'maintenance_qualification_review'):equal(root.world.maintenance_qualification_review,maintenance),'maintenance qualification policy mismatch');
   let naturalBalance=initial.natural_balance;
   let economy=initial.economy,awakening=initial.awakening,health=initial.health,encounter=initial.encounter,handcart=initial.handcart;
   let historicalClock=encounterStage?{npc:initial.npc,cursor:initial.npc_clock}:null;
   let end = opening, player = initial.player, observed=false, memory=null, relationship=npcClock?openB2Relationship(initial.npc,admission.epoch_id):null,knownName=null,knownContact=null,sentMessages=new Set(),foundation=0,lastControlEnd=null,knownWorkRole=null;
   for (const [i, item] of root.receipts.entries()) {
     const r = item?.receipt;
     ok(exact(item,['command_id','choice_id','receipt']) && id(item.command_id) &&
       id(item.choice_id) && !commands.has(item.command_id) && r &&
       r.command_id===item.command_id && r.source_choice_id===item.choice_id &&
       r.receipt_id===`RCPT-${item.command_id}` && r.world_id===admission.world_id &&
       r.epoch_id===admission.epoch_id && r.actor_id===playerId &&
       ['TRAVEL','RETURN','RESUME','WAIT',MINUTE_WAIT_ROW,HOME_REST_ROW,'LOOK','GREET','GREET_AGAIN','TALK','ASK_NAME','ASK_CONTACT','ASK_WORK_ROLE',empathyResponseRow,'END_CONTACT',...trainingRows,STRENGTH_PRACTICE_ROW,AGILITY_PRACTICE_ROW,...messageRows,...economyRows,...awakeningRows,...allEncounterRows,...handcartRows,...craftRows,clinicTreatmentRow].includes(r.source_row_id) &&
       item.choice_id===`${r.source_row_id}-${i}` && r.start_ms===end &&
       int(r.end_ms) && r.end_ms>r.start_ms && r.end_ms<=MAX_TICK &&
       r.resulting_public_head?.actor_visible_revision===i+1 &&
       r.content_version===(receiptVersion(r.source_row_id)),'invalid fixture receipt chain');
     validateM1aScopedReceipt(r,{command_id:item.command_id,choice_id:item.choice_id,
       row_id:r.source_row_id,world_id:admission.world_id,epoch_id:admission.epoch_id,
       actor_id:playerId,actor_visible_revision:i,prepared_ms:end});
     let economyEffects=[];
     if(isEconomyRow(r.source_row_id)){ok(economyReview,'economy review not enabled');const staged=stageEconomy(economy,player,r.source_row_id,r.start_ms,r.end_ms,i+1,naturalBalance);economy=staged.state;economyEffects=staged.effects;}
     const crafted=stageCraftAction({...initial,player,revision:i,now_ms:r.start_ms,economy,natural_balance:naturalBalance,health,encounter},r.source_row_id,r.end_ms);if(crafted){economy=crafted.state;economyEffects.push(...crafted.effects);}
      let awakeningFacts=[];
      const incidentBefore={...initial,player,revision:i,now_ms:r.start_ms,natural_balance:naturalBalance,health,awakening,encounter,handcart};
      const incident=stageHandcart(incidentBefore,r.source_row_id,r.command_id,r.end_ms);
      if(incident){handcart=incident.state;economyEffects.push(incident.effect);}
      if(moving(r.source_row_id)){const leg=player.transit?[player.transit.route_id,player.transit.to]:nextLeg(player.location_id,r.source_row_id);ok(!obstructed(handcart,leg?.[0],player.transit?.from??player.location_id),'historical blocked passage');}
      if(isAwakeningRow(r.source_row_id))ok(awakeningReview,'awakening review not enabled');
      if(awakeningReview){const a=mergeHandcartMastery(awakeningReview.advance({...initial,player,revision:i,now_ms:r.start_ms},awakening,r.source_row_id,r.command_id,r.end_ms),incident);awakening=a.state;economyEffects.push(...a.effects);awakeningFacts=a.facts;}
      if(isEncounterRow(r.source_row_id))ok(encounterStage,'encounter review not enabled');
      if(r.source_row_id===clinicTreatmentRow)ok(clinicTreatment&&healthStage,'clinic review not enabled');
       if(healthStage){const before={...initial,player,revision:i,now_ms:r.start_ms,economy,health,encounter,...(naturalBalance?{natural_balance:naturalBalance}:{}),...(historicalClock?{npc:historicalClock.npc,npc_clock:historicalClock.cursor}:{})};ok(healthBinding.allows(before,health,r.source_row_id)||(encounterStage&&isEncounterWithdrawal(r.source_row_id)),'health-dependent replay action denied');
         const treatment=clinicAction(before,r.source_row_id,r.end_ms);if(treatment){economy=treatment.state;economyEffects.push(...treatment.effects);}
         if(encounterStage){const nextClock=replayHistoricalClock(historicalClock,{start_ms:r.start_ms,end_ms:r.end_ms});const e=advanceEncounter({...before,awakening:incidentBefore.awakening},encounter,health,r.source_row_id,r.end_ms,nextClock,r.command_id);if(e.masteryPatch)awakening=mergeHandcartMastery({state:awakening},e).state;encounter=e.encounter;health=treatment?treatment.health:e.health;historicalClock=nextClock;if(e.outcome)economyEffects.push(e.outcome);}else health=treatment?treatment.health:advanceHealth(before,health,r.end_ms);}
      const walkContext=conditioningWalkContext(player,r.source_row_id);
      player=auditPlayerReceipt(player,r,i+1,root.world.npc,observed,memory,relationship,knownName,knownContact,sentMessages,foundation,economyEffects,awakeningFacts,knownWorkRole,naturalBalance,i?root.receipts[i-1].receipt:null);
     if(naturalBalance)naturalBalance=advanceNaturalBalance(naturalBalance,r,walkContext);
     handcart=discoverHandcart({...initial,player,revision:i+1,now_ms:r.end_ms},handcart);
     foundation=advanceFoundation(foundation,r.source_row_id);
     if(r.source_row_id===CONTROL_PRACTICE_ROW)lastControlEnd=r.end_ms;
     if(r.source_row_id==='ASK_WORK_ROLE'&&r.outcome==='completed')knownWorkRole={fact_id:'FIX-WORK-ROLE-'+(i+1),source_id:r.visible_counterparty_response.source_id,as_of_ms:r.end_ms,text:r.visible_counterparty_response.text,certainty:'reported'};
     if(r.source_row_id==='ASK_NAME'&&r.outcome==='completed')knownName={fact_id:'FIX-NAME-'+(i+1),source_id:r.visible_counterparty_response.source_id,as_of_ms:r.end_ms,text:r.visible_counterparty_response.text,certainty:'reported'};
     if(r.source_row_id==='ASK_CONTACT'&&r.outcome==='completed')knownContact={fact_id:'FIX-CONTACT-'+(i+1),source_id:r.visible_counterparty_response.source_id,as_of_ms:r.end_ms,text:r.visible_counterparty_response.text,certainty:'reported'};
     if(r.source_row_id==='ASK_CONTACT'&&r.outcome==='completed')sentMessages.clear();
     if(r.source_row_id==='END_CONTACT'){knownContact=null;sentMessages.clear();}
     if(isB2Message(r.source_row_id))sentMessages.add(r.source_row_id);
     if(['GREET','GREET_AGAIN'].includes(r.source_row_id))memory=rememberM1aGreeting(root.world.npc,r,memory);
     if(['GREET','GREET_AGAIN','TALK'].includes(r.source_row_id))relationship=advanceB2Relationship(relationship,r);
     if(moving(r.source_row_id))observed=false;
     if(r.source_row_id==='LOOK')observed=true;
     commands.add(item.command_id); end=r.end_ms;
   }
   ok(end===root.world.now_ms,'fixture receipt head time mismatch');
   ok(equal(player,root.world.player),'fixture receipt player head mismatch');
   ok(naturalBalance?equal(naturalBalance,root.world.natural_balance):!Object.hasOwn(root.world,'natural_balance'),'natural Balance replay/config mismatch');
   ok(economyReview?equal(economy,root.world.economy):!Object.hasOwn(root.world,'economy'),'economy replay mismatch');
   ok(awakeningReview?equal(awakening,root.world.awakening):!Object.hasOwn(root.world,'awakening'),'awakening replay mismatch');
   ok(healthStage?equal(health,root.world.health):!Object.hasOwn(root.world,'health'),'health replay mismatch');
   ok(encounterStage?equal(encounter,root.world.encounter):!Object.hasOwn(root.world,'encounter'),'encounter replay mismatch');
   ok(handcartStage?equal(handcart,root.world.handcart):!Object.hasOwn(root.world,'handcart'),'handcart replay mismatch');
   if(npcClock)auditNpcClock(root.world);
   else ok(!Object.hasOwn(root.world,'npc_clock'),'incompatible NPC clock state');
   return {raw,root,observed,memory,relationship,knownName,knownContact,sentMessages,foundation,lastControlEnd,knownWorkRole};
 }
 const makeChoice=(world,row,label,durationMs,relationship=null)=>({
   choice_id:`${row}-${world.revision}`,row_id:row,row_version:receiptVersion(row),
   actor_id:playerId,world_id:world.world_id,epoch_id:world.epoch_id,
   actor_visible_revision:world.revision,prepared_ms:world.now_ms,
   expires_ms:Math.min(MAX_TICK,world.now_ms+60000),
   label,preview:{kind:'conditional',...(Number.isSafeInteger(durationMs)&&durationMs>0&&durationMs<=MAX_TICK-world.now_ms?{expected_duration_ms:durationMs}:{}),...(isBalancePractice(row)?{warning_text:'One minute of balance practice. Three completed foundation sessions unlock controlled practice; no guaranteed attribute growth.'}:row===CONTROL_PRACTICE_ROW?{warning_text:world.natural_balance?.policy.version===10?'One minute of controlled practice. This does not increase natural attributes.':world.natural_balance?(world.natural_balance.value===20?'One minute of controlled practice. Your natural Balance is already at its maximum.':'One minute of controlled practice, then a one-minute interval. Qualifying sessions count toward the next Balance increase.'):'One minute of controlled balance practice, followed by a one-minute interval before repeating it. No guaranteed attribute growth.'}:row==='ASK_NAME'?{warning_text:'The person may decline. A name is not permission to contact them.'}:row==='ASK_CONTACT'?{warning_text:'The person may decline. Exchange does not guarantee replies.'}:row==='END_CONTACT'?{warning_text:'Withdraw your contact permission. A new exchange requires consent.'}:{}),...(relationship?{warning_text:b2RelationshipPreview(relationship,row,world.now_ms+durationMs)}:{})},warnings:[]
 });
 // Only a boolean policy decision is authoritative, at availability and final admission.
 const routeAllowed=(query,world)=>{
   if(obstructed(world?.handcart,query.route_id,query.from))return false;
   const allowed=canTraverse(query);
   ok(allowed===true||allowed===false,'invalid route authority result');
   return allowed;
 };
 function available(world,observed=false,memory=null,relationship=null,knownName=null,knownContact=null,sentMessages=new Set(),foundation=0,lastControlEnd=null,knownWorkRole=null,priorReceipt=null){
   const p=world.player, choices=[];
   const encounterChoices=encounterStage?encounterStage.choices(world,world.encounter,world.health,encounterAvailability(world)).map(c=>makeChoice(world,c.row_id,c.label,c.duration_ms)):[];
   if(encounterStage&&world.encounter.phase==='active')return encounterChoices;
   if(p.transit){
     const t=p.transit,r=graph.route(t.route_id);
     if(walkingRate>0&&t.paused&&r&&routeAllowed({actor_id:playerId,route_id:t.route_id,
          from:t.from,to:t.to,at_ms:world.now_ms},world)===true&&world.now_ms+movementDuration(p,'RESUME')<=MAX_TICK)
       choices.push(makeChoice(world,'RESUME',`Resume toward ${graph.location(t.to).name}`,movementDuration(p,'RESUME')));
   }else {
     for(const row of ['TRAVEL','RETURN']){
       const next=nextLeg(p.location_id,row);
       if(walkingRate>0&&next&&routeAllowed({actor_id:playerId,route_id:next[0],
            from:p.location_id,to:next[1],at_ms:world.now_ms},world)===true&&world.now_ms+movementDuration(p,row)<=MAX_TICK)
         choices.push(makeChoice(world,row,`${row==='RETURN'?'Return toward':'Walk toward'} ${graph.location(next[1]).name}`,movementDuration(p,row)));
     }
   }
   if(npcClock&&p.transit===null&&p.location_id==='LOC-0003')choices.push(makeChoice(world,'LOOK','Look around the lobby',5000));
   if(observed&&canObserve(p,world.npc))choices.push(makeChoice(world,memory?'GREET_AGAIN':'GREET',
     memory?'Greet the person again':'Greet the person in the lobby',5000,relationship));
   if(observed&&memory&&canObserve(p,world.npc))
     choices.push(makeChoice(world,'TALK','Ask for a brief conversation',conversationWindow(opening,world.now_ms).end-world.now_ms,relationship));
   if(observed&&memory&&relationship?.rapport>0&&!knownName&&canObserve(p,world.npc)&&conversationWindow(opening,world.now_ms).end<=MAX_TICK)
     choices.push(makeChoice(world,'ASK_NAME','Ask the person’s name',conversationWindow(opening,world.now_ms).end-world.now_ms));
   if(observed&&memory&&relationship?.rapport>0&&knownName&&!knownContact&&canObserve(p,world.npc)&&conversationWindow(opening,world.now_ms).end<=MAX_TICK)
     choices.push(makeChoice(world,'ASK_CONTACT','Ask to exchange contact information',conversationWindow(opening,world.now_ms).end-world.now_ms));
   if(observed&&empathyContext(p,world.npc,world.natural_balance,priorReceipt,world.revision,world.now_ms,memory))choices.push(makeChoice(world,empathyResponseRow,'Ask if they need a moment',conversationWindow(opening,world.now_ms).end-world.now_ms));
   if(workRoleReview&&observed&&memory&&relationship?.rapport>0&&knownName&&!knownWorkRole&&canObserve(p,world.npc)&&conversationWindow(opening,world.now_ms).end<=MAX_TICK)
      choices.push(makeChoice(world,'ASK_WORK_ROLE','Ask about the person’s work',conversationWindow(opening,world.now_ms).end-world.now_ms));
    if(knownContact&&p.transit===null&&world.now_ms+5000<=MAX_TICK)choices.push(makeChoice(world,'END_CONTACT','Withdraw contact permission',5000));
   if(knownContact&&p.transit===null&&world.now_ms+5000<=MAX_TICK)for(const row of messageRows)if(!sentMessages.has(row))choices.push(makeChoice(world,row,b2MessageText(row),5000));
   if(canPracticeBalance(p,npcClock)&&world.now_ms+BALANCE_PRACTICE_MS<=MAX_TICK)choices.push(makeChoice(world,BALANCE_PRACTICE_ROW,'Practise balance for one minute',BALANCE_PRACTICE_MS));
   if(canPracticeTraining(p,npcClock,CONTROL_PRACTICE_ROW,foundation)&&controlSpacingRemaining(lastControlEnd,world.now_ms)===0&&world.now_ms+BALANCE_PRACTICE_MS<=MAX_TICK)choices.push(makeChoice(world,CONTROL_PRACTICE_ROW,'Practise controlled weight shifts for one minute',BALANCE_PRACTICE_MS));
   if(canPracticeStrength(p,npcClock,world.natural_balance,world.now_ms)&&world.now_ms+BALANCE_PRACTICE_MS<=MAX_TICK)choices.push(makeChoice(world,STRENGTH_PRACTICE_ROW,'Practise strength exercises for one minute',BALANCE_PRACTICE_MS));
   if(canPracticeAgility(p,npcClock,world.natural_balance,world.now_ms)&&world.now_ms+BALANCE_PRACTICE_MS<=MAX_TICK)choices.push(makeChoice(world,AGILITY_PRACTICE_ROW,'Practise footwork for one minute',BALANCE_PRACTICE_MS));
   choices.push(makeChoice(world,'WAIT','Wait here for five seconds',5000));
   if(canWaitMinute(p,npcClock)&&world.now_ms+MINUTE_WAIT_MS<=MAX_TICK)choices.push(makeChoice(world,MINUTE_WAIT_ROW,'Wait here for one minute',MINUTE_WAIT_MS));
   if(canHomeRest(p,npcClock)&&world.now_ms+HOME_REST_MS<=MAX_TICK)choices.push(makeChoice(world,HOME_REST_ROW,'Rest at home for five minutes',HOME_REST_MS));
   if(economyReview)for(const choice of economyChoices(world.economy,p,world.now_ms,employmentExitReview))if(!isMaintenanceJobRow(choice.row)||maintenanceAllowed(world.natural_balance,p,world.revision,world.now_ms))choices.push(makeChoice(world,choice.row,choice.label,choice.duration));
   if(employmentReapplicationReview&&maintenanceAllowed(world.natural_balance,p,world.revision,world.now_ms)&&canB2ExpiredJobReapply(world.economy,p,world.now_ms))choices.push(makeChoice(world,'APPLY_JOB','Reapply for the maintenance job',economyDuration('APPLY_JOB')));
   if(craftReview)for(const c of craftChoices(world,...craftContext(world)))choices.push(makeChoice(world,c.row,c.label,c.duration));
    if(awakeningReview&&world.now_ms+5000<=MAX_TICK)for(const c of awakeningReview.choices(world,world.awakening))if(world.now_ms+c.durationMs<=MAX_TICK)choices.push(makeChoice(world,c.rowId,c.label,c.durationMs));
   if(handcartStage&&world.handcart)for(const c of handcartStage.choices(world,world.handcart))choices.push(makeChoice(world,c.row_id,c.label,c.duration_ms));
   const offer=clinicOffer(world);if(offer)choices.push(makeChoice(world,clinicTreatmentRow,'Receive treatment — '+(offer.fee_minor/100).toFixed(2)+' CR',offer.duration_ms));
   return healthBinding?[...choices,...encounterChoices].filter(c=>healthBinding.allows(world,world.health,c.row_id)):[...choices,...encounterChoices];
 }
 function view(world,observed=false,memory=null,relationship=null,knownName=null,knownContact=null,sentMessages=new Set(),foundation=0,lastControlEnd=null,knownWorkRole=null,priorReceipt=null){
   const t=world.player.transit;
   const remaining=t?graph.route(t.route_id).distance_m*1000-t.progress_mm:0;
   const abilityPage=awakeningReview?.status?.(world,world.awakening)??null;
   const employment=economyReview?projectB2EmploymentStatus(world):null;
   const location=t?{route_id:t.route_id,traversed_mm:t.progress_mm,remaining_mm:remaining}:
     {anchor_id:world.player.location_id,label:graph.location(world.player.location_id)?.name};
   return {version:'ActorViewM1A-v1',world_id:world.world_id,epoch_id:world.epoch_id,
     actor_visible_revision:world.revision,actor_id:playerId,now_ms:world.now_ms,
     calendar_version:CALENDAR_VERSION,display_date:formatDate(world.now_ms),
     location,own_status:{...(world.natural_balance?{natural_balance:projectNaturalBalance(world.natural_balance)}:{}),...(economyReview?{credits:economyBalance(world.economy),inventory:projectOwnInventory(world,awakeningReview!==null),...(employment?{employment}:{})}:{}),...(healthStage?{health:healthBinding.ownHealth(world,world.health),own_injuries:healthStage.ownInjuries(world,world.health)}:{}),...(abilityPage?{ability_page:abilityPage}:{})},visible_facts:[...(knownName?[copy(knownName)]:[]),...(knownContact?[copy(knownContact)]:[]),...(knownWorkRole?[copy(knownWorkRole)]:[])],known_capabilities:awakeningReview?awakeningReview.capabilities(world,world.awakening):[],
     active_activity:t?{kind:'travel',route_id:t.route_id,
       traversed_mm:t.progress_mm,remaining_mm:remaining}:null,
     choices:available(world,observed,memory,relationship,knownName,knownContact,sentMessages,foundation,lastControlEnd,knownWorkRole,priorReceipt)};
 }
 const buildWork=(s,end,event)=>({
   world_id:s.world_id,epoch_id:s.epoch_id,causal_event_id:event,activity_id:'ACT-WORK-1',
   actor_id:s.npc.actor_id,agreement_id:s.npc.agreement.id,
   agreement_version:s.npc.agreement.version,
   employer_entity_id:s.npc.agreement.employer_entity_id,
   employer_account_id:s.npc.agreement.employer_account_id,
   worksite_id:s.npc.agreement.worksite_id,start_ms:s.now_ms,end_ms:end,
   eligible_elapsed_ms:end-s.now_ms,authorization_evidence_id:'FIX-H-AGREE',
   task_evidence_id:'FIX-TASK-MAINTENANCE',expected_subject_revision:s.npc.revision
 });

 function stage(world,choice,memory=null,relationship=null,knownName=null,commandId=null,priorReceipt=null){
   const isMove=moving(choice.row_id),s=copy(world),start=s.now_ms;
   let travel=null,route=null,before=0;
   const until=conversation(choice.row_id)?conversationWindow(opening,start).end:start+(isMove?movementDuration(s.player,choice.row_id):(isTrainingPractice(choice.row_id)||[STRENGTH_PRACTICE_ROW,AGILITY_PRACTICE_ROW].includes(choice.row_id))?BALANCE_PRACTICE_MS:choice.row_id===clinicTreatmentRow?clinicTreatmentMs:isEconomyRow(choice.row_id)?economyDuration(choice.row_id):isCraftRow(choice.row_id)?craftDuration(choice.row_id):isHomeRest(choice.row_id)?HOME_REST_MS:isMinuteWait(choice.row_id)?MINUTE_WAIT_MS:(m2Duration(choice.row_id)??5000));
   if(isHomeRest(choice.row_id))ok(canHomeRest(world.player,npcClock),'fixture home rest not authorized');
   if(isMinuteWait(choice.row_id))ok(canWaitMinute(world.player,npcClock),'fixture minute wait not authorized');
   if(isTrainingPractice(choice.row_id))ok(canPracticeBalance(world.player,npcClock),'fixture training not authorized');
   if(choice.row_id===STRENGTH_PRACTICE_ROW)ok(canPracticeStrength(world.player,npcClock,world.natural_balance,start),'strength practice not authorized');
   if(choice.row_id===AGILITY_PRACTICE_ROW)ok(canPracticeAgility(world.player,npcClock,world.natural_balance,start),'agility practice not authorized');
   ok(until<=MAX_TICK,'fictional time overflow');
   if(isMove){
     if(s.player.transit===null){
       const next=nextLeg(s.player.location_id,choice.row_id);
       ok(next,'invalid first route');
       route=graph.route(next[0]);
       ok(route,'fixture route missing');
       if(!routeAllowed({actor_id:playerId,route_id:route.id,from:s.player.location_id,
         to:next[1],at_ms:start},world))return null;
       s.player={actor_id:playerId,location_id:null,
         transit:{calendar_version:CALENDAR_VERSION,route_id:route.id,from:s.player.location_id,
           to:next[1],mode:'walk',started_ms:start,last_ms:start,
           progress_mm:0,carry:0,paused:false}};
     }else {
       ok(choice.row_id==='RESUME'&&s.player.transit.paused,'route not paused');
       route=graph.route(s.player.transit.route_id);
       ok(route,'fixture route missing');
       if(!routeAllowed({actor_id:playerId,route_id:route.id,
          from:s.player.transit.from,to:s.player.transit.to,at_ms:start},world))return null;
     }
     before=s.player.transit.progress_mm;
     travel={calendar_version:CALENDAR_VERSION,start_ms:start,end_ms:until,
       rate_mm_per_s:walkingRate,can_traverse:true,resume:s.player.transit.paused,
       interrupt_at_end:true};
   }
   // The fixture clock mode stages the NPC independently of player action boundaries.
   // Reuse the existing travel reducer with the original boundary record shape.
   if(npcClock){
     let snapshot={npc:world.npc,cursor:world.npc_clock},talk=null;
     if(conversation(choice.row_id)){
       const {begin}=conversationWindow(opening,start);
       snapshot=stageNpcClockWindows(snapshot,{start_ms:start,end_ms:begin});
       const workReserved=decideM1aNpcIntent(snapshot.npc,{start_ms:begin,end_ms:until})==='work';
       talk=choice.row_id===empathyResponseRow?empathyReply(world.player,snapshot.npc,world.natural_balance,priorReceipt,world.revision,start,until,memory,workReserved):choice.row_id==='ASK_CONTACT'?resolveB2Contact(snapshot.npc,start,until,relationship,knownName,workReserved,admission.epoch_id):choice.row_id==='ASK_NAME'?resolveB2Name(snapshot.npc,start,until,relationship,workReserved):choice.row_id==='ASK_WORK_ROLE'?(workRoleReview==='charisma-v1'?resolveNatural15CharismaRole(snapshot.npc,start,until,memory,workReserved,projectNaturalBalance(world.natural_balance).values):resolveM1aWorkRole(snapshot.npc,start,until,memory,workReserved)):resolveM1aConversation(snapshot.npc,start,until,memory,workReserved);
       snapshot=stageNpcClockWindows(snapshot,{start_ms:begin,end_ms:until});
       ok(equal(talk,choice.row_id===empathyResponseRow?empathyReply(world.player,snapshot.npc,world.natural_balance,priorReceipt,world.revision,start,until,memory):choice.row_id==='ASK_CONTACT'?replayB2Contact(snapshot.npc,start,until,relationship,knownName,admission.epoch_id):choice.row_id==='ASK_NAME'?replayB2Name(snapshot.npc,start,until,relationship):choice.row_id==='ASK_WORK_ROLE'?(workRoleReview==='charisma-v1'?replayNatural15CharismaRole(snapshot.npc,start,until,memory,projectNaturalBalance(world.natural_balance).values):replayM1aWorkRole(snapshot.npc,start,until,memory)):replayM1aConversation(snapshot.npc,start,until,memory)),'conversation occupancy mismatch');
     }else snapshot=stageNpcClockWindows(snapshot,{start_ms:start,end_ms:until});
     const clock=snapshot;
     const treatment=clinicAction(world,choice.row_id,until);
     const economy=treatment??stageCraftAction(world,choice.row_id,until)??(isEconomyRow(choice.row_id)?stageEconomy(world.economy,world.player,choice.row_id,start,until,s.revision+1,world.natural_balance):null);
     const incident=stageHandcart(world,choice.row_id,commandId,until);
     let awakening=awakeningReview?mergeHandcartMastery(awakeningReview.advance(world,world.awakening,choice.row_id,commandId,until),incident):null;
     const encounter=encounterStage?advanceEncounter(world,world.encounter,world.health,choice.row_id,until,clock,commandId):null;
     if(encounter?.masteryPatch)awakening=mergeHandcartMastery(awakening,encounter);
     // The noncombat encounter reducer advances its cursor; only the paid H1 state is committed for treatment.
     const health=treatment?treatment.health:encounter?encounter.health:healthStage?advanceHealth(world,world.health,until):null;
     const moved=isMove?stageLocalTravelInterval(graph,s.player.transit,travel):null;
     const player=moved?{actor_id:playerId,location_id:moved.location_id,transit:moved.transit}:s.player;
     const after=player.transit,arrived=isMove&&!after;
     const effects=isMove?(arrived?[{kind:'arrival',location_label:graph.location(player.location_id).name}]:
       [{kind:'travel_progress',traversed_mm:moved.advanced_mm,remaining_mm:route.distance_m*1000-after.progress_mm}]):[...(economy?.effects??[]),...(awakening?.effects??[]),...(encounter?.outcome?[encounter.outcome]:[]),...(incident?[incident.effect]:[])];
     return {talk,awakeningFacts:awakening?.facts??[],state:{...s,...(economy?{economy:economy.state}:{}),...(awakening?{awakening:awakening.state}:{}),...(healthStage?{health}:{}),...(encounter?{encounter:encounter.encounter}:{}),...(handcartStage?{handcart:discoverHandcart({...world,player,revision:s.revision+1,now_ms:until},incident?.state??world.handcart)}:{}),player,npc:clock.npc,npc_clock:clock.cursor,revision:s.revision+1,now_ms:until},
       receipt:{start_ms:start,end_ms:until,outcome:isMove&&!arrived?'interrupted':incident?.effect.result==='failed_actual'?'failed_actual':'completed',own_effects:effects,
       activity_view:after?{remaining_mm:graph.route(after.route_id).distance_m*1000-after.progress_mm}:null}};
   }
   const privateIntent=npcPolicy(copy(world.npc),{start_ms:start,end_ms:until});
   ok(['work','refuse','idle'].includes(privateIntent),'invalid NPC intent');
   const event=`FIX-NPC-${s.revision+1}`;
   const command={world_id:s.world_id,epoch_id:s.epoch_id,
     expected_revision:s.revision,start_ms:start,end_ms:until,travel,
     work:privateIntent==='work'?buildWork(s,until,event):null};
   // The reviewed travel/work boundary requires a staged domain action.
   // An independent NPC refusal or idle interval while the player waits advances the
   // fictional clock, but must not invent work or distance.
   const staged=(!isMove&&privateIntent!=='work')?
     {state:{...s,revision:s.revision+1,now_ms:until},private_effects:{travel:null,earned_minor:0}}:
     stageM1aTravelWorkBoundary(s,command,{
       travel:(t,i)=>stageLocalTravelInterval(graph,t,i),work:stageM1aWork});
   if(privateIntent==='refuse'){
     const fact={world_id:s.world_id,epoch_id:s.epoch_id,causal_event_id:event,
       actor_id:s.npc.actor_id,at_ms:until,opportunity_id:'FIX-WORK-OP',
       decision_id:'FIX-REST',expected_subject_revision:staged.state.npc.revision};
     staged.state.npc=stageM1aRefusal(staged.state.npc,fact).state;
   }
   const after=staged.state.player.transit,arrived=isMove&&!after;
   const moved=isMove?(arrived?route.distance_m*1000-before:after.progress_mm-before):0;
   const effects=isMove?(arrived?
      [{kind:'arrival',location_label:graph.location(staged.state.player.location_id).name}]:
      [{kind:'travel_progress',traversed_mm:moved,
        remaining_mm:route.distance_m*1000-after.progress_mm}]):[];
   return {state:staged.state,receipt:{start_ms:start,end_ms:until,
     outcome:isMove&&!arrived?'interrupted':'completed',own_effects:effects,
     activity_view:after?{remaining_mm:graph.route(after.route_id).distance_m*1000-after.progress_mm}:null}};
 }
 function submit(command){
   ok(exact(command,['choice_id','command_id'])&&id(command.choice_id)&&id(command.command_id),
      'invalid submitted command');
   const {raw,root,observed,memory,relationship,knownName,knownContact,sentMessages,foundation,lastControlEnd,knownWorkRole}=read();
   const replay=root.receipts.find(x=>x.command_id===command.command_id);
   if(replay){
     ok(replay.choice_id===command.choice_id,'divergent command identity');
     return {status:'committed',receipt:copy(replay.receipt)};
   }
   const priorReceipt=root.receipts.at(-1)?.receipt??null;
   const choice=available(root.world,observed,memory,relationship,knownName,knownContact,sentMessages,foundation,lastControlEnd,knownWorkRole,priorReceipt).find(c=>c.choice_id===command.choice_id);
   if(!choice||root.world.now_ms>choice.expires_ms)return {status:'rejected'};
   const result=stage(root.world,choice,memory,relationship,knownName,command.command_id,priorReceipt);
   if(result===null)return {status:'rejected'};
   const greeting=['GREET','GREET_AGAIN'].includes(choice.row_id)?
     resolveM1aGreeting(result.state.npc,result.receipt.start_ms,result.receipt.end_ms,choice.row_id==='GREET_AGAIN'?memory:null):null;
   const receipt={receipt_id:`RCPT-${command.command_id}`,
     command_id:command.command_id,world_id:root.world.world_id,epoch_id:root.world.epoch_id,
     actor_id:playerId,source_choice_id:choice.choice_id,source_row_id:choice.row_id,
     start_ms:result.receipt.start_ms,end_ms:result.receipt.end_ms,
     outcome:result.talk?.outcome??greeting?.outcome??result.receipt.outcome,visible_event_ids:[`FIX-PLAYER-${result.state.revision}`],
     observed_facts:choice.row_id==='LOOK'?observation(result.state.player,result.state.npc,result.state.now_ms,result.state.revision,memory):(result.awakeningFacts??[]),own_effects:result.receipt.own_effects,
     visible_counterparty_response:result.talk?.response??greeting?.response??null,activity_view:result.receipt.activity_view,
     resulting_public_head:{actor_visible_revision:result.state.revision},
     content_version:receiptVersion(choice.row_id)};
   validateM1aScopedReceipt(receipt,{command_id:command.command_id,choice_id:choice.choice_id,
     row_id:choice.row_id,world_id:root.world.world_id,epoch_id:root.world.epoch_id,
     actor_id:playerId,actor_visible_revision:root.revision,prepared_ms:root.world.now_ms});
   const replayTreatment=clinicAction(root.world,choice.row_id,receipt.end_ms);
   const replayEconomy=replayTreatment??stageCraftAction(root.world,choice.row_id,receipt.end_ms)??(isEconomyRow(choice.row_id)?stageEconomy(root.world.economy,root.world.player,choice.row_id,receipt.start_ms,receipt.end_ms,result.state.revision,root.world.natural_balance):null);
   if(replayEconomy)ok(equal(replayEconomy.state,result.state.economy),'economy staged replay mismatch');
   const replayIncident=stageHandcart(root.world,choice.row_id,command.command_id,receipt.end_ms);
   if(handcartStage)ok(equal(discoverHandcart(result.state,replayIncident?.state??root.world.handcart),result.state.handcart),'handcart staged replay mismatch');
   let replayAwakening=awakeningReview?mergeHandcartMastery(awakeningReview.advance(root.world,root.world.awakening,choice.row_id,command.command_id,receipt.end_ms),replayIncident):null;
   const replayEncounter=encounterStage?advanceEncounter(root.world,root.world.encounter,root.world.health,choice.row_id,receipt.end_ms,{npc:result.state.npc,cursor:result.state.npc_clock},command.command_id):null;
   if(replayEncounter?.masteryPatch)replayAwakening=mergeHandcartMastery(replayAwakening,replayEncounter);
   if(replayAwakening)ok(equal(replayAwakening.state,result.state.awakening),'awakening staged replay mismatch');
   if(replayEncounter)ok(equal(replayEncounter.encounter,result.state.encounter)&&equal(replayTreatment?replayTreatment.health:replayEncounter.health,result.state.health),'encounter staged replay mismatch');
   else if(healthStage)ok(equal(replayTreatment?replayTreatment.health:advanceHealth(root.world,root.world.health,receipt.end_ms),result.state.health),'health staged replay mismatch');
   ok(equal(auditPlayerReceipt(root.world.player,receipt,result.state.revision,result.state.npc,observed,memory,relationship,knownName,knownContact,sentMessages,foundation,[...(replayEconomy?.effects??[]),...(replayAwakening?.effects??[]),...(replayEncounter?.outcome?[replayEncounter.outcome]:[]),...(replayIncident?[replayIncident.effect]:[])],replayAwakening?.facts??[],knownWorkRole,root.world.natural_balance,priorReceipt),result.state.player),
      'fixture staged player mismatch');
   if(npcClock)auditNpcClock(result.state);
   if(['GREET','GREET_AGAIN','TALK'].includes(receipt.source_row_id))advanceB2Relationship(relationship,receipt);
   const naturalBalance=root.world.natural_balance?advanceNaturalBalance(root.world.natural_balance,receipt,conditioningWalkContext(root.world.player,receipt.source_row_id)):null;
   const next={...root,revision:result.state.revision,world:naturalBalance?{...result.state,natural_balance:naturalBalance}:result.state,
     receipts:[...root.receipts,{command_id:command.command_id,
       choice_id:command.choice_id,receipt}]};
   const nextBytes=canonicalWorldJson(next);
   // Reject a commit the same gateway could not reopen. This is a fixture
   // capacity boundary, not a production history-retention policy.
   if(nextBytes.length>=MAX_CHECKPOINT_CHARS)return {status:'rejected'};
   if(!store.compareAndSwap(raw,nextBytes))return {status:'pending'};
   // Match the stable byte ordering used when reading persisted receipts.
   return {status:'committed',receipt:JSON.parse(canonicalWorldJson(receipt))};
 }
 function reconcile(command){
   ok(exact(command,['command_id'])&&id(command.command_id),'invalid reconciliation');
   const receipt=read().root.receipts.find(x=>x.command_id===command.command_id);
   return receipt?{status:'committed',receipt:copy(receipt.receipt)}:{status:'pending'};
 }
 // B2 has a fixed epoch and an append-only actor revision chain. A superseded
 // revision cannot admit the original choice again. Absence alone is not rejection.
 function reconcilePrepared(binding){
   ok(exact(binding,['command_id','choice_id','row_id','prepared_ms','world_id','epoch_id','actor_id','actor_visible_revision'])&&
      id(binding.command_id)&&id(binding.choice_id)&&id(binding.row_id)&&
      int(binding.actor_visible_revision)&&int(binding.prepared_ms)&&
      binding.choice_id===binding.row_id+'-'+binding.actor_visible_revision,'invalid reconciliation binding');
   const {root}=read(),w=root.world;
   ok(binding.world_id===w.world_id&&binding.epoch_id===w.epoch_id&&binding.actor_id===playerId,'foreign reconciliation binding');
   const committed=root.receipts.find(x=>x.command_id===binding.command_id);
   if(committed){
     const receipt=validateM1aScopedReceipt(committed.receipt,binding);
     ok(receipt.resulting_public_head.actor_visible_revision===binding.actor_visible_revision+1&&
        receipt.start_ms===binding.prepared_ms,'invalid committed binding');
     return {status:'committed',receipt:copy(receipt)};
   }
   if(root.revision>binding.actor_visible_revision){
     const successor=root.receipts[binding.actor_visible_revision].receipt;
     ok(successor.start_ms===binding.prepared_ms,'invalid superseded binding time');
     return {status:'rejected'};
   }
   return {status:'pending'};
 }
 read(); // Reject incompatible stored data before exposing a gateway.
 return Object.freeze({readView:async()=>{const {root,observed,memory,relationship,knownName,knownContact,sentMessages,foundation,lastControlEnd,knownWorkRole}=read();return view(root.world,observed,memory,relationship,knownName,knownContact,sentMessages,foundation,lastControlEnd,knownWorkRole,root.receipts.at(-1)?.receipt??null)},
   readFrame:async()=>{const {root,observed,memory,relationship,knownName,knownContact,sentMessages,foundation,lastControlEnd,knownWorkRole}=read();return {view:view(root.world,observed,memory,relationship,knownName,knownContact,sentMessages,foundation,lastControlEnd,knownWorkRole,root.receipts.at(-1)?.receipt??null),receipts:root.receipts.map(item=>copy(item.receipt))};},
   submit:async command=>submit(command),
   reconcile:async command=>reconcile(command),
   reconcilePrepared:async binding=>reconcilePrepared(binding)});
}
