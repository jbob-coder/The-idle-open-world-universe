import {empathyResponseRow,empathyResponseVersion,validEmpathyResponseReceipt} from './natural15_empathy_response_receipt.mjs';
import {empathyObservationVersion,validEmpathyObservationReceipt} from './natural15_empathy_observation.mjs';
import {RESIGN_JOB_ROW,EMPLOYMENT_EXIT_VERSION,validEmploymentExitReceipt,validEmploymentExitEffect} from './b2_employment_exit.mjs';
import {clinicTreatmentRow,clinicTreatmentVersion,validClinicTreatmentEffect,validClinicTreatmentReceipt,clinicTreatmentNarration} from './b2_m2_receipt_contract.mjs';
import {isHandcartRow,handcartVersion,handcartRestorationVersion,handcartCreativityVersion,validHandcartEffect,validHandcartReceipt} from './rpg_handcart_receipt.mjs';
// Portable player-side controller. The injected gateway is the only authority.
// It must authenticate the actor, issue prepared choices, and return committed scoped receipts.
import {validB2EmploymentStatus} from './b2_employment_status.mjs';
const fail = message => { throw Error(message); };
const id = value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(value);
const ms = value => Number.isSafeInteger(value) && value >= 0;
const copy = value => JSON.parse(JSON.stringify(value));

// Detach trusted transport data before schema checks. Validation, rendering and
// persistence must observe the same plain JSON values, not getters/toJSON hooks.
// Bound the snapshot above the existing 3M-character world checkpoint limit;
// the frame may also contain a view. This is not a sandbox for hostile Proxies.
function snapshotData(value, message) {
  let remaining = 4000000;
  const path = new Set();
  function charge(n) {
    remaining -= n;
    if (remaining < 0) fail(message);
  }
  function string(s) {
    if (s.length > remaining) fail(message);
    charge(JSON.stringify(s).length);
    return s;
  }
  function visit(v, depth) {
    if (depth > 64) fail(message);
    if (v === null) { charge(4); return null; }
    if (typeof v === 'string') return string(v);
    if (typeof v === 'boolean') { charge(v ? 4 : 5); return v; }
    if (typeof v === 'number' && Number.isFinite(v)) {
      charge(JSON.stringify(v).length); return v === 0 ? 0 : v;
    }
    if (!v || typeof v !== 'object' || path.has(v)) fail(message);
    const array = Array.isArray(v), proto = Object.getPrototypeOf(v);
    if (array ? proto !== Array.prototype : proto !== Object.prototype && proto !== null)
      fail(message);
    const descriptors = Object.getOwnPropertyDescriptors(v);
    const fields = Reflect.ownKeys(descriptors);
    charge(2);
    if (fields.length > remaining + 1) fail(message);
    path.add(v);
    let result;
    if (array) {
      const n = descriptors.length?.value;
      if (!Number.isSafeInteger(n) || n < 0 || fields.length !== n + 1 || n > remaining)
        fail(message);
      result = [];
      for (let i = 0; i < n; i++) {
        const d = Object.hasOwn(descriptors, String(i)) ? descriptors[String(i)] : null;
        if (!d?.enumerable || !Object.hasOwn(d, 'value')) fail(message);
        if (i) charge(1);
        result.push(visit(d.value, depth + 1));
      }
    } else {
      const entries = [];
      for (const k of fields) {
        const d = descriptors[k];
        if (typeof k !== 'string' || !d.enumerable || !Object.hasOwn(d, 'value'))
          fail(message);
        if (entries.length) charge(1);
        string(k); charge(1);
        entries.push([k, visit(d.value, depth + 1)]);
      }
      result = Object.fromEntries(entries);
    }
    path.delete(v);
    return result;
  }
  return visit(value, 0);
}

const keys = (value, required, optional = []) => value && typeof value === 'object' && !Array.isArray(value) &&
  required.every(key => Object.hasOwn(value, key)) &&
  Object.keys(value).every(key => required.includes(key) || optional.includes(key));


// Conservative M1-A projection subset. All future domain fields require a
// reviewed typed addition; accepting an arbitrary nested object leaks secrets.
// These validators check schema, not the gateway's actual observation authority.
const safeText = (value, limit = 1024) => typeof value === 'string' &&
  value.length > 0 && value.length <= limit && !/[\u0000-\u001f\u007f]/.test(value);
const record = (value, fields, required = []) => keys(value, required, fields);
const all = (value, validator) => Array.isArray(value) && value.length <= 256 &&
  value.every(validator);
