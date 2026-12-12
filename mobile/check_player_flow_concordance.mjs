// Source-level independent player-flow check. No React mount or Android execution.
import {readFileSync} from 'node:fs';
import {catalogRows,filterCatalog,shortcutRows,actionTimeLabel,canSelectCatalogRow} from './scoped_action_catalog.mjs';
import {DEFAULT_PREFS,changePrefs,readingStyle,readingColors,statusFields} from './player_preferences.mjs';
export function runPlayerFlowConcordance(read){
 let n=0;const check=(v,l)=>{if(!v)throw Error(l);n++;};
 const panel=read('mobile/ApprovedStatusPanel.js'),app=read('mobile/index.js'),journal=read('mobile/PhonePanel.js'),settings=read('mobile/SettingsPanel.js'),creation=read('mobile/CharacterPanels.js'),model=read('mobile/approved_status_model.mjs'),catalog=read('mobile/ActionCatalogPanel.js'),authority=read('docs/ATTRIBUTES.md');
 check(authority.includes('7–9 average reference band')&&authority.includes('Eight is an ordinary'),'approved scale source');
 check(panel.includes('7–9 ordinary range (8 reference)')&&!panel.includes('4 = Ordinary'),'visible scale agrees with design');
 check(panel.includes('not probability of success'),'stat ratio is not success probability');
 check(['New game','Continue','Settings','Exit'].every(label=>app.split('label="'+label+'"').length>=2),'four title labels present');
 check(app.includes('disabled={!canStart}')&&app.includes('disabled={!canResume}'),'admission-gated title controls');
 check(app.includes("onPress={()=>act('continue')}")&&app.includes('||!selectedAction}'),'continue requires selection');
 check(app.includes("act('refresh')")&&app.includes("actionRecovery.current||model?.recoveryRequired"),'recovery action guarded');
 check(app.includes("pointerEvents={storyOverlay?'none':'auto'}")&&app.includes("importantForAccessibility={storyOverlay?'no-hide-descendants':'auto'}"),'background interaction hidden during overlay');
 check(journal.includes('pending={!!(pending||recoveryRequired)}'),'Character includes recovery gate');
 check(journal.includes('Sent · No delivery or reply recorded'),'messages distinguish sent vs delivery');
 check(settings.includes('Reading preferences do not advance game time')&&settings.includes('allowDevelopment===true'),'preferences scope and developer control');
 check(creation.includes('Saved creation choices, not learned proficiency.'),'creation not falsely learned');
 check(model.includes('value:null,training:null,restriction:null'),'base status has unknown attributes, not fake values');
 check(catalog.includes('Selection returns to the story; Continue commits the action.'),'catalog commit semantics explicit');
 const v={revision:7,choices:[{id:'WAIT-7',label:'Wait',expected_duration_ms:5000},{id:'TRAVEL-7',label:'Walk',expected_duration_ms:3000},{id:'TRAIN_BALANCE-7',label:'Practise',expected_duration_ms:60000},{id:'BUY_SUPPLY-6',label:'Stale'},{id:'TALK-7',label:'Duplicate'},{id:'TALK-7',label:'Duplicate'}]};
 const rows=catalogRows(v);
 check(rows.length===3,'stale and duplicate actions excluded');
 check(!canSelectCatalogRow(v,'BUY_SUPPLY-6')&&!canSelectCatalogRow(v,'TALK-7'),'stale/duplicate nonselectable');
 check(shortcutRows(rows).length===2,'bounded visible shortcuts');
 check(filterCatalog(rows,{scope:'other'}).map(x=>x.id).join()==='TRAVEL-7','movement reachable in other scope');
 check(filterCatalog(rows,{scope:'current',query:'practise'}).map(x=>x.id).join()==='TRAIN_BALANCE-7','search resolves actual training');
 check(actionTimeLabel(rows[0])==='Expected time: 5 s'&&actionTimeLabel(rows[1])==='Movement step: 3 s (not full journey)','time meaning');
 check(actionTimeLabel({expected_duration_ms:null})==='Expected time: unavailable','unknown duration not fabricated');
 const p=changePrefs(DEFAULT_PREFS,{textSize:24,spacing:'wide',theme:'light'});
 check(readingStyle(p).fontSize===24&&readingStyle(p).lineHeight===44&&readingColors(p).backgroundColor==='#fff','reading preference values');
 check(DEFAULT_PREFS.textSize===18,'default not mutated');
 check(statusFields({ownStatus:{health:{current:0,max:100},credits:{clean_minor:0,dirty_minor:0}}}).health==='0/100','zero HP remains real');
 check(statusFields({}).health===null&&statusFields({}).clean===null,'unknown HP and money not fabricated');
 return n;
}
// Execute actual App failure handler and all three notice consumers without React.
export function runRecoveryNoticeChecks(read){
 const app=read('mobile/index.js');let n=0;
 const check=(v,label)=>{if(!v)throw Error(label);n++;};
 const start=app.indexOf(' function reportActionFailure(){'),end=app.indexOf('\n async function act(',start);
 check(start>=0&&end>start,'actual failure handler located');
 const extract=(prefix,suffix)=>{const i=app.indexOf(prefix);if(i<0)throw Error('notice consumer missing');const j=app.indexOf(suffix,i+prefix.length);if(j<0)throw Error('notice consumer end missing');return app.slice(i+prefix.length,j);};
 // Story alert is specifically the expression immediately after the Continue row.
 const storyMatch=app.match(/\{!!\(([^\n]+?)\)&&<Text accessibilityRole="alert" style=\{styles.note\}>\{([^\n]+?)\}<\/Text>\}/);
 check(!!storyMatch,'story notice condition and text located');
 const panel=extract('actionBlocked={!!locked} notice={','} onChooseObjective');
 const catalog=extract('disabled={!!locked} notice={','}/>:<SettingsPanel');
 const expressions=[storyMatch[1],storyMatch[2],panel,catalog];
 const readNotice=expr=>new Function('model','error','return ('+expr+');');
 const consumers=expressions.map(readNotice);
 const previous='Choice is no longer available. Select an available action.';
 const model={notice:previous,view:{revision:7}};
 let visibleModel=null,error=null,required=false,reviewState=null;
 const recovery={current:false};
 const handle=new Function('actionRecovery','setActionRecoveryRequired','setModel','sessionRef','setReviewState','reviewRef','setError',app.slice(start,end)+'\nreturn reportActionFailure;')(recovery,v=>required=v,v=>visibleModel=v,{current:{state:()=>model}},v=>reviewState=v,{current:{availability:()=> 'active'}},v=>error=v);
 handle();
 check(recovery.current&&required,'failure latches recovery');
 check(visibleModel===model&&reviewState==='active','existing model and review state retained');
 check(typeof error==='string'&&error.includes('Do not submit another action'),'fresh recovery instruction');
 check(consumers.every(fn=>fn(visibleModel,error)===error),'fresh recovery error overrides stale session notice in every consumer');
 check(consumers.every(fn=>fn(model,null)===previous),'normal session notice preserved');
 check(consumers.every(fn=>fn(null,error)===error),'error shown without model');
 check(consumers.every(fn=>!fn(null,null)),'no invented message');
 check(consumers.every(fn=>fn({notice:'Recover the pending action first.'},null)==='Recover the pending action first.'),'engine recovery notice retained');
 check(app.includes("lock.current=true;setBusy(true);setError(null);"),'refresh clears local error before retry');
 return n;
}

console.log('Recovery notice checks: '+runRecoveryNoticeChecks(p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')));
console.log('Player-flow source checks: '+runPlayerFlowConcordance(p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')));
