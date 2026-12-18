import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
test('every current mobile JavaScript screen has no artwork, future artwork placeholders or art-sized controls',()=>{
 const paths=readdirSync(new URL('.',import.meta.url)).filter(p=>p.endsWith('.js'));
 for(const p of paths){const source=read('./'+p);assert.doesNotMatch(source,/<(?:Image|ImageBackground)\b|\b(?:AssetSlot|MapArtworkSlot|assetSlot|sceneArt|sceneFrame|scenePanelHeight|storyWordmark|frontLayout)\b|>[^<>\n]*(?:artwork|art slot|icon slot)[^<>\n]*</i,p);}
 const app=read('./index.js'),map=read('./PhonePanel.js'),status=read('./ApprovedStatusPanel.js');
 for(const x of ['<CombatContext','shortcuts.map(c=>','actionTimeLabel(selectedAction)','label="Character" story',"onPress={()=>act('continue')}","data={passages}"])assert.ok(app.includes(x),x);
 for(const x of ['map.locations.map','map.routes.length','JOURNAL_RECORDS.map','<WhisperPanel'])assert.ok(map.includes(x),x);
 for(const x of ['<OwnedInventoryPanel','<AbilityPage','characterProgress(data)'])assert.ok(status.includes(x),x);
});