function checkLocation(value) {
  return (record(value, ['anchor_id','label'], ['anchor_id']) &&
    id(value.anchor_id) && (value.label === undefined || safeText(value.label, 128))) ||
    (record(value, ['route_id','traversed_mm','remaining_mm'], ['route_id','traversed_mm','remaining_mm']) &&
      id(value.route_id) && ms(value.traversed_mm) && ms(value.remaining_mm));
}
function checkAbilityPage(p,view){
 const fields=['version','worldId','epochId','actor','revision','title','potential','mastery','rows'];
 if(!record(p,fields,fields)||p.version!=='M2AbilityPage-review-v1'||p.worldId!==view.world_id||p.epochId!==view.epoch_id||p.actor!==view.actor_id||p.revision!==view.actor_visible_revision||!safeText(p.title,128))return false;
 if(p.potential===null)return p.mastery===null&&Array.isArray(p.rows)&&p.rows.length===0&&['Not awakened','Ability information unavailable'].includes(p.title);
 if(!['F','E','D','C','B','A','S'].includes(p.potential)||!safeText(p.mastery,64))return false;
 const seen=new Set(),rowFields=['id','title','effect','status','mastery','requirements'];
 return all(p.rows,row=>{
  if(!record(row,rowFields,rowFields)||!id(row.id)||seen.has(row.id)||!safeText(row.title,128)||!safeText(row.effect)||!['Available','Locked — mastery','Locked — potential'].includes(row.status)||!safeText(row.mastery,64)||!all(row.requirements,x=>safeText(x,256)))return false;
  seen.add(row.id);return true;
 })&&p.rows.length>0;
}
import {AGILITY_PRACTICE_ROW,AGILITY_PRACTICE_VERSION,validAgilityPracticeReceipt,validNaturalBalanceStatus,STRENGTH_PRACTICE_ROW,STRENGTH_PRACTICE_VERSION,validStrengthPracticeReceipt} from './b2_training.mjs';
function checkOwnStatus(value,view) {
  if (!record(value, ['display_name','health','credits','alignment','background','ability_page','inventory','own_injuries','natural_balance','employment'])) return false;
  if (value.employment !== undefined && (value.credits === undefined || view.world_id!=='M1A-FIX' || view.actor_id!=='FIX-P' || view.epoch_id==='E1' || !validB2EmploymentStatus(value.employment))) return false;
  if (value.natural_balance !== undefined && !validNaturalBalanceStatus(value.natural_balance,view)) return false;
  if (value.ability_page !== undefined && !checkAbilityPage(value.ability_page,view)) return false;
  if (value.display_name !== undefined && !safeText(value.display_name, 128)) return false;
  if (value.health !== undefined && (!record(value.health, ['current','max'], ['current','max']) ||
      !ms(value.health.current) || !ms(value.health.max) || value.health.max === 0 || value.health.current > value.health.max)) return false;
  if (value.own_injuries !== undefined && (value.health === undefined || !validOwnInjuryList(value.own_injuries))) return false;
  if (value.credits !== undefined && (!record(value.credits, ['clean_minor','dirty_minor'],
      ['clean_minor','dirty_minor']) || !ms(value.credits.clean_minor) || !ms(value.credits.dirty_minor))) return false;
  if (value.inventory !== undefined) {
    const seen = new Set();
    if (!all(value.inventory, row => {
      if (!record(row, ['item_id','quantity'], ['item_id','quantity']) ||
          !id(row.item_id) || !ms(row.quantity) || row.quantity === 0 ||
          seen.has(row.item_id)) return false;
      seen.add(row.item_id);
      return true;
    })) return false;
  }
  if (value.alignment !== undefined && !['Hero','Villain','Undefined'].includes(value.alignment)) return false;
  if (value.background !== undefined && !id(value.background)) return false;
  return true;
}
function checkFact(value, upperTime) {
  return record(value, ['fact_id','source_id','as_of_ms','text','certainty'],
      ['fact_id','source_id','as_of_ms']) &&
    id(value.fact_id) && id(value.source_id) && ms(value.as_of_ms) &&
    value.as_of_ms <= upperTime &&
    (value.text === undefined || safeText(value.text)) &&
    (value.certainty === undefined || ['observed','reported','unknown'].includes(value.certainty));
}
function checkCapability(value) {
  return record(value, ['core_id','technique_id','learned_level'],
    ['core_id','technique_id','learned_level']) &&
    id(value.core_id) && id(value.technique_id) && ms(value.learned_level) && value.learned_level > 0;
}
function checkActivity(value) {
  return value === null ||
    (record(value, ['kind','route_id','traversed_mm','remaining_mm'],
      ['kind','route_id','traversed_mm','remaining_mm']) && value.kind === 'travel' &&
      id(value.route_id) && ms(value.traversed_mm) && ms(value.remaining_mm));
}
function checkDelta(value) {
  return record(value, ['field','delta'], ['field','delta']) &&
    ['health','clean_credits_minor','dirty_credits_minor','relationship'].includes(value.field) &&
    Number.isSafeInteger(value.delta);
}
import {MAX_TICK} from './world_calendar.mjs';
function checkPreview(value,preparedMs) {
  return record(value, ['kind','authorized_deltas','warning_text','expected_duration_ms'], ['kind']) &&
    ['exact','conditional','unresolved'].includes(value.kind) &&
    (value.authorized_deltas === undefined ||
      (value.kind === 'exact' && all(value.authorized_deltas, checkDelta))) &&
    (value.warning_text === undefined || safeText(value.warning_text, 256)) &&
    (value.expected_duration_ms === undefined || (ms(value.expected_duration_ms) && value.expected_duration_ms>0 && value.expected_duration_ms<=MAX_TICK-preparedMs));
}
import {fragmentRows as m2Rows,drillRow,drillBlockRow,drillBlockVersion,m2Duration,isDrillRow,drillTechniques,techniqueVersion,clockContentVersion,validClockReceiptVersion,workRoleRow,workRoleVersion,charismaRoleVersion,validCharismaRoleReceipt} from './b2_m2_receipt_contract.mjs';
const m2Version='m2-awakening-review-v1';
const drillVersion=clockContentVersion(drillRow);
const clockReceipt=validClockReceiptVersion;
import {isEncounterRow,encounterVersion,isTacticalRow,tacticalVersion,durabilityTacticalVersion,validDurabilityTacticalEffect,validTacticalEffect,validTacticalReceipt} from './m3_encounter_review.mjs';
import {validOwnInjuryList} from './h1_health_review.mjs';
import {isCraftRow,isCraftVersion,validCraftEffect,validCraftReceipt,craftNarration} from './natural15_craft_fixture.mjs';
function checkEffect(value) {
   if(validCraftEffect(value))return true;
  if(value?.kind==='job_resigned')return validEmploymentExitEffect(value);
  if(value?.kind==='clinic_treatment')return validClinicTreatmentEffect(value);
  if(value?.kind==='handcart_incident')return validHandcartEffect(value);
  if(value?.kind==='m3_tactical')return validTacticalEffect(value)||validDurabilityTacticalEffect(value);
  if(record(value,['kind','action','result','exchange_count','ending','own_hp_lost','own_injury_added'],['kind','action','result','exchange_count','ending','own_hp_lost','own_injury_added'])&&value.kind==='m3_encounter'&&isEncounterRow(value.action)&&!isTacticalRow(value.action)&&ms(value.exchange_count)&&value.exchange_count<=2&&typeof value.own_injury_added==='boolean'){
    if(value.action==='M3_ENTER')return value.result==='entered'&&value.exchange_count===0&&value.ending===null&&value.own_hp_lost===0&&!value.own_injury_added;
    if(value.action==='M3_WITHDRAW')return value.result==='withdrawn'&&value.exchange_count<2&&value.ending==='withdrawn'&&value.own_hp_lost===0&&!value.own_injury_added;
    if(value.exchange_count<1||value.ending!==(value.exchange_count===2?'completed':null))return false;
    return value.action==='M3_EXCHANGE'?value.result==='exchanged'&&value.own_hp_lost===2&&value.own_injury_added:value.result==='guarded'&&value.own_hp_lost===0&&!value.own_injury_added;
  }
  if(record(value,['kind','qualifying_ms','mastery_delta','unlocked','coefficient_permille','patch_mm2'],['kind','qualifying_ms','mastery_delta','unlocked','coefficient_permille','patch_mm2'])&&value.kind==='contact_drill'&&[30000,150000].includes(value.qualifying_ms)&&ms(value.mastery_delta)&&value.mastery_delta<=value.qualifying_ms*4&&all(value.unlocked,id)&&value.unlocked.length<=2&&new Set(value.unlocked).size===value.unlocked.length&&value.unlocked.every(x=>['AB-00001-N02','AB-00001-N03'].includes(x))&&value.coefficient_permille===700&&value.patch_mm2===1000)return true;
  if(record(value,['kind','qualifying_ms','mastery_delta','unlocked','coefficient_permille','patch_mm2','technique_id'],['kind','qualifying_ms','mastery_delta','unlocked','coefficient_permille','patch_mm2','technique_id'])&&value.kind==='contact_drill'&&value.qualifying_ms===30000&&ms(value.mastery_delta)&&value.mastery_delta<=120000&&all(value.unlocked,id)&&value.unlocked.length<=2&&new Set(value.unlocked).size===value.unlocked.length&&value.unlocked.every(x=>['AB-00001-N02','AB-00001-N03'].includes(x))&&((value.technique_id==='AB-00001-N02'&&value.coefficient_permille===300&&value.patch_mm2===1000)||(value.technique_id==='AB-00001-N03'&&value.coefficient_permille===700&&value.patch_mm2===2000)))return true;
  if(record(value,['kind','fragment'],['kind','fragment'])&&['inspected','claim'].includes(value.kind)&&id(value.fragment))return true;
  if(record(value,['kind','fragment','core','potential','basicUnderstanding'],['kind','fragment','core','potential','basicUnderstanding'])&&value.kind==='awakened'&&id(value.fragment)&&id(value.core)&&id(value.potential)&&value.basicUnderstanding===true)return true;
  return (record(value,['kind','rate_minor_per_hour'],['kind','rate_minor_per_hour'])&&['job_offer','job_accepted'].includes(value.kind)&&ms(value.rate_minor_per_hour)&&value.rate_minor_per_hour>0)||
    (record(value,['kind','earned_minor','paid_minor','payable_minor'],['kind','earned_minor','paid_minor','payable_minor'])&&value.kind==='work_wage'&&['earned_minor','paid_minor','payable_minor'].every(k=>ms(value[k])))||
    (record(value,['kind','item_id','quantity','currency','unit_price_minor','clean_spent_minor','dirty_spent_minor'],['kind','item_id','quantity','currency','unit_price_minor','clean_spent_minor','dirty_spent_minor'])&&value.kind==='purchase'&&id(value.item_id)&&ms(value.quantity)&&value.quantity>0&&value.currency==='CR'&&ms(value.unit_price_minor)&&value.unit_price_minor>0&&ms(value.clean_spent_minor)&&ms(value.dirty_spent_minor)&&BigInt(value.clean_spent_minor)+BigInt(value.dirty_spent_minor)===BigInt(value.quantity)*BigInt(value.unit_price_minor))|| (record(value, ['kind','location_label'], ['kind','location_label']) &&
    value.kind === 'arrival' && safeText(value.location_label, 128)) ||
    (record(value, ['kind','traversed_mm','remaining_mm'],
      ['kind','traversed_mm','remaining_mm']) && value.kind === 'travel_progress' &&
      ms(value.traversed_mm) && ms(value.remaining_mm));
}
function checkActivityView(value) {
  return value === null || (record(value, ['remaining_mm','route_id'], ['remaining_mm']) &&
    ms(value.remaining_mm) && (value.route_id === undefined || id(value.route_id)));
}
function checkResponse(value) {
  return value === null ||
    (record(value, ['source_id','text'], ['source_id','text']) &&
      id(value.source_id) && safeText(value.text));
}

