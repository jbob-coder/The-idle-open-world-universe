import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const entry=readFileSync(new URL('./index.js',import.meta.url),'utf8');
test('the active Android story does not imperatively scroll after selection or Continue',()=>{
 assert.doesNotMatch(entry,/createReadingAnchor|pendingAnchor|scrollTo(?:Index|End|Offset)|onScrollToIndexFailed/);
});
test('the story still renders append-only history using stable passage keys',()=>{
 assert.match(entry,/<FlatList[\s\S]*data=\{model\?\.passages\?\?\[\]\}\s+keyExtractor=\{item=>item\.key\}/);
 assert.match(entry,/await sessionRef\.current\[method\]\(arg\);[^\n]*publishSessionState\(next\)/);
 assert.match(entry,/function publishSessionState\(next\)\{setModel\(next\);/);
});
