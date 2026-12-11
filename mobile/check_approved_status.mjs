import test from 'node:test';
import assert from 'node:assert/strict';
import {STATUS_PAGES,statusRouteParts,statusTransition} from './approved_status_routes.mjs';
import {ATTRIBUTE_CATALOG,projectApprovedStatus} from './approved_status_model.mjs';
import {transitionPhone} from './phone_navigation.mjs';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const profile={version:1,name:'Review Character',age:18,alias:null,background:'family',custom:null,allocation:{'0:0':6},alignment:'Hero'};
test('all seven approved home entries and both caller paths',()=>{assert.equal(STATUS_PAGES.length,7);for(const base of ['status','direct-status'])for(const p of STATUS_PAGES){const route=transitionPhone(base,'status-detail',p.id);assert.deepEqual(statusRouteParts(route),{base,page:p.id});assert.equal(transitionPhone(route,'back'),base);assert.equal(transitionPhone(route,'status-home'),base);assert.equal(transitionPhone(route,'status-phone'),'home');assert.equal(transitionPhone(route,'close'),'story');}assert.equal(transitionPhone('status','back'),'home');assert.equal(transitionPhone('direct-status','back'),'story');});
test('unknown and out-of-context detail navigation fail closed',()=>{assert.equal(statusRouteParts('status/secret'),null);assert.equal(statusRouteParts('status/character/extra'),null);assert.equal(transitionPhone('story','status-detail','character'),'story');assert.equal(transitionPhone('status','status-detail','secret'),'status');assert.throws(()=>transitionPhone('status/secret','back'));});
test('all 28 canonical attributes, no combat or superhuman duplicate',()=>{assert.equal(ATTRIBUTE_CATALOG.length,28);assert.equal(new Set(ATTRIBUTE_CATALOG.map(a=>a.id)).size,28);assert.deepEqual(['Physical','Mental','Social'].map(g=>ATTRIBUTE_CATALOG.filter(a=>a.group===g).length),[10,10,8]);});
test('actual empty own_status never invents HP, stats, XP, condition, injury absence or spendable points',()=>{const v={actor:'FIX-P',date:'Date',location:'Apartment B2',ownStatus:{},revision:1};const before=JSON.stringify(v);const d=projectApprovedStatus(v,profile);assert.equal(d.name,'Review Character');assert.equal(d.alias,'None');assert.equal(d.background,'A stable family life');assert.equal(d.declaredPath,'Hero');for(const key of ['health','level','condition','injuries','effects','availablePoints','species','occupation','alignment'])assert.equal(d[key],null,key);assert.ok(d.attributes.every(a=>a.value===null&&a.training===null));assert.equal(JSON.stringify(v),before);assert.equal(Object.hasOwn(d,'age'),false);});
test('no valid identity is not fabricated and legacy baseline never used',()=>{const d=projectApprovedStatus({actor:'FIX-P',ownStatus:{}},{...profile,age:999});assert.equal(d.name,null);assert.equal(d.alias,null);assert.equal(d.background,null);assert.ok(d.attributes.every(a=>a.value===null));});
test('zero HP remains zero; no death inference; malformed health unavailable',()=>{const v={ownStatus:{health:{current:0,max:100},credits:{clean_minor:0,dirty_minor:50},display_name:'Player',alignment:'Undefined'}};let d=projectApprovedStatus(v,null);assert.deepEqual(d.health,{current:0,max:100});assert.equal(d.condition,null);assert.equal(d.clean,'0');assert.equal(d.dirty,'0.50');assert.equal(d.name,'Player');for(const h of [null,{current:101,max:100},{current:1,max:0},{current:-1,max:100},{current:1,max:100,extra:true}])assert.equal(projectApprovedStatus({ownStatus:{health:h}},null).health,null);});
test('actual age-free creation identity; no age dependency or stat derivation',()=>{const {age,...rest}=profile;const p={...rest,version:2};const d=projectApprovedStatus({ownStatus:{}},p);assert.equal(d.name,'Review Character');assert.ok(d.attributes.every(a=>a.value===null));assert.equal(Object.hasOwn(d,'age'),false);});
test('approved-home icon crop asset matches local verified artifact',()=>{const b=readFileSync(new URL('../quarantine/godseed-artwork/2026-12-10/mobile/assets/ui/status-icons-review.webp',import.meta.url));assert.equal(createHash('sha256').update(b).digest('hex'),'34f4f942173ac6e88628e0f3d2f2d48d9e97ff3fb04ba57dac830d4390a54cd2');});
test('actual App route consumes new component and retains story host',()=>{const phone=readFileSync(new URL('./PhonePanel.js',import.meta.url),'utf8');const app=readFileSync(new URL('./index.js',import.meta.url),'utf8');assert.ok(phone.includes('<ApprovedStatusPanel'));assert.ok(phone.includes('statusRouteParts(route)'));assert.ok(app.includes('onMenu={!locked?showMenu:null}'));assert.ok(app.includes("pointerEvents={phoneScreen==='story'?'auto':'none'}"));assert.ok(app.includes("onRequestClose={()=>dispatchPhone('back')}"));});

