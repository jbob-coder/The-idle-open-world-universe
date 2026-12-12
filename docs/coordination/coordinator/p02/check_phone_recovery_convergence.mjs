// P02 phone recovery convergence review. No React Native mount, no writes to app source.
// Run from exact #319 checkout: node <path-to-this-fixture> <candidate-root>
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
const paths=["mobile/PhonePanel.js","mobile/index.js","mobile/check_phone_recovery_surface.mjs","tools/check_m1_nav_story_boundary.mjs","mobile/streethop.mjs","mobile/approved_status_routes.mjs","mobile/phone_navigation.mjs"];
const hashes=["f16e1982acbaa362e50f58f124a0c59a22f366af","651b3c77e041ae8b8b0c05951a325c7d7ab25bad","30bd5e5aed9b35b78d8345c77b2a440d1ee87351","6a514393e0b0629ccb769c2f28b928fb54ea6d5f","22caabd788a15224ef71e7a2a0317028856e3924","9dce48985e3fe1fb4c8161d87499bba45c2cb8b0","4f0e4050f0f1a4210363a332f208a2d927370d4d"];
const helper="const usesSharedRecovery=route=>route!=='whisper'&&route!=='streethop';\nfunction PhoneRecovery({pending,busy,notice,onRecover}){\n if(!pending&&!notice)return null;\n const disabled=!!busy||typeof onRecover!=='function';\n return <View style={{gap:4}}>\n  {pending&&<Pressable accessibilityRole=\"button\" accessibilityState={{disabled}} disabled={disabled} onPress={onRecover} style={[s.button,disabled&&{opacity:.45}]}><Text style={s.action}>Recover pending action</Text></Pressable>}\n  {!!notice&&<Text accessibilityRole=\"alert\" style={s.small}>{notice}</Text>}\n </View>;\n}\n";
function run(src,helper,assert){
 const [phone,entry,oldGate,navGate,streetSource,statusSource,phoneNavSource]=src;
 function replace(s,a,b){if(s.split(a).length!==2)throw Error('nonunique patch: '+a);return s.replace(a,b);}
 const shared='<PhoneRecovery pending={pending} busy={busy} notice={notice} onRecover={onRecover}/>';
 let p=replace(phone,'export function PhonePanel(',helper+'export function PhonePanel(');
 p=replace(p,'  <ApprovedStatusPanel statusMemory=', '  '+shared+'\n  <ApprovedStatusPanel statusMemory=');
 p=replace(p,'onCompleteProfile={onCompleteProfile} onMenu={onMenu}', 'onCompleteProfile={busy||pending?null:onCompleteProfile} onMenu={onMenu}');
 p=replace(p,'  <ScrollView contentContainerStyle={s.body}>','  {usesSharedRecovery(route)&&'+shared+'}\n  <ScrollView contentContainerStyle={s.body}>');
 const e=replace(entry,'pending={model?.pending} notice={model?.notice||error}','pending={!!(model?.pending||model?.recoveryRequired||actionRecoveryRequired)} notice={actionRecoveryRequired?error:model?.notice||error}');
 const g=replace(replace(replace(oldGate,"const start=phone.indexOf(' if(route===\\'status\\'||route===\\'direct-status\\')');","const start=phone.indexOf(' if(statusRouteParts(route))');"),'/pending=\\{actionUnresolved\\}/','/pending=\\{!!\\(model\\?\\.pending\\|\\|model\\?\\.recoveryRequired\\|\\|actionRecoveryRequired\\)\\}/'),"/recoveryRef\\.current&&method!==\\x27refresh\\x27/","/\\(actionRecovery\\.current\\|\\|model\\?\\.recoveryRequired\\)&&method!==\\x27refresh\\x27/");
 const compile=(s,n,ports={})=>new Function(...Object.keys(ports),s.replace(/^import .*;\n/gm,'').replace(/^export /gm,'')+'\nreturn '+n)(...Object.values(ports));
 const projectStreetHop=compile(streetSource,'projectStreetHop');
 const routes=compile(statusSource,'{STATUS_PAGES,statusRouteParts,statusTransition}');
 const nav=compile(phoneNavSource,'{PHONE_APPS,transitionPhone}',routes);
 const results=[];
 function suite(label,source,ph,en){
  const test=(name,fn)=>{try{fn();results.push({label,name,ok:true});}catch(e){results.push({label,name,ok:false,error:String(e)})}};
  const body=source.replace(/^import .*;\n/gm,'').replace(/const phone\s*=\s*readFileSync\([^\n]+\n/,'').replace(/const entry\s*=\s*readFileSync\([^\n]+\n/,'');
  new Function('phone','entry','test','assert','projectStreetHop',body)(ph,en,test,assert,projectStreetHop);
 }
 suite('historical-gate-current',oldGate,phone,entry);
 suite('adapted-baseline',g,phone,entry);
 suite('adapted-corrected',g,p,e);
 suite('navigation-baseline',navGate,phone,entry);
 suite('navigation-corrected',navGate,p,e);
 const policy=new Function(helper.slice(0,helper.indexOf('function PhoneRecovery'))+'return usesSharedRecovery;')();
 for(const base of ['status','direct-status'])for(const page of routes.STATUS_PAGES){
  const route=nav.transitionPhone(base,'status-detail',page.id);
  results.push({label:'status-details',name:route,ok:!!routes.statusRouteParts(route)&&policy(route)});
 }
 return {results,proposal:{phone:p,entry:e,gate:g}};
}
const sources=paths.map(p=>readFileSync(join(process.argv[2]??'.',p),'utf8'));
for(let i=0;i<sources.length;i++){const s=sources[i],h=createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0').update(s).digest('hex');assert.equal(h,hashes[i],paths[i]);}
const out=run(sources,helper,assert);
for(const row of out.results)console.log(JSON.stringify(row));
for(const label of new Set(out.results.map(r=>r.label))){const rows=out.results.filter(r=>r.label===label);console.log(label,rows.filter(r=>r.ok).length+'/'+rows.length);}
for(const [label,n] of [['adapted-corrected',4],['navigation-corrected',7],['status-details',14]])assert.equal(out.results.filter(r=>r.label===label&&r.ok).length,n);
