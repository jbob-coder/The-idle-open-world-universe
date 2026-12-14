export function backgroundReviewFixture(){
 const ids=["strength","agility","endurance","movement_speed","durability","dexterity","flexibility","coordination","balance","recovery","intelligence","perception","willpower","awareness","composure","memory","concentration","reasoning","creativity","adaptability","charisma","persuasion","empathy","leadership","deception","intimidation","negotiation","social_awareness"];
 return {version:1,policy_id:'A02-BACKGROUND-NATURAL-REVIEW',base_policy:{version:8,policy_id:'NATURAL-STRENGTH-PRACTICE-REVIEW',initial_value:8,sessions_per_point:2,initial_values:Object.fromEntries(ids.map(id=>[id,8])),walking_rates_mm_per_s:Array.from({length:21},(_,i)=>i===0?0:600+i*50),controlled_strike_min:{quick_agility:8,heavy_balance:8},hp_recovery_periods_ms:Array.from({length:21},(_,i)=>i===0?0:Math.max(15000,120000-i*7500)),endurance_conditioning_ms_per_point:120000,strength_sessions_per_point:2},adjustments:{machinery:{strength:1,agility:-1},hardship:{endurance:1,composure:-1},family:{empathy:1,perception:-1},healthcare:{perception:1,strength:-1},moving:{agility:1,strength:-1},custom:{}}};
}

// Current fresh-creation review. The V1 fixture above is historical evidence.
export function startingAttributeReviewFixture(){
 const {base_policy}=backgroundReviewFixture();
 return {version:2,policy_id:'A02-ALL-ATTRIBUTES-ONE',base_policy};
}
