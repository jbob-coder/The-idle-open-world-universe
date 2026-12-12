import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('./PhonePanel.js',import.meta.url),'utf8');
const app=readFileSync(new URL('./index.js',import.meta.url),'utf8');
test('phone-free current journal records replace historical icon launcher',()=>{
 assert.ok(src.includes('JOURNAL_RECORDS.map'));assert.ok(src.includes("dispatch('record',id)"));assert.ok(src.includes('Back to journal'));assert.ok(src.includes('map.locations.map'));assert.ok(src.includes('map.routes.length'));
 assert.doesNotMatch(src,/PHONE_APPS\.map|MapArtworkSlot|<Image|>Artwork<|symbol:\{/);assert.doesNotMatch(app,/label="Phone" story|label="World" story/);
});
