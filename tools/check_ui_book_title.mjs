// Static title presentation checks; not a JSX or Android test.
import {readFileSync} from 'node:fs';
function checks(source){
 const t=source.slice(source.indexOf("function FrontScreen("),source.indexOf("function Brand()"));
 const a=source.indexOf(" if(screen==='menu')return <FrontScreen"),z=source.indexOf("</FrontScreen>;",a);
 const m=source.slice(a,z);
 return [
 ["off-white safe area",t.includes("style={styles.bookSafe}")&&source.includes("bookSafe:{flex:1,backgroundColor:'#f2efe7'}")],
 ["dark status bar",t.includes('barStyle="dark-content"')],
 ["plain title and no art",t.includes(">GODSEED</Text>")&&!/AssetSlot|<Brand|Image|underline/.test(t)],
 ["exact four numbered rows",[1,2,3,4].every(n=>m.includes("number={"+n+"}"))&&(m.match(/<MenuOption /g)||[]).length===4],
 ["menu labels and order",/label="New game"[\s\S]*label="Continue"[\s\S]*label="Settings"[\s\S]*label="Exit"/.test(m)],
 ["new game guard",m.includes("disabled={!canStart} onPress={startCreation}")],
 ["continue guard",m.includes("disabled={!canResume} onPress={()=>openReview('open')}")],
 ["settings guard",m.includes("disabled={busy} onPress={()=>setScreen('settings')}")],
 ["exit guard",m.includes("disabled={!!locked||reviewState==='active'} onPress={exitMenu}")],
 ["accessible button",t.includes('accessibilityRole="button"')&&t.includes("accessibilityLabel={label}")&&t.includes("accessibilityState={{disabled}}")&&t.includes("disabled={disabled} onPress={onPress}")],
 ["scroll and wrapping",t.includes("<ScrollView")&&source.includes("bookOption:{minHeight:48")&&source.includes("bookLabel:{fontFamily:'serif',fontSize:21,color:'#171717',flex:1}")],
 ["diagnostics retained with contrast",m.includes("app.startupDiagnosticText()")&&m.includes("app.nativeIdentityDiagnosticText()")&&m.includes('accessibilityRole="alert" style={styles.bookNote}')],
 ];
}
const source=readFileSync(process.argv[2]??new URL('../mobile/index.js',import.meta.url),'utf8');
const results=checks(source);for(const [name,ok] of results)console.log((ok?'PASS ':'FAIL ')+name);console.log(results.filter(x=>x[1]).length+'/'+results.length);if(results.some(x=>!x[1]))process.exitCode=1;
