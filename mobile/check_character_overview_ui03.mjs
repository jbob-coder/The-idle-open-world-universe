import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {projectApprovedStatus,characterProgress,boundedProgress,coreStatTiles,coreStatTarget,ATTRIBUTE_CATALOG} from './approved_status_model.mjs';
import {STATUS_PAGES,statusRouteParts} from './approved_status_routes.mjs';
import {transitionGamePanel as route} from './game_panel_navigation.mjs';
import {createStatusUiMemory,statusScrollKey,rememberStatusOffset,readStatusOffset} from './status_ui_memory.mjs';
import {projectOwnedInventory} from './owned_inventory_model.mjs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
test('approved order, actual data and explicit unknowns',()=>{
 const v={ownStatus:{health:{current:8,max:10},inventory:[{item_id:'ECO-SUPPLY',quantity:1}]},injuryStatus:[{injury_id:'H1-2-0',site:'left-leg',severity:'minor',limits:['sprint']}],actor:'FIX-P',revision:2};
 const before=JSON.stringify(v),d=projectApprovedStatus(v,null),bars=characterProgress(d);
 assert.deepEqual(bars.map(x=>x.label),['Health','General XP','Ability XP','Ability-use points']);assert.deepEqual(bars[0].progress,{current:8,max:10,ratio:.8,percent:80});assert.ok(bars.slice(1).every(x=>x.progress===null));assert.equal(d.level,null);assert.deepEqual(d.injuries,v.injuryStatus);assert.equal(projectApprovedStatus(v,null,{pending:true}).injuries,null);assert.deepEqual(projectOwnedInventory(v),[{item_id:'ECO-SUPPLY',label:'Supply item',quantity:1}]);assert.equal(projectOwnedInventory(v,{busy:true}),null);
 assert.deepEqual(coreStatTiles(d).map(x=>x.id),['strength','agility','endurance','intelligence','perception','charisma']);assert.ok(coreStatTiles(d).every(x=>x.progress===null));
 assert.equal(JSON.stringify(v),before);assert.equal(characterProgress(projectApprovedStatus(null,null))[0].progress,null);
 assert.deepEqual(STATUS_PAGES.map(x=>x.id),['attributes','abilities','inventory','development','field-mastery','public-standing','finances','character']);
 assert.deepEqual(['Physical','Mental','Social'].map(g=>ATTRIBUTE_CATALOG.filter(a=>a.group===g).length),[10,10,8]);
});
test('safe ratios and percentages; unavailable never becomes zero',()=>{
 for(const [n,p] of [[0,0],[4,20],[6,30],[20,100]])assert.deepEqual(boundedProgress(n,20),{current:n,max:20,ratio:n/20,percent:p});
 for(const [n,m] of [[null,20],[undefined,20],[NaN,20],[1,0],[21,20],[-1,20],[1.5,20],[Infinity,20]])assert.equal(boundedProgress(n,m),null);
});
test('six core targets and eight actual routes return without mutation',()=>{
 const world=Object.freeze({selected:'WAIT-2',revision:2,now:1000}),before=JSON.stringify(world),home=route('story','direct-status'),memory=createStatusUiMemory();
 for(const [id,group] of [['strength','Physical'],['agility','Physical'],['endurance','Physical'],['intelligence','Mental'],['perception','Mental'],['charisma','Social']]){assert.deepEqual(coreStatTarget(id),{page:'attributes',group,expanded:id});assert.equal(route(home,'status-detail',coreStatTarget(id).page),'direct-status/attributes');}
 assert.equal(coreStatTarget('unknown'),null);
 for(const p of STATUS_PAGES){const detail=route(home,'status-detail',p.id);assert.deepEqual(statusRouteParts(detail),{base:'direct-status',page:p.id});assert.equal(route(detail,'back'),home);assert.equal(route(detail,'close'),'story');}
 assert.equal(route(home,'back'),'story');assert.equal(route(home,'status-detail','secret'),home);assert.equal(statusScrollKey('inventory','Physical'),'inventory');assert.equal(rememberStatusOffset(memory,'inventory',55),true);assert.equal(readStatusOffset(memory,'inventory'),55);assert.equal(JSON.stringify(world),before);
});
test('real UI wiring uses one scroll owner, common identity, real routes and no art',()=>{
 const s=read('./ApprovedStatusPanel.js'),i=read('./index.js');
 for(const x of ['<Identity data={data}/>','characterProgress(data).map','coreStatTiles(data).map','STATUS_PAGES.map','coreStatTarget(id)','setExpanded(target.expanded)','dispatch(\'status-detail\',target.page)','dispatch(\'back\')','dispatch(\'close\')','<OwnedInventoryPanel','<FinanceHistory','<AbilityPage','No active recorded injuries.','Injury information unavailable.','minHeight:52','fontScale>1.45','useState(()=>readStatusGroup(memory))'])assert.ok(s.includes(x),x);
 assert.equal((s.match(/<ScrollView\b/g)||[]).length,1);assert.doesNotMatch(s,/<Image|function Icon\(|allowFontScaling=\{false\}|numberOfLines=/);
 assert.ok(i.includes('label="Character" story'));assert.ok(i.includes("onRequestClose={()=>dispatchPhone('back')}"));assert.ok(!i.includes('label="Phone" story'));
});
