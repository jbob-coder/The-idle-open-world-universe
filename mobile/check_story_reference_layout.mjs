import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {catalogRows,shortcutRows} from './scoped_action_catalog.mjs';
const source=readFileSync(new URL('./index.js',import.meta.url),'utf8');
const story=source.slice(source.indexOf('{isGame&&<View'),source.indexOf('{panelOpen&&<Modal'));
test('latest scoped action approval supersedes historical apartment/phone reference',()=>{
 const view={location:'Apartment B2',revision:7,choices:[{id:'TRAVEL-7',label:'Walk toward landing',expected_duration_ms:3000},{id:'WAIT-7',label:'Wait here',expected_duration_ms:5000},{id:'REST_HOME-7',label:'Rest at home',expected_duration_ms:300000}]};
 const rows=catalogRows(view);assert.equal(rows.length,3);assert.deepEqual(shortcutRows(rows).map(c=>c.id),['TRAVEL-7','WAIT-7']);
 assert.ok(story.includes('shortcuts.map(c=>'));assert.ok(story.includes('label="Other actions"'));
 assert.doesNotMatch(source,/import.*story_reference_layout|storyActionRows\(/);
 assert.doesNotMatch(story,/Check your phone|Prepare for work|Practice an ability|label="Phone"|label="World"/);
});
test('one compact location/time header and shallow wrapping placeholder, no artwork geometry',()=>{
 assert.ok(story.length>0);
 assert.equal(story.split("model?.view?.location??'Location unavailable'").length,2);
 assert.equal(story.split("model?.view?.date??'Time unavailable'").length,2);
 assert.ok(story.includes('label="Location artwork — quarantined" style={{minHeight:48}}'));
 assert.doesNotMatch(source,/scenePanelHeight|sceneHeight/);
 assert.ok(source.includes("assetSlot:{width:'100%',maxWidth:540,alignSelf:'center'"));
 assert.doesNotMatch(source,/<Image|scrollTo(?:Index|End|Offset)/);
 assert.ok(story.includes('accessibilityRole="header" style={styles.storySectionTitle}>Available actions'));
 assert.doesNotMatch(story,/Input \/ Available actions/);
 assert.doesNotMatch(source,/storySectionTitle:\{[^}]*borderBottomWidth/);
});
test('current receipt and history stay separate; actual select/Continue and shared dimensions retained',()=>{
 for(const x of ["data={latest?[latest]:[]}","keyExtractor={item=>item.key}","scrollEnabled={!storyOverlay}","onPress={()=>select(c.id)}","onPress={()=>act('continue')}","actionTimeLabel(c)","actionTimeLabel(selectedAction)","label=\"Character\" story","<CombatContext view={model?.view} {...encounterFlags}/>"])assert.ok(story.includes(x),x);
 assert.ok(source.includes('data={passages}'));assert.ok(source.includes("storyControl:{")&&/storyControl:\{[^}]*minHeight:52/.test(source));assert.ok(/storyPrimary:\{[^}]*minHeight:56/.test(source));
 assert.ok(source.includes("const storyStyle={...readingStyle(prefs),...readingColors(prefs)}"));
 assert.equal((story.match(/<FlatList\b/g)||[]).length,1);
 assert.equal((story.match(/label="Character" story/g)||[]).length,1);
});
