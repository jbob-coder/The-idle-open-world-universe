import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const entry=readFileSync(new URL('./index.js',import.meta.url),'utf8');
test('the active Android story does not imperatively scroll after selection or Continue',()=>{
 assert.doesNotMatch(entry,/createReadingAnchor|pendingAnchor|scrollTo(?:Index|End|Offset)|onScrollToIndexFailed/);
});
test('approved current outcome and separate append-only history use stable keys',()=>{
 assert.match(entry,/key=\{'current:'\+String\(latest\?\.key\?\?'opening'\)\}/);
 assert.match(entry,/data=\{latest\?\[latest\]:\[\]\}\s+keyExtractor=\{item=>item\.key\}/);
 assert.match(entry,/data=\{passages\}\s+keyExtractor=\{item=>item\.key\}/);
 assert.match(entry,/await sessionRef\.current\[method\]\(arg\);setModel\(next\)/);
 assert.match(entry,/scrollEnabled=\{!storyOverlay\}/);
});
