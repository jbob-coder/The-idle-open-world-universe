import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {catalogRows,filterCatalog,shortcutRows,hasAdditionalActions,canSelectCatalogRow,actionTimeLabel} from './scoped_action_catalog.mjs';
const app=readFileSync(new URL('./index.js',import.meta.url),'utf8');
const view={revision:7,location:'Apartment B2',choices:[{id:'TRAVEL-7',label:'Walk toward landing'},{id:'WAIT-7',label:'Wait here'},{id:'TRAIN_CONTACT_BIAS-7',label:'Practise Contact Bias'},{id:'GREET-7',label:'Greet person'},{id:'END_CONTACT-7',label:'Withdraw contact permission'},{id:'M3_ENTER-7',label:'Enter sparring'},{id:'BUY_SUPPLY-7',label:'Buy supplies'},{id:'NEW_ROW-7',label:'New authorized action'}]};
const initial=JSON.stringify(view),rows=catalogRows(view);
assert.equal(rows.length,8);
assert.deepEqual(shortcutRows(rows).map(c=>c.id),['TRAVEL-7','WAIT-7']);
assert.equal(hasAdditionalActions(rows,shortcutRows(rows)),true);
for(const choices of [[],view.choices.slice(0,1),view.choices.slice(0,2),[{id:'INCIDENT_CLEAR-7',label:'Move cart'},{id:'INCIDENT_DECLINE-7',label:'Leave cart'},{id:'RETURN-7',label:'Return'}]]){
 const local=catalogRows({...view,choices});assert.equal(hasAdditionalActions(local,shortcutRows(local)),false);
 assert.ok(local.every(c=>shortcutRows(local).some(s=>s.id===c.id)));
}
assert.ok(app.includes('hasAdditionalActions(availableActions,shortcuts)&&<Control label="Other actions"'));
assert.ok(!app.includes('!!availableActions.length&&<Control label="Other actions"'));
assert.deepEqual(filterCatalog(rows,{scope:'other'}).map(c=>c.id),['TRAVEL-7','END_CONTACT-7']);
assert.equal(filterCatalog(rows).length,6);
assert.equal(filterCatalog(rows,{category:'Combat'})[0].id,'M3_ENTER-7');
assert.equal(filterCatalog(rows,{category:'Training and abilities'})[0].id,'TRAIN_CONTACT_BIAS-7');
assert.equal(filterCatalog(rows,{category:'Work and trade'})[0].id,'BUY_SUPPLY-7');
assert.equal(filterCatalog(rows,{category:'Other'})[0].id,'NEW_ROW-7');
assert.equal(filterCatalog(rows,{query:'  GREET '})[0].id,'GREET-7');
assert.equal(filterCatalog(rows,{query:'unavailable'}).length,0);
assert.equal(filterCatalog(rows,{scope:'invalid'}).length,0);
assert.equal(filterCatalog(rows,{category:'invalid'}).length,0);
assert.equal(filterCatalog(rows,{query:null}).length,0);
assert.equal(canSelectCatalogRow(view,'WAIT-7'),true);
assert.equal(canSelectCatalogRow(view,'WAIT-6'),false);
assert.equal(canSelectCatalogRow(view,'INVENTED-7'),false);
assert.equal(catalogRows({...view,revision:8}).length,0);
assert.equal(catalogRows(null).length,0);
assert.equal(catalogRows({...view,revision:-1}).length,0);
assert.equal(catalogRows({...view,choices:[...view.choices,view.choices[0]]}).some(c=>c.id==='TRAVEL-7'),false);
assert.equal(catalogRows({...view,choices:[{id:'bad id-7',label:'bad'},{id:'WAIT-7',label:''}]}).length,0);
assert.equal(JSON.stringify(view),initial);
const start=app.indexOf(' const select=(id,fromCatalog=false)=>'),end=app.indexOf('\n function chooseContact',start);
assert.ok(start>=0&&end>start);
for(const test of [{id:'WAIT-7',from:true,overlay:'catalog',locked:false,expected:1,closed:true},{id:'WAIT-6',from:true,overlay:'catalog',locked:false,expected:0},{id:'WAIT-7',from:true,overlay:'drawer',locked:false,expected:0},{id:'WAIT-7',from:true,overlay:'catalog',locked:true,expected:0},{id:'WAIT-7',from:false,overlay:null,locked:false,expected:1},{id:'WAIT-7',from:false,overlay:'catalog',locked:false,expected:0},{id:'WAIT-7',from:true,overlay:'catalog',locked:false,pending:true,expected:1,closed:false}]){
 let selects=0,commits=0,closed=false;
 const session={select:id=>{selects++;return {selected:id,pending:!!test.pending,recoveryRequired:false};},continue:()=>{commits++;}};
 const fn=new Function('shellOverlay','panelOpen','historyOpen','storyOverlay','lock','actionRecovery','locked','sessionRef','reviewRef','canSelectCatalogRow','model','setModel','setShellOverlay','reportActionFailure',app.slice(start,end)+'\nreturn select;')(test.overlay,false,false,test.overlay!==null,{current:false},{current:false},test.locked,{current:session},{current:{state:()=> 'active'}},canSelectCatalogRow,{view},()=>{},v=>{closed=v===null;},()=>{throw Error('unexpected selection failure');});
 fn(test.id,test.from);assert.equal(selects,test.expected);assert.equal(commits,0);assert.equal(closed,!!test.closed);
}
assert.ok(app.includes("onChoose={id=>select(id,true)}"));
assert.ok(app.includes("onPress={()=>act('continue')}"));
assert.ok(app.includes("onRequestClose={()=>{if(historyOpen)setHistoryOpen(false);else setShellOverlay(shellOverlay==='confirm-title'?'drawer':null);}}"));