function checkView(view) {
  if (!keys(view, ['version','world_id','epoch_id','actor_visible_revision','actor_id','now_ms','calendar_version',
    'display_date','location','own_status','visible_facts','known_capabilities','active_activity','choices']) ||
      view.version !== 'ActorViewM1A-v1' || !id(view.world_id) || !id(view.epoch_id) ||
      !id(view.actor_id) || !ms(view.actor_visible_revision) || !ms(view.now_ms) ||
      view.calendar_version !== 'gregorian-ms-v1' || !Array.isArray(view.choices) ||
      !safeText(view.display_date, 128) || !checkLocation(view.location) ||
      !checkOwnStatus(view.own_status,view) || !all(view.visible_facts, fact => checkFact(fact, view.now_ms)) ||
      !all(view.known_capabilities, checkCapability) || !checkActivity(view.active_activity)) fail('invalid actor view');
  const seen = new Set();
  for (const choice of view.choices) {
    if (!keys(choice, ['choice_id','row_id','row_version','actor_id','world_id','epoch_id',
      'actor_visible_revision','prepared_ms','expires_ms','label','preview','warnings'],
      ['target_view_id','known_technique_level_id']) || !id(choice.choice_id) || seen.has(choice.choice_id) ||
        choice.world_id !== view.world_id || choice.epoch_id !== view.epoch_id ||
        choice.actor_id !== view.actor_id || choice.actor_visible_revision !== view.actor_visible_revision ||
        !ms(choice.prepared_ms) || !ms(choice.expires_ms) || choice.prepared_ms > view.now_ms ||
        choice.expires_ms < choice.prepared_ms || typeof choice.label !== 'string' ||
        !id(choice.row_id) || !id(choice.row_version) ||
        (choice.target_view_id !== undefined && !id(choice.target_view_id)) ||
        (choice.known_technique_level_id !== undefined && !id(choice.known_technique_level_id)) ||
        !checkPreview(choice.preview,choice.prepared_ms) ||
        !all(choice.warnings, warning => safeText(warning, 256))) fail('invalid prepared choice');
    seen.add(choice.choice_id);
  }
  return copy(view);
}

