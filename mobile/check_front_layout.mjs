import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const s=readFileSync(new URL('./index.js',import.meta.url),'utf8');
test('latest book title: four numbered actions, no artwork geometry',()=>{
 const f=s.slice(s.indexOf('function FrontScreen('),s.indexOf('function Brand'));
 assert.ok(f.includes('contentContainerStyle={styles.bookFront}'));assert.ok(f.includes('{primaryActions}'));assert.ok(f.includes('accessibilityRole="header"'));assert.ok(f.includes('accessibilityLabel={label}'));assert.ok(f.includes('disabled={disabled} onPress={onPress}'));assert.doesNotMatch(f,/<Image|AssetSlot|frontLayout|artWidth/);
 const menu=s.slice(s.indexOf("if(screen==='menu')return <FrontScreen"),s.indexOf('</FrontScreen>'));
 for(const [i,label] of ['New game','Continue','Settings','Exit'].entries())assert.equal(menu.split('number={'+(i+1)+'} label="'+label+'"').length,2);
 assert.ok(s.includes('disabled={!canStart} onPress={startCreation}'));assert.ok(s.includes("disabled={!canResume} onPress={()=>openReview('open')}"));assert.ok(s.includes("disabled={!!locked||reviewState==='active'} onPress={exitMenu}"));
 assert.ok(s.includes("if(reviewRef.current.availability()!==required)throw Error('review admission changed')"));
 assert.doesNotMatch(s,/AssetSlot|scenePanelHeight|frontLayout|OWNER_MENU_ART/);
});
test('guarded exit and menu admission unchanged',()=>{
 const predicates=s.match(/const canStart=(.*?),canResume=(.*?);/);assert.ok(predicates);
 const evalState=new Function('busy','reviewState','return ['+predicates[1]+','+predicates[2]+']');
 for(const busy of [false,true])for(const state of ['checking','missing','present','active','blocked','unavailable',null])assert.deepEqual(evalState(busy,state),[!busy&&state==='missing',!busy&&state==='present']);
 const body=s.match(/function exitMenu\(\)\{([^\n]+)\}/)?.[1];assert.ok(body);const invoke=new Function('lock','locked','reviewRef','BackHandler',body);
 for(const current of [false,true])for(const locked of [false,true])for(const state of ['idle','active','blocked']){let calls=0;assert.equal(invoke({current},locked,{current:{state:()=>state}},{exitApp(){calls++}}),true);assert.equal(calls,current||locked||state!=='idle'?0:1);}
});
test('original owner PNG byte identity',()=>{const b=readFileSync(new URL('../quarantine/godseed-artwork/2026-12-10/mobile/assets/ui/menu-owner-10.png',import.meta.url));assert.equal(b.length,2794475);assert.equal(createHash('sha256').update(b).digest('hex'),'19a95500b04039f18c0e89df66dfa1ec16c5dbde0b20099a323fa4a863cef068');assert.equal(b.readUInt32BE(16),1024);assert.equal(b.readUInt32BE(20),1536);});

