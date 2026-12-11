import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {frontLayout,FRONT_ART,MENU_ART_ROWS} from './front_layout.mjs';
for(const [w,h,f] of [[320,568,1],[340,640,1],[350,700,1],[360,640,1],[384,853,1],[393,873,1],[412,915,1],[600,960,1],[840,384,1],[360,480,1],[1,1,1],[480,1040,1],[393,873,2]])test('reference geometry '+w+'x'+h+' text '+f,()=>{
 const g=frontLayout(w,h,f);
 assert.ok(g.artWidth<=w);assert.ok(g.artHeight<=h+1e-8);assert.ok(Math.abs(g.artHeight/g.artWidth-1.5)<1e-10);assert.equal(g.viewportHeight,h);assert.ok(g.marginX>=0&&g.marginY>=0);assert.ok(Math.abs(2*g.marginX+g.artWidth-w)<1e-8);assert.ok(Math.abs(2*g.marginY+g.artHeight-h)<1e-8);
 {assert.equal(g.rows.length,4);const k=g.artWidth/1024;for(const [i,row] of g.rows.entries()){assert.equal(row.label,MENU_ART_ROWS[i].label);if(g.exact)assert.ok(row.height>=48);assert.ok(row.left>=0&&row.left+row.width<=g.artWidth);assert.ok(row.top>=0&&row.top+row.height<=g.artHeight);if(g.exact)assert.ok(row.width>=48);assert.ok(Math.abs(row.top+row.height/2-MENU_ART_ROWS[i].cy*k)+101*k/2<=row.height/2+1e-8);if(i)assert.ok(row.top>=g.rows[i-1].top+g.rows[i-1].height-1e-8);}}
});
test('standard A54 portrait exact art; narrow and enlarged text use native controls',()=>{for(const w of [340,350,360,384,393])assert.equal(frontLayout(w,873).exact,true);assert.equal(frontLayout(320,568).exact,false);assert.equal(frontLayout(393,873,1.5).exact,false);});
test('invalid geometry rejected',()=>{for(const p of [[0,800],[360,NaN],[360,0],[360,800,0]])assert.throws(()=>frontLayout(...p));});
const s=readFileSync(new URL('./index.js',import.meta.url),'utf8');
test('text-only menu and native hit targets',()=>{const f=s.slice(s.indexOf('function FrontScreen('),s.indexOf('function Brand'));assert.ok(f.includes('<AssetSlot'));assert.ok(f.includes('{primaryActions}'));assert.doesNotMatch(f,/<Image|require\(/);assert.ok(s.includes('accessibilityState={{disabled,selected}}'));assert.ok(s.includes('disabled={disabled} onPress={onPress}'));assert.ok(s.includes('pressed&&!disabled'));});

test('all menu routes retain V4 admission guards',()=>{
 for(const a of ["disabled={!canStart} onPress={startCreation}","disabled={!canResume} onPress={()=>openReview('open')}","label=\"SETTINGS\" disabled={busy} onPress={()=>setScreen('settings')}","label=\"EXIT\" kind=\"return\" disabled={!!locked||reviewState==='active'} onPress={exitMenu}","label=\"Saved characters\"","label=\"Test worlds (development)\"","if(lock.current||reviewRef.current.availability()!=='missing')return;","if(reviewRef.current.availability()!==required)throw Error('review admission changed')"])assert.ok(s.includes(a),a);
 const predicates=s.match(/const canStart=(.*?),canResume=(.*?);/);assert.ok(predicates);
 const evalState=new Function('busy','reviewState','return ['+predicates[1]+','+predicates[2]+']');
 for(const busy of [false,true])for(const state of ['checking','missing','present','active','blocked','unavailable',null]){
  assert.deepEqual(evalState(busy,state),[!busy&&state==='missing',!busy&&state==='present']);
 }
});
test('original owner PNG byte identity',()=>{const b=readFileSync(new URL('../quarantine/godseed-artwork/2026-12-10/mobile/assets/ui/menu-owner-10.png',import.meta.url));assert.equal(b.length,2794475);assert.equal(createHash('sha256').update(b).digest('hex'),'19a95500b04039f18c0e89df66dfa1ec16c5dbde0b20099a323fa4a863cef068');assert.equal(b.readUInt32BE(16),1024);assert.equal(b.readUInt32BE(20),1536);});

test('launch presents four text menu buttons once',()=>{const f=s.slice(s.indexOf("if(screen==='menu')return <FrontScreen"),s.indexOf('</FrontScreen>'));for(const label of ['NEW GAME','CONTINUE','SETTINGS','EXIT'])assert.equal(f.split('label="'+label+'"').length,2);assert.ok(s.includes("[screen,setScreen]=useState('menu')"));assert.doesNotMatch(s,/<Image|screen==='title'|setScreen\('title'\)/);});

test('Exit and Android Back use guarded native navigation',()=>{const body=s.match(/function exitMenu\(\)\{([^\n]+)\}/)?.[1];assert.ok(body);const invoke=new Function('lock','locked','reviewRef','BackHandler',body);for(const current of [false,true])for(const locked of [false,true])for(const state of ['idle','active','blocked']){let calls=0;assert.equal(invoke({current},locked,{current:{state:()=>state}},{exitApp(){calls++}}),true);assert.equal(calls,current||locked||state!=='idle'?0:1);}assert.ok(s.includes("if(screen!=='menu')return;const sub=BackHandler.addEventListener('hardwareBackPress',exitMenu);return ()=>sub.remove();"));});

// RN 0.81.5 Android Image prepends source.width/height before custom style.
// absoluteFillObject alone does not override those intrinsic dimensions.
test('menu placeholder uses bounded width and flexible minimum height',()=>{assert.ok(s.includes("assetSlot:{width:'100%',maxWidth:540,alignSelf:'center'"));assert.ok(s.includes('style={{minHeight:48}}'));assert.ok(s.includes('contentContainerStyle={styles.skeletonFront}'));assert.doesNotMatch(s,/<Image|OWNER_MENU_ART/);});

test('text buttons preserve disabled and pressed state',()=>{assert.ok(s.includes('disabled={disabled} onPress={onPress}'));assert.ok(s.includes('pressed&&!disabled&&styles.pressed'));assert.ok(s.includes('disabled&&styles.disabled'));});