function elapsed(msValue) {
  const whole = Math.floor(msValue / 1000);
  const fraction = msValue % 1000;
  return fraction ? `${whole}.${String(fraction).padStart(3, '0')} seconds` : `${whole} seconds`;
}

function renderReceipt(receipt) {
   if(receipt.content_version===handcartCreativityVersion){if(!validHandcartReceipt(receipt))fail('invalid creative handcart receipt');return 'Instead of lifting the handcart, you turn it on its wheels and guide it alongside the wall. The passage is clear.';}
   if(isCraftVersion(receipt.content_version))return craftNarration(receipt);
  if(receipt.content_version===clinicTreatmentVersion){const text=clinicTreatmentNarration(receipt);if(!text)fail('invalid clinic narration');return text;}
  const duration = receipt.end_ms - receipt.start_ms;
  const effects = receipt.own_effects;
  const arrival = effects.find(effect => effect.kind === 'arrival');
  const progress = effects.find(effect => effect.kind === 'travel_progress');
  const response = receipt.visible_counterparty_response;
  let sentence;
  if (arrival) {
    if (receipt.outcome !== 'completed') fail('contradictory arrival outcome');
    if (typeof arrival.location_label !== 'string' || !arrival.location_label) fail('invalid arrival fact');
    sentence = `You arrive at ${arrival.location_label} after ${elapsed(duration)}.`;
  } else if (progress) {
    if (receipt.outcome === 'refused') fail('contradictory travel outcome');
    if (!ms(progress.traversed_mm) || !ms(progress.remaining_mm)) fail('invalid travel fact');
    sentence = `You travel ${progress.traversed_mm} millimeters along the route in ${elapsed(duration)}. ${progress.remaining_mm} millimeters remain.`;
  } else {
    const endings = {completed: 'completes', refused: 'ends in a refusal', interrupted: 'is interrupted', failed_actual: 'fails after the attempt'};
    sentence = `You spend ${elapsed(duration)} on the action; it ${endings[receipt.outcome]}.`;
  }
  if (response !== null) {
    if (!response || !id(response.source_id) || typeof response.text !== 'string' || !response.text) fail('invalid attributed response');
    sentence += ` You hear the reply: “${response.text}”`;
  }
  return sentence;
}

