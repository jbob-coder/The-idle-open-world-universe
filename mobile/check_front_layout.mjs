import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {frontLayout,FRONT_ART,MENU_ART_ROWS} from './front_layout.mjs';
for(const [w,h,f] of [[320,568,1],[340,640,1],[350,700,1],[360,640,1],[384,853,1],[393,873,1],[412,915,1],[600,960,1],[840,384,1],[360,480,1],[1,1,1],[480,1040,1],[393,873,2]])test('reference geometry '+w+'x'+h+' text '+f,()=>{
 const g=frontLayout(w,h,f);
 assert.ok(g.artWidth<=w);assert.equal(g.artHeight/g.artWidth,1.5);assert.equal(g.headerHeight/g.headerWidth,FRONT_ART.headerHeight/FRONT_ART.width);
 if(g.exact){assert.equal(g.rows.length,4);const k=g.artWidth/1024;for(const [i,row] of g.rows.entries()){assert.equal(row.label,MENU_ART_ROWS[i].label);assert.ok(row.height>=48);assert.ok(row.left>=0&&row.left+row.width<=g.artWidth);assert.ok(row.top>=0&&row.top+row.height<=g.artHeight);assert.ok(row.width>=48);assert.ok(Math.abs(row.top+row.height/2-MENU_ART_ROWS[i].cy*k)+101*k/2<=row.height/2+1e-8);if(i)assert.ok(row.top>=g.rows[i-1].top+g.rows[i-1].height-1e-8);}}else assert.deepEqual(g.rows,[]);
});
test('standard A54 portrait exact art; narrow and enlarged text use native controls',()=>{for(const w of [340,350,360,384,393])assert.equal(frontLayout(w,873).exact,true);assert.equal(frontLayout(320,568).exact,false);assert.equal(frontLayout(393,873,1.5).exact,false);});
test('invalid geometry rejected',()=>{for(const p of [[0,800],[360,NaN],[360,0],[360,800,0]])assert.throws(()=>frontLayout(...p));});
const s=readFileSync(new URL('./index.js',import.meta.url),'utf8');
test('single original menu image and native hit targets',()=>{const f=s.slice(s.indexOf('const OWNER_MENU_ART='),s.indexOf('function Brand'));assert.ok(f.includes("require('./assets/ui/menu-owner-10.png')"));assert.doesNotMatch(f,/menu-(header|body)-approved/);assert.ok(f.includes('React.cloneElement(action'));assert.ok(f.includes('artRect:art.rows[i]'));assert.ok(f.includes('accessibilityState={{disabled}}'));assert.ok(f.includes('disabled={disabled} onPress={onPress}'));assert.ok(f.includes('pressed&&!disabled'));assert.ok(f.includes('overflow:\'hidden\''));});
test('all existing routes and admission guards retained',()=>{for(const a of ["disabled={!canStart('clock')}","if(!canStart('clock'))return","disabled={busy||!resumeTarget}","resumeTarget==='choose'?setScreen('saves'):openPreview('open',false,resumeTarget)","label=\"SETTINGS\" disabled={busy} onPress={()=>setScreen('settings')}","label=\"EXIT\" kind=\"return\" disabled={busy} onPress={returnFromMenu}","label=\"SAVED CHARACTERS\"","label=\"TEST WORLDS\"","label=\"ENTER\" kind=\"enter\" onPress={()=>setScreen('menu')}"])assert.ok(s.includes(a),a);});
test('original owner PNG byte identity',()=>{const b=readFileSync(new URL('./assets/ui/menu-owner-10.png',import.meta.url));assert.equal(b.length,2794475);assert.equal(createHash('sha256').update(b).digest('hex'),'19a95500b04039f18c0e89df66dfa1ec16c5dbde0b20099a323fa4a863cef068');assert.equal(b.readUInt32BE(16),1024);assert.equal(b.readUInt32BE(20),1536);});

test('menu Exit and Android Back share busy-safe title navigation',()=>{
 const source=s.match(/function returnFromMenu\(\)\{([^\n]+)\}/)?.[1];assert.ok(source);
 const make=new Function('lock','busy','setScreen',source);
 for(const busy of [false,true])for(const current of [false,true]){
  const transitions=[];assert.equal(make({current},busy,next=>transitions.push(next)),true);
  assert.deepEqual(transitions,busy||current?[]:['title']);
 }
 assert.ok(s.includes("if(screen!=='menu')return;const sub=BackHandler.addEventListener('hardwareBackPress',returnFromMenu);return ()=>sub.remove();"));
 assert.ok(s.includes('label="EXIT" kind="return" disabled={busy} onPress={returnFromMenu}'));
});