test('approved detail HUD is distinct from the compact home HUD',()=>{
 const ui=readFileSync(new URL('./ApprovedStatusPanel.js',import.meta.url),'utf8');
 assert.match(ui,/detail=\{page!=='home'\}/);
 assert.match(ui,/if\(detail\)return[\s\S]*?<View style=\{s.detailFacts\}>[\s\S]*?<View style=\{s.detailHealth\}><Health data=\{data\}/);
 assert.match(ui,/<View style=\{s.detailNav\}>\{buttons\}<\/View>/);
 assert.match(ui,/compact=\{!detail\}/);
 assert.match(ui,/detailNavButton:\{flex:1,minWidth:80/);
 assert.match(ui,/compact:\{minWidth:48,minHeight:48/);
});
test('return treatment follows home or detail without changing the back action',()=>{
 const ui=readFileSync(new URL('./ApprovedStatusPanel.js',import.meta.url),'utf8');
 assert.match(ui,/label="RETURN" onPress=\{\(\)=>dispatch\('back'\)\} style=\{page==='home'\?s.homeReturn:s.detailReturn\}/);
 assert.match(ui,/homeReturn:\{alignSelf:'center',width:'50%'[\s\S]*?backgroundColor:C.panel/);
 assert.match(ui,/detailReturn:\{alignSelf:'center',width:'94%'[\s\S]*?backgroundColor:C.purple/);
});

test('native modal isolates the underlying mounted story and owns Android Back',()=>{
 const app=readFileSync(new URL('./index.js',import.meta.url),'utf8');
 assert.match(app,/<Modal visible animationType="none" transparent=\{false\}[\s\S]*?onRequestClose=\{\(\)=>dispatchPhone\('back'\)\}/);
 assert.match(app,/pointerEvents=\{phoneScreen==='story'\?'auto':'none'\}/);
 assert.match(app,/<FlatList[^>]*scrollEnabled=\{!storyOverlay\}/);
 assert.match(app,/const select=id=>\{if\(!storyOverlay&&!lock.current\)/);
 for(const label of ['Status','Phone'])assert.ok(app.includes('label="'+label+'" story compact disabled={storyOverlay}'));
 assert.ok(app.includes('label="Menu" story compact disabled={storyOverlay||busy}'));
 assert.ok(app.includes("disabled={storyOverlay||!!locked}"));
 assert.ok(app.includes('disabled={storyOverlay||!!locked||!selectedAction}'));
 assert.doesNotMatch(app,/setPhoneScreen\(old=>transitionPhone\(old,'back'\)\)/);
});

test('home summary has a separate identity heading, compact unknown values and accessible labels',()=>{
 const ui=readFileSync(new URL('./ApprovedStatusPanel.js',import.meta.url),'utf8');
 assert.match(ui,/<View style=\{s.summaryHeading\}>/);
 assert.match(ui,/accessibilityLabel=\{label\+': '\+display\(value\)\}/);
 assert.match(ui,/unavailable\?'—':String\(value\)/);
 assert.ok(ui.includes('— = Unavailable'));
 assert.match(ui,/<Health data=\{data\} light inline\/>/);
 assert.ok(ui.includes('summaryText:{fontFamily:\'serif\',fontSize:14,lineHeight:18'));
});
test('home row retains native targets, readable descriptions and font scaling',()=>{
 const ui=readFileSync(new URL('./ApprovedStatusPanel.js',import.meta.url),'utf8');
 assert.match(ui,/homeRow:\{minHeight:48,/);
 assert.match(ui,/homeSubtitle:\{fontFamily:'serif',fontSize:14,/);
 assert.doesNotMatch(ui,/allowFontScaling=\{false\}|maxFontSizeMultiplier=\{1\}|numberOfLines=/);
 assert.match(ui,/pointerEvents="none" accessible=\{false\} importantForAccessibility="no-hide-descendants" style=\{s.homeRowInset\}/);
});
test('64px atlas is preserved in quarantine and not rendered',()=>{const ui=readFileSync(new URL('./ApprovedStatusPanel.js',import.meta.url),'utf8');const b=readFileSync(new URL('../quarantine/godseed-artwork/2026-12-10/mobile/assets/ui/status-icons-64-review.webp',import.meta.url));assert.equal(createHash('sha256').update(b).digest('hex'),'8a5e72c6ee5e270c0c6e69be82627a9663395482f2abc6821a3c044a2ffe60aa');assert.doesNotMatch(ui,/<Image|require\([^)]*assets/);assert.ok(ui.includes("borderStyle:'dashed'"));assert.ok(ui.includes('<Text style={s.buttonText}>{label}</Text>'));});

test('status presentation memory survives detail remount without mixing worlds or categories',async()=>{
 const {createStatusUiMemory,statusScrollKey,rememberStatusGroup,readStatusGroup,rememberStatusOffset,readStatusOffset,restoredStatusOffset}=await import('./status_ui_memory.mjs');
 const a=createStatusUiMemory(),b=createStatusUiMemory();
 assert.equal(readStatusGroup(a),'Physical');
 assert.equal(rememberStatusGroup(a,'Mental'),true);
 assert.equal(readStatusGroup(a),'Mental');
 assert.equal(rememberStatusGroup(a,'invalid'),false);
 assert.equal(readStatusGroup(a),'Mental');
 const mental=statusScrollKey('attributes','Mental'),physical=statusScrollKey('attributes','Physical');
 assert.equal(mental,'attributes:Mental');
 assert.equal(statusScrollKey('attributes','wrong'),null);
 assert.equal(statusScrollKey('character','Mental'),'character');
 assert.equal(rememberStatusOffset(a,mental,180),true);
 assert.equal(rememberStatusOffset(a,physical,25),true);
 assert.equal(readStatusOffset(a,mental),180);
 assert.equal(readStatusOffset(a,physical),25);
 assert.equal(readStatusOffset(b,mental),0);
 assert.equal(readStatusGroup(b),'Physical');
 assert.equal(rememberStatusOffset(a,mental,NaN),false);
 assert.equal(rememberStatusOffset(a,'__proto__',90),false);
 assert.equal(readStatusOffset(a,mental),180);
 assert.equal(rememberStatusOffset(a,mental,-8),true);
 assert.equal(readStatusOffset(a,mental),0);
 assert.equal(restoredStatusOffset(400,500,200),300);
 assert.equal(restoredStatusOffset(200,100,300),0);
 assert.equal(restoredStatusOffset(50,500,200),50);
 assert.equal(restoredStatusOffset(50,500,0),null);
 assert.equal(restoredStatusOffset(50,NaN,200),null);
});
test('session memory is passed to status and resets only after successful host open',()=>{
 const app=readFileSync(new URL('./index.js',import.meta.url),'utf8');
 const phone=readFileSync(new URL('./PhonePanel.js',import.meta.url),'utf8');
 const ui=readFileSync(new URL('./ApprovedStatusPanel.js',import.meta.url),'utf8');
 assert.ok(app.includes('<PhonePanel statusMemory={statusUiMemory.current}'));
 assert.ok(phone.includes('<ApprovedStatusPanel statusMemory={statusMemory}'));
 assert.ok(app.includes("statusUiMemory.current=createStatusUiMemory();\n    setProfile(nextProfile)"));
 assert.ok(ui.includes('<StatusScroll key={positionKey} memory={memory} positionKey={positionKey}>'));
 assert.ok(ui.includes('useState(()=>readStatusGroup(memory))'));
 assert.ok(ui.includes('rememberStatusGroup(memory,g)'));
 assert.ok(ui.includes('if(l.ready||l.viewport===null||l.content===null)return'));
});