function checkReceipt(receipt, pending) {
  if (!keys(receipt, ['receipt_id','command_id','world_id','epoch_id','actor_id','source_choice_id',
    'source_row_id','start_ms','end_ms','outcome','visible_event_ids','observed_facts','own_effects',
    'visible_counterparty_response','activity_view','resulting_public_head','content_version']) ||
      !id(receipt.receipt_id) || !id(receipt.command_id) || !id(receipt.actor_id) ||
      !id(receipt.world_id) || !id(receipt.epoch_id) || !id(receipt.source_choice_id) ||
      receipt.command_id !== pending.command_id || receipt.source_choice_id !== pending.choice_id ||
      receipt.source_row_id !== pending.row_id ||
      receipt.world_id !== pending.world_id || receipt.epoch_id !== pending.epoch_id ||
      receipt.actor_id !== pending.actor_id || !ms(receipt.start_ms) || !ms(receipt.end_ms) ||
      receipt.end_ms < receipt.start_ms || !['completed', 'refused', 'interrupted', 'failed_actual'].includes(receipt.outcome) ||
      !Array.isArray(receipt.visible_event_ids) || !Array.isArray(receipt.observed_facts) ||
      !all(receipt.visible_event_ids, id) ||
      !all(receipt.observed_facts, fact => checkFact(fact, receipt.end_ms)) ||
      !all(receipt.own_effects, checkEffect) ||
      !checkActivityView(receipt.activity_view) ||
      !checkResponse(receipt.visible_counterparty_response) || !id(receipt.content_version) ||
      !keys(receipt.resulting_public_head, ['actor_visible_revision']) ||
      !ms(receipt.resulting_public_head.actor_visible_revision) ||
      receipt.resulting_public_head.actor_visible_revision < pending.actor_visible_revision ||
      receipt.start_ms < pending.prepared_ms) fail('invalid scoped receipt');
  if((receipt.source_row_id===STRENGTH_PRACTICE_ROW||receipt.content_version===STRENGTH_PRACTICE_VERSION)&&!validStrengthPracticeReceipt(receipt))fail('invalid strength practice receipt');
  if((receipt.source_row_id===AGILITY_PRACTICE_ROW||receipt.content_version===AGILITY_PRACTICE_VERSION)&&!validAgilityPracticeReceipt(receipt))fail('invalid agility practice receipt');
  if((isHandcartRow(receipt.source_row_id)||receipt.content_version===handcartVersion||receipt.content_version===handcartRestorationVersion||receipt.content_version===handcartCreativityVersion||receipt.own_effects.some(e=>e.kind==='handcart_incident'))&&!validHandcartReceipt(receipt,pending.epoch_id))fail('invalid handcart receipt');
  if((receipt.source_row_id===RESIGN_JOB_ROW||receipt.content_version===EMPLOYMENT_EXIT_VERSION||receipt.own_effects.some(e=>e.kind==='job_resigned'))&&!validEmploymentExitReceipt(receipt))fail('invalid employment exit receipt');
  if((receipt.source_row_id===clinicTreatmentRow||receipt.content_version===clinicTreatmentVersion||receipt.own_effects.some(e=>e.kind==='clinic_treatment'))&&!validClinicTreatmentReceipt(receipt))fail('invalid clinic treatment receipt');
  if((isCraftRow(receipt.source_row_id)||isCraftVersion(receipt.content_version)||receipt.own_effects.some(e=>['craft','craft_discovery','craft_gather','craft_analysis','craft_search','craft_survey','craft_basic_known'].includes(e.kind)))&&!validCraftReceipt(receipt,pending.epoch_id))fail('invalid craft receipt');
  const tactical=isTacticalRow(receipt.source_row_id)||(receipt.content_version===tacticalVersion||receipt.content_version===durabilityTacticalVersion)||receipt.own_effects.some(e=>e.kind==='m3_tactical');
  if(tactical&&!validTacticalReceipt(receipt,pending.epoch_id))fail('invalid tactical scoped receipt');
  if(!tactical&&(isEncounterRow(receipt.source_row_id)||receipt.content_version===encounterVersion||receipt.own_effects.some(e=>e.kind==='m3_encounter'))){
    if(!isEncounterRow(receipt.source_row_id)||receipt.content_version!==encounterVersion||receipt.outcome!=='completed'||receipt.end_ms-receipt.start_ms!==5000||receipt.own_effects.length!==1||receipt.own_effects[0].kind!=='m3_encounter'||receipt.own_effects[0].action!==receipt.source_row_id||receipt.activity_view!==null||receipt.visible_counterparty_response!==null||receipt.observed_facts.length!==0)fail('invalid encounter scoped receipt');
  }
  if(isDrillRow(receipt.source_row_id)||receipt.content_version===drillVersion||receipt.content_version===techniqueVersion||receipt.content_version===drillBlockVersion||receipt.own_effects.some(e=>e.kind==='contact_drill')){
    if(!isDrillRow(receipt.source_row_id)||receipt.content_version!==clockContentVersion(receipt.source_row_id)||([drillRow,drillBlockRow].includes(receipt.source_row_id)?Object.hasOwn(receipt.own_effects[0]??{},'technique_id'):receipt.own_effects[0]?.technique_id!==drillTechniques[receipt.source_row_id])||receipt.own_effects[0]?.qualifying_ms!==(receipt.source_row_id===drillBlockRow?150000:30000)||receipt.outcome!=='completed'||receipt.end_ms-receipt.start_ms!==m2Duration(receipt.source_row_id)||receipt.own_effects.length!==1||receipt.own_effects[0].kind!=='contact_drill'||receipt.activity_view!==null||receipt.visible_counterparty_response!==null||receipt.observed_facts.length!==0)fail('invalid contact drill scoped receipt');
  }
  const m2=m2Rows.includes(receipt.source_row_id),m2Effects=receipt.own_effects.filter(e=>['inspected','claim','awakened'].includes(e.kind));
  if(m2||receipt.content_version===m2Version||m2Effects.length){
    const kinds={M2_INSPECT:'inspected',M2_CLAIM:'claim',M2_ACTIVATE:'awakened'};
    if(!m2||receipt.content_version!==m2Version||receipt.outcome!=='completed'||receipt.end_ms-receipt.start_ms!==5000||receipt.own_effects.length!==1||receipt.own_effects[0].kind!==kinds[receipt.source_row_id]||receipt.activity_view!==null||receipt.visible_counterparty_response!==null||receipt.observed_facts.length!==(receipt.source_row_id==='M2_INSPECT'?1:0))fail('invalid awakening scoped receipt');
  }
  if((receipt.source_row_id===empathyResponseRow||receipt.content_version===empathyResponseVersion)&&!validEmpathyResponseReceipt(receipt,pending.epoch_id))fail('invalid empathy response receipt');
  if(receipt.content_version===empathyObservationVersion&&!validEmpathyObservationReceipt(receipt,pending.epoch_id))fail('invalid empathy observation receipt');
  if(receipt.content_version===charismaRoleVersion){if(!validCharismaRoleReceipt(receipt,pending.epoch_id))fail('invalid charisma role receipt');}
   else if(receipt.source_row_id===workRoleRow||receipt.content_version===workRoleVersion){
    const reply=receipt.visible_counterparty_response;
    if(receipt.source_row_id!==workRoleRow||receipt.content_version!==workRoleVersion||receipt.end_ms-receipt.start_ms<5000||receipt.end_ms-receipt.start_ms>9999||receipt.own_effects.length||receipt.observed_facts.length||receipt.activity_view!==null||!(receipt.outcome==='completed'&&reply?.source_id==='LOBBY-PERSON'&&reply.text==='I do maintenance work in this building.'||receipt.outcome==='refused'&&reply?.source_id==='LOBBY-PERSON'&&reply.text==='I would rather not discuss my work right now.'||receipt.outcome==='failed_actual'&&reply===null))fail('invalid work role scoped receipt');
  }
  // The B2 fixture has one receipt per actor revision and positive, contiguous
  // fictional time. Enforce the same binding on live acknowledgement and replay.
  if (clockReceipt(receipt) &&
      (receipt.source_choice_id !== pending.row_id + '-' + pending.actor_visible_revision ||
       receipt.resulting_public_head.actor_visible_revision !== pending.actor_visible_revision + 1 ||
       receipt.start_ms !== pending.prepared_ms || receipt.end_ms <= receipt.start_ms))
    fail('invalid scoped receipt binding');
  return copy(receipt);
}

