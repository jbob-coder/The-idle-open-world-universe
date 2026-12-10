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
test('single original menu image and native hit targets',()=>{const f=s.slice(s.indexOf('const OWNER_MENU_ART='),s.indexOf('function Brand'));assert.ok(f.includes("require('./assets/ui/menu-owner-10.png')"));assert.doesNotMatch(f,/menu-(header|body)-approved/);assert.ok(f.includes('React.cloneElement(action'));assert.ok(f.includes('artRect:art.rows[i]'));assert.ok(f.includes('accessibilityState={{disabled}}'));assert.ok(f.includes('disabled={disabled} onPress={onPress}'));assert.ok(f.includes('pressed&&!disabled'));assert.ok(f.includes('overflow:\'hidden\''));});
test('all menu routes retain V4 admission guards',()=>{
 for(const a of ["disabled={!canStart} onPress={startCreation}","disabled={!canResume} onPress={()=>openReview('open')}","label=\"SETTINGS\" disabled={busy} onPress={()=>setScreen('settings')}","label=\"EXIT\" kind=\"return\" disabled={!!locked||reviewState==='active'} onPress={exitMenu}","label=\"SAVED CHARACTERS\"","label=\"TEST WORLDS\"","if(lock.current||reviewRef.current.availability()!=='missing')return;","if(reviewRef.current.availability()!==required)throw Error('review admission changed')"])assert.ok(s.includes(a),a);
 const predicates=s.match(/const canStart=(.*?),canResume=(.*?);/);assert.ok(predicates);
 const evalState=new Function('busy','reviewState','return ['+predicates[1]+','+predicates[2]+']');
 for(const busy of [false,true])for(const state of ['checking','missing','present','active','blocked','unavailable',null]){
  assert.deepEqual(evalState(busy,state),[!busy&&state==='missing',!busy&&state==='present']);
 }
});
test('original owner PNG byte identity',()=>{const b=readFileSync(new URL('./assets/ui/menu-owner-10.png',import.meta.url));assert.equal(b.length,2794475);assert.equal(createHash('sha256').update(b).digest('hex'),'19a95500b04039f18c0e89df66dfa1ec16c5dbde0b20099a323fa4a863cef068');assert.equal(b.readUInt32BE(16),1024);assert.equal(b.readUInt32BE(20),1536);});

test('launch presents the full four-button artwork, not a cropped title',()=>{const f=s.slice(s.indexOf('function FrontScreen('),s.indexOf('function MenuOption('));assert.ok(s.includes("[screen,setScreen]=useState('menu')"));assert.doesNotMatch(s,/screen==='title'|setScreen\('title'\)|label="ENTER"/);assert.doesNotMatch(f,/headerHeight|headerWidth|overflow:'hidden'|resizeMode="cover"/);assert.ok(f.includes('width:art.artWidth,height:art.artHeight'));assert.ok(f.includes('minHeight:art.viewportHeight'));assert.ok(f.includes('compactArt:!art.exact'));assert.ok(f.includes('{!art.exact&&<View style={styles.menu}>{primaryActions}</View>}'));assert.ok(s.includes("importantForAccessibility={compactArt?'no':'yes'}"));});
test('Exit and Android Back use guarded native navigation',()=>{const body=s.match(/function exitMenu\(\)\{([^\n]+)\}/)?.[1];assert.ok(body);const invoke=new Function('lock','locked','reviewRef','BackHandler',body);for(const current of [false,true])for(const locked of [false,true])for(const state of ['idle','active','blocked']){let calls=0;assert.equal(invoke({current},locked,{current:{state:()=>state}},{exitApp(){calls++}}),true);assert.equal(calls,current||locked||state!=='idle'?0:1);}assert.ok(s.includes("if(screen!=='menu')return;const sub=BackHandler.addEventListener('hardwareBackPress',exitMenu);return ()=>sub.remove();"));});

// RN 0.81.5 Android Image prepends source.width/height before custom style.
// absoluteFillObject alone does not override those intrinsic dimensions.
test('actual menu Image overrides intrinsic asset dimensions at every viewport',()=>{
 const line=s.split('\n').find(l=>l.includes('<Image source={OWNER_MENU_ART}'));
 assert.ok(line);assert.ok(line.includes('resizeMode="contain"'));assert.doesNotMatch(line,/absoluteFill|resizeMode="cover"/);
 const expression=line.match(/style=\{(\{[^}]+\})\}/)?.[1];assert.ok(expression);
 const resolve=new Function('art','return ('+expression+');');
 for(const [w,h,f] of [[384,800,1],[393,873,1],[320,568,1],[840,384,1],[393,873,2]]){
  const art=frontLayout(w,h,f),nativeStyle={width:FRONT_ART.width,height:FRONT_ART.height,...resolve(art)};
  assert.equal(nativeStyle.width,art.artWidth);assert.equal(nativeStyle.height,art.artHeight);assert.ok(nativeStyle.width<=w);assert.ok(nativeStyle.height<=h+1e-8);assert.ok(Math.abs(nativeStyle.height/nativeStyle.width-1.5)<1e-10);assert.equal(nativeStyle.position,undefined);
 }
});


test('art button resting, pressed and disabled shadows are mutually exclusive',()=>{
 const line=s.split('\n').find(l=>l.includes('if(artRect)return <Pressable'));
 assert.ok(line);assert.doesNotMatch(line,/android_ripple/);
 const match=line.match(/backgroundColor:(disabled\?[^}]+)\}/);assert.ok(match);
 const shade=new Function('disabled','pressed','return '+match[1]);
 for(const [disabled,pressed,expected] of [[false,false,'transparent'],[false,true,'#100b1859'],[true,false,'#100b1899'],[true,true,'#100b1899'],[false,false,'transparent']])assert.equal(shade(disabled,pressed),expected);
});