assert.equal(actionTimeLabel({category:'Movement',expected_duration_ms:3000}),'Movement step: 3 s (not full journey)');
assert.equal(actionTimeLabel({expected_duration_ms:60000}),'Expected time: 1 min');
assert.equal(actionTimeLabel({expected_duration_ms:1500}),'Expected time: 1.5 s');
assert.equal(actionTimeLabel({expected_duration_ms:0}),'Expected time: unavailable');
assert.equal(actionTimeLabel({expected_duration_ms:'5000'}),'Expected time: unavailable');
assert.ok(app.includes('<ActionCatalogPanel Control={Control}'));
assert.ok(app.includes('actionTimeLabel(selectedAction)'));
console.log('54 scoped catalog checks passed; no React/Android test');

// Contextual choices surface without changing the generic action order or adding commands.
const eventView={revision:7,location:'Town services junction',choices:[...view.choices,{id:'RETURN-7',label:'Return toward street'},{id:'INCIDENT_CLEAR-7',label:'Move the handcart'},{id:'INCIDENT_WEDGE-7',label:'Wedge the handcart'},{id:'INCIDENT_DECLINE-7',label:'Do not intervene'},{id:'INCIDENT_FAKE-7',label:'Unknown action'}]};
const eventRows=catalogRows(eventView);
assert.deepEqual(shortcutRows(eventRows).map(c=>c.id),['INCIDENT_CLEAR-7','INCIDENT_WEDGE-7','INCIDENT_DECLINE-7','RETURN-7']);
assert.equal(filterCatalog(eventRows,{category:'Opportunities'}).length,3);
assert.equal(eventRows.find(c=>c.id==='INCIDENT_FAKE-7').category,'Other');
assert.equal(canSelectCatalogRow(eventView,'INCIDENT_GRIP_CLEAR-7'),false);
assert.ok(app.includes('model.journal.handcartOpportunity.description'));
console.log('5 contextual catalog checks passed; no rendered device proof');

const clinicView={revision:7,location:'Community clinic',choices:[{id:'RETURN-7',label:'Return toward junction'},{id:'WAIT-7',label:'Wait here'},{id:'CLINIC_TREAT_HP-7',label:'Receive treatment — 0.25 CR',expected_duration_ms:30000}]};
const clinicRows=catalogRows(clinicView);
assert.deepEqual(shortcutRows(clinicRows).map(c=>c.id),['CLINIC_TREAT_HP-7','RETURN-7']);
assert.equal(filterCatalog(clinicRows,{category:'Health'})[0].id,'CLINIC_TREAT_HP-7');
assert.equal(actionTimeLabel(filterCatalog(clinicRows,{category:'Health'})[0]),'Expected time: 30 s');
assert.equal(canSelectCatalogRow(clinicView,'CLINIC_TREAT_HP-6'),false);