// Shared schema and semantic validation for saved actor receipts at the gateway
// and presentation boundary. This proves shape, not historical world causality.
export function validateM1aScopedReceipt(receipt, binding) {
  const checked = checkReceipt(snapshotData(receipt, 'invalid scoped receipt'), snapshotData(binding, 'invalid scoped receipt binding'));
  renderReceipt(checked);
  return checked;
}

// A complete frame is optional for legacy gateways. The M1-A gateway supplies
// one atomic view and its full committed actor receipt chain (paging remains future work).
function recoverHistory(receipts, view) {
  if (!Array.isArray(receipts) ||
      receipts.length !== view.actor_visible_revision) fail('invalid history length');
  const history = new Map(), commandIds = new Set();
  let end = null;
  for (const [i, raw] of receipts.entries()) {
    if (!raw || !id(raw.source_row_id) || !id(raw.command_id) ||
        !clockReceipt(raw) ||
        raw.source_choice_id !== raw.source_row_id + '-' + i ||
        raw.resulting_public_head?.actor_visible_revision !== i + 1 ||
        (end !== null && raw.start_ms !== end) ||
        !ms(raw.start_ms) || !ms(raw.end_ms) || raw.end_ms <= raw.start_ms ||
        raw.end_ms > view.now_ms || commandIds.has(raw.command_id))
      fail('invalid committed history chain');
    const receipt = validateM1aScopedReceipt(raw, {command_id: raw.command_id,
      choice_id: raw.source_choice_id, row_id: raw.source_row_id, world_id: view.world_id,
      epoch_id: view.epoch_id, actor_id: view.actor_id, actor_visible_revision: i,
      prepared_ms: end ?? raw.start_ms});
    const key = JSON.stringify([receipt.world_id, receipt.epoch_id, receipt.actor_id, receipt.receipt_id]);
    if (history.has(key)) fail('duplicate history receipt');
    commandIds.add(receipt.command_id);
    history.set(key, {key, receipt_bytes: JSON.stringify(receipt), text: renderReceipt(receipt),
      evidence_ids: [...receipt.visible_event_ids], content_version: receipt.content_version});
    end = receipt.end_ms;
  }
  if (end !== null && end !== view.now_ms) fail('history head time mismatch');
  return history;
}

