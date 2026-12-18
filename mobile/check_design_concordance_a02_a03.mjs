import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const app=read('./index.js'),panel=read('./SettingsPanel.js');
test('A02 approved right drawer and phone-free shell',()=>{
 const start=app.indexOf("{shellOverlay==='drawer'||shellOverlay==='confirm-title'?");
 assert.ok(start>=0);
 const drawer=app.slice(start,app.indexOf('</ScrollView>',start));
 let offset=0;
 for(const label of ['Resume game','Journal','Action history','Settings','Return to title']){
  const next=drawer.indexOf('label="'+label+'"',offset);assert.ok(next>=offset,label);offset=next+1;
 }
 for(const required of ['label="Confirm return to title"','titleReturnAllowed({locked,localLock:lock.current',"onPress={()=>{setShellOverlay(null);dispatchPhone('journal');}}","onPress={()=>{setShellOverlay(null);setHistoryOpen(true);}}"])assert.ok(drawer.includes(required),required);
 assert.ok(!drawer.includes("act('continue')"));assert.ok(!drawer.includes('sessionRef.current.select'));
 for(const required of ["shellBackdrop:{flex:1,backgroundColor:'#00000088',alignItems:'flex-end'}","drawer:{width:'85%',maxWidth:360",'visible transparent animationType="none"',"key={'current:'+String(latest?.key??'opening')}","data={latest?[latest]:[]}","data={passages}","pointerEvents={storyOverlay?'none':'auto'}","importantForAccessibility={storyOverlay?'no-hide-descendants':'auto'}","shellOverlay==='confirm-title'?'drawer':null"])assert.ok(app.includes(required),required);
 assert.equal((app.match(/label="Character" story/g)||[]).length,1);
 for(const label of ['Phone','World','Status'])assert.ok(!app.includes('label="'+label+'" story'));
});
test('A03 contextual Settings navigation and approved controls',()=>{
 assert.ok(app.includes("onBack={pregameBack} onSavedCharacters={()=>{if(!lock.current){refreshSaves();setScreen('saves');}}} onDevelopmentWorlds={()=>setScreen('clock-preview')} allowDevelopment={__DEV__===true}"),'current title caller');
 assert.ok(app.includes('<SettingsPanel prefs={prefs} onChange={updatePrefs} onBack={()=>setShellOverlay(null)} disabled={busy} error={prefsError}/>'),'current game caller');
 const start=panel.indexOf(' const titleContext='),end=panel.indexOf(' const row=',start);assert.ok(start>=0&&end>start,'context declarations');
 const context=new Function('onSavedCharacters','onDevelopmentWorlds','allowDevelopment',panel.slice(start,end)+"return {titleContext,showDevelopment};");
 assert.deepEqual(context(()=>{},()=>{},true),{titleContext:true,showDevelopment:true});
 assert.deepEqual(context(()=>{},()=>{},false),{titleContext:true,showDevelopment:false});
 assert.deepEqual(context(undefined,undefined,false),{titleContext:false,showDevelopment:false});
 assert.deepEqual(context(undefined,undefined,true),{titleContext:false,showDevelopment:false});
 for(const required of ['{(titleContext||showDevelopment)&&<Text accessibilityRole="header" style={s.heading}>Game management</Text>}','{titleContext&&<Choice text="Saved characters" disabled={disabled} onPress={onSavedCharacters}/>}','{showDevelopment&&<Choice text="Development test worlds" disabled={disabled} onPress={onDevelopmentWorlds}/>}','<Choice text={titleContext?\'Return to title\':\'Return to game\'} onPress={onBack}/>','row(\'Text size\',\'textSize\',TEXT_SIZES)',"row('Alignment','alignment',['left','justify'])","row('Line spacing','spacing',LINE_SPACINGS)","row('Reading background','theme',READING_THEMES)",'Live reading preview','onPress={()=>onChange(DEFAULT_PREFS)}','accessibilityRole="alert"'])assert.ok(panel.includes(required),required);
 for(const prohibited of ['sessionRef','setItemSync',"act('continue')"])assert.ok(!panel.includes(prohibited));
});
