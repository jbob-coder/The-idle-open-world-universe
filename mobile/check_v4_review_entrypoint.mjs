import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const app=readFileSync(new URL('./index.js',import.meta.url),'utf8');
test('isolated app admits only age-free V4 review creation and Continue',()=>{
 assert.doesNotMatch(app,/openNativePreview|profileFromDraft|profileForNewPreview|createM1aDemoGateway|createPendingActionJournal|Starting age|<CharacterCreation/);
 assert.match(app,/<AgeFreeCharacterCreation[^\n]*onProfile=\{chosen=>openReview\('create',chosen\)\}/);
 assert.ok(app.includes('onPress={()=>openReview(\'open\')}'));
 assert.ok(app.includes('const opened=reviewRef.current.open(mode,chosen)'));
 assert.ok(app.includes('sessionRef.current=opened.session'));
 assert.ok(app.includes("if(!first.view||first.pending||first.busy)throw Error('initial review view unavailable')"));
});
test('normal Menu closes the owned host before dropping the session; Exit requires idle',()=>{
 const body=app.slice(app.indexOf(' const showMenu=()=>'),app.indexOf(' const select=id=>'));
 assert.ok(body.indexOf('reviewRef.current.close()')>=0);
 assert.ok(body.indexOf('reviewRef.current.close()')<body.indexOf('sessionRef.current=null'));
 assert.ok(body.indexOf('sessionRef.current=null')<body.indexOf("setScreen('menu')"));
 assert.match(body,/catch\{[\s\S]*setError\([\s\S]*return;/);
 assert.ok(app.includes("reviewRef.current.state()==='idle')BackHandler.exitApp()"));
});
test('normal gameplay actions use only the admitted session and no stale blocked host',()=>{
 assert.ok(app.includes("if(lock.current||!sessionRef.current||reviewRef.current.state()!=='active')return;"));
 assert.ok(app.includes("const locked=busy||model?.busy||model?.pending||reviewState==='blocked'"));
 assert.ok(app.includes("if(!locked&&sessionRef.current)setModel(sessionRef.current.select(id))"));
 assert.ok(app.includes("screen==='game'&&phoneScreen==='story'"));
 assert.ok(app.includes("onCompleteProfile={null}"));
});