export function createNarrativePlayerFlow({gateway, newCommandId, saved = null}) {
  if (!gateway || typeof gateway.readView !== 'function' || typeof gateway.submit !== 'function' ||
      typeof gateway.reconcile !== 'function' || typeof newCommandId !== 'function') fail('invalid gateway');
  let view = null, restoredView = null, selected = null, pending = null;
  // Keep the original authorized choice projection until acknowledgement resolves.
  let pendingView = null;
  // Preserve scope even when a commit invalidates the old view until refresh.
  let lastScope = null;
  const segments = new Map();
  let refreshGeneration = 0;
  const samePending = binding => pending !== null && binding !== null &&
    ['command_id','choice_id','row_id','world_id','epoch_id','actor_id','actor_visible_revision','prepared_ms']
      .every(field => pending[field] === binding[field]);
  if (saved !== null) {
    saved = snapshotData(saved, 'invalid saved presentation state');
    if (!keys(saved, ['view','selected','pending'])) fail('invalid saved presentation state');
    restoredView = saved.view === null ? null : checkView(saved.view);
    lastScope = restoredView && {world_id: restoredView.world_id, epoch_id: restoredView.epoch_id,
      actor_id: restoredView.actor_id};
    selected = saved.selected ?? null;
    pending = saved.pending ?? null;
    const validBinding = (value, isPending) => value === null ||
      (record(value, ['choice_id','row_id','prepared_ms','world_id','epoch_id','actor_id',
        'actor_visible_revision', ...(isPending ? ['command_id'] : [])],
        ['choice_id','row_id','prepared_ms','world_id','epoch_id','actor_id',
          'actor_visible_revision', ...(isPending ? ['command_id'] : [])]) &&
        id(value.choice_id) && id(value.row_id) && ms(value.prepared_ms) &&
        id(value.world_id) && id(value.epoch_id) && id(value.actor_id) &&
        ms(value.actor_visible_revision) && (!isPending || id(value.command_id)));
    if (!validBinding(selected, false) || !validBinding(pending, true) ||
        (pending && !selected) ||
        (pending && selected && !['choice_id','row_id','world_id','epoch_id','actor_id',
          'actor_visible_revision','prepared_ms'].every(key => pending[key] === selected[key])))
      fail('invalid saved selection');
    if ((selected || pending) && (!restoredView ||
        [selected, pending].some(item => item && (item.world_id !== restoredView.world_id ||
          item.epoch_id !== restoredView.epoch_id || item.actor_id !== restoredView.actor_id ||
          item.actor_visible_revision !== restoredView.actor_visible_revision ||
          !restoredView.choices.some(choice => choice.choice_id === item.choice_id &&
            choice.row_id === item.row_id && choice.prepared_ms === item.prepared_ms)))))
      fail('invalid saved selection scope');
    if (pending) pendingView = restoredView;
  }
  const state = () => copy({view, selected, pending, segments: [...segments.values()]});
  const snapshot = () => copy({view: pending ? pendingView : (view ?? restoredView), selected, pending}); // Presentation cache is not authoritative history.
  async function refresh() {
    const request = ++refreshGeneration;
    const framed = typeof gateway.readFrame === 'function';
    const raw = await (framed ? gateway.readFrame() : gateway.readView());
    // A delayed read cannot restore a choice set invalidated by a newer read or commit.
    if (request !== refreshGeneration) return state();
    const response = snapshotData(raw, framed ? 'invalid history frame' : 'invalid actor view');
    if (framed && !keys(response, ['view','receipts'])) fail('invalid history frame');
    const next = checkView(framed ? response.view : response);
    const recovered = framed ? recoverHistory(response.receipts, next) : null;
    const prior = view ?? restoredView ?? lastScope;
    const changedScope = prior && (next.world_id !== prior.world_id || next.epoch_id !== prior.epoch_id || next.actor_id !== prior.actor_id);
    if (recovered && !changedScope) {
      if (prior && ms(prior.actor_visible_revision) && next.actor_visible_revision < prior.actor_visible_revision)
        fail('history head regressed');
      for (const [key, old] of segments) {
        if (recovered.get(key)?.receipt_bytes !== old.receipt_bytes) fail('committed history regressed or diverged');
      }
    }
    // A complete authoritative frame can resolve an uncertain acknowledgement.
    // Validate the full original binding before publishing any new view/history.
    const committed = pending && recovered && !changedScope ?
      response.receipts.find(r => r.command_id === pending.command_id) : null;
    if (committed) {
      validateM1aScopedReceipt(committed, pending);
      if (committed.resulting_public_head.actor_visible_revision !== pending.actor_visible_revision + 1 ||
          committed.start_ms !== pending.prepared_ms) fail('invalid scoped receipt binding');
    }
    if (changedScope || committed) {
      selected = null; pending = null; pendingView = null;
      if (changedScope) segments.clear();
    }
    if (recovered) { segments.clear(); for (const [key, segment] of recovered) segments.set(key, segment); }
    view = next; restoredView = null;
    lastScope = {world_id: next.world_id, epoch_id: next.epoch_id, actor_id: next.actor_id};
    if (selected && !pending && !view.choices.some(c => c.choice_id === selected.choice_id &&
        c.actor_visible_revision === selected.actor_visible_revision &&
        c.row_id === selected.row_id && c.prepared_ms === selected.prepared_ms)) selected = null;
    return state();
  }
  function select(choiceId) {
    if (!view) fail('view not loaded');
    if (pending) fail('command pending');
    const choice = view.choices.find(c => c.choice_id === choiceId);
    if (!choice || choice.expires_ms < view.now_ms) fail('choice unavailable');
    selected = {choice_id: choice.choice_id, row_id: choice.row_id, prepared_ms: choice.prepared_ms,
      world_id: view.world_id, epoch_id: view.epoch_id, actor_id: view.actor_id,
      actor_visible_revision: view.actor_visible_revision};
    return state();
  }
  function clearSelection() { if (pending) fail('command pending'); selected = null; return state(); }
  function apply(result, binding) {
    // An old result must never be interpreted as an acknowledgement of a newer command.
    if (!samePending(binding)) return {status: 'stale', ...state()};
    // Reject nested serialization hooks as well as malformed outer envelopes.
    // Only detached own-data values reach the receipt/view validators.
    if (!pending) fail('invalid gateway result');
    result = snapshotData(result, 'invalid gateway result envelope');
    if (!result || typeof result !== 'object' || Array.isArray(result)) fail('invalid gateway result');
    if (!['committed', 'rejected', 'pending'].includes(result.status)) fail('invalid gateway result');
    if (result.status !== 'committed' && result.receipt !== undefined) fail('receipt without commit');
    if (!(result.status === 'committed' ? keys(result, ['status', 'receipt'], ['view']) :
        keys(result, ['status']))) fail('invalid gateway result envelope');
    if (result.status === 'pending') return {status: 'pending', ...state()};
    if (result.status === 'rejected') {
      ++refreshGeneration;
      view = null; pending = null; pendingView = null; selected = null;
      return {status: 'rejected', ...state()};
    }
    const receipt = checkReceipt(result.receipt, pending);
    if (typeof gateway.readFrame === 'function' && !clockReceipt(receipt))
      fail('invalid framed receipt version');
    const key = JSON.stringify([receipt.world_id, receipt.epoch_id, receipt.actor_id, receipt.receipt_id]);
    const bytes = JSON.stringify(receipt);
    const previous = segments.get(key);
    if (previous && previous.receipt_bytes !== bytes) fail('conflicting receipt replay');
    const segment = previous ?? {key, receipt_bytes: bytes, text: renderReceipt(receipt),
      evidence_ids: [...receipt.visible_event_ids], content_version: receipt.content_version};
    let nextView = view;
    if (result.view !== undefined) {
      nextView = checkView(result.view);
      if (nextView.world_id !== receipt.world_id || nextView.epoch_id !== receipt.epoch_id || nextView.actor_id !== receipt.actor_id) fail('foreign result view');
      if (nextView.actor_visible_revision !== receipt.resulting_public_head.actor_visible_revision ||
          (clockReceipt(receipt) ? nextView.now_ms !== receipt.end_ms :
            nextView.now_ms < receipt.end_ms)) fail('invalid result public head');
    }
    // Publish presentation changes only after the whole acknowledgement validates.
    // Invalid acknowledgements retain the command for exact reconciliation.
    ++refreshGeneration;
    if (!previous) segments.set(key, segment);
    // Without a new gateway-issued view, no old prepared choice remains selectable.
    view = result.view === undefined ? null : nextView;
    lastScope = {world_id: receipt.world_id, epoch_id: receipt.epoch_id, actor_id: receipt.actor_id};
    pending = null; pendingView = null; selected = null;
    return {status: 'committed', segment: copy(segments.get(key)), ...state()};
  }
  async function continueSelection() {
    if (!view || !selected || pending) fail('no selectable choice');
    const command_id = newCommandId();
    if (!id(command_id)) fail('invalid command identity');
    pending = {...selected, command_id};
    pendingView = view;
    const binding = {...pending};
    let result;
    try { result = await gateway.submit({choice_id: pending.choice_id, command_id}); }
    catch { return {status: samePending(binding) ? 'uncertain' : 'stale', ...state()}; }
    return apply(result, binding);
  }
  async function reconcile() {
    if (!view || !pending) fail('no pending command');
    const binding = {...pending};
    let result;
    try { result = await gateway.reconcile({command_id: binding.command_id}); }
    catch { return {status: samePending(binding) ? 'uncertain' : 'stale', ...state()}; }
    return apply(result, binding);
  }
  // Explicit host recovery only. A missing acknowledgement is not a rejection.
  // Require the same complete, current actor frame and exact original binding.
  async function retryPending() {
    if (!pending) fail('no pending command');
    const binding = {...pending};
    if (typeof gateway.readFrame !== 'function') return {status:'pending', ...state()};
    await refresh();
    if (!samePending(binding)) return {status:'resolved', ...state()};
    if (view && view.world_id === binding.world_id && view.epoch_id === binding.epoch_id &&
        view.actor_id === binding.actor_id && view.actor_visible_revision > binding.actor_visible_revision &&
        typeof gateway.reconcilePrepared === 'function') {
      let terminal;
      try { terminal=await gateway.reconcilePrepared(binding); }
      catch { return {status:samePending(binding)?'uncertain':'stale', ...state()}; }
      return apply(terminal,binding);
    }
    if (!view || view.world_id !== binding.world_id || view.epoch_id !== binding.epoch_id ||
        view.actor_id !== binding.actor_id || view.actor_visible_revision !== binding.actor_visible_revision ||
        !view.choices.some(c => c.choice_id === binding.choice_id && c.row_id === binding.row_id &&
          c.prepared_ms === binding.prepared_ms && c.expires_ms >= view.now_ms))
      return {status:'pending', ...state()};
    let result;
    try { result = await gateway.submit({choice_id:binding.choice_id,command_id:binding.command_id}); }
    catch { return {status:samePending(binding)?'uncertain':'stale', ...state()}; }
    return apply(result,binding);
  }
  return Object.freeze({refresh, select, clearSelection, continueSelection, reconcile, retryPending, state, snapshot});
}
