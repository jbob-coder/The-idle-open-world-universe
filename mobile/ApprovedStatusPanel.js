import React,{useRef,useState} from 'react';
import {createStatusUiMemory,statusScrollKey,rememberStatusGroup,readStatusGroup,rememberStatusOffset,readStatusOffset,restoredStatusOffset} from './status_ui_memory.mjs';
import {Pressable,ScrollView,StyleSheet,Text,View} from 'react-native';
import {projectApprovedStatus} from './approved_status_model.mjs';
import {formatMinor} from './player_preferences.mjs';
import {OwnedInventoryPanel} from './OwnedInventoryPanel';
import {selectM2AbilityPageReview} from '../tools/m2_ability_status_presentation.mjs';
import {statusRouteParts,STATUS_PAGES} from './approved_status_routes.mjs';
import {disciplines} from './character_draft.mjs';
import {validateAgeFreeProfile} from './age_free_profile_candidate.mjs';
import {validatePreviewProfile} from './character_draft.mjs';

const C={black:'#080808',panel:'#151515',purple:'#242424',gold:'#a3a3a3',goldLight:'#cacaca',paper:'#d0d0d0',ink:'#282828',muted:'#555555',cream:'#e5e5e5',violet:'#737373',track:'#2a2a2a'};
const unknown='Unavailable';
const display=v=>v===null||v===undefined?unknown:String(v);
const number=v=>Number.isSafeInteger(v)&&v>=0?String(v):unknown;
const seconds=v=>Number.isSafeInteger(v)&&v>=0?String(v/1000)+' s':unknown;

function Icon({index,size=32}){return <View accessible={false} importantForAccessibility="no-hide-descendants" style={{width:size,height:size,borderWidth:1,borderStyle:'dashed',borderColor:'#777',justifyContent:'center',alignItems:'center'}}><Text style={{color:'#ccc',fontSize:10}}>{index+1}</Text></View>;}
function Button({label,onPress,disabled=false,selected=false,icon=null,style=null,compact=false}){return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{disabled,selected}} disabled={disabled} onPress={onPress} style={({pressed})=>[s.button,compact&&s.compact,selected&&s.selected,style,disabled&&s.disabled,pressed&&!disabled&&s.pressed]}><Text style={s.buttonText}>{label}</Text></Pressable>;}
function Paper({children,style}){return <View style={[s.paper,style]}>{children}</View>;}
function Row({label,value}){return <View style={s.row}><Text style={s.rowLabel}>{label}</Text><Text style={s.rowValue}>{display(value)}</Text></View>;}
function Bar({value,max,label,light=false}){const valid=Number.isFinite(value)&&Number.isFinite(max)&&max>0&&value>=0&&value<=max;if(!valid)return <Text accessibilityLabel={label+" unavailable"} style={light?s.paperNote:s.unavailable}>Not available</Text>;return <View accessible accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{min:0,max,now:value}} style={s.track}><View style={[s.fill,{width:String(100*value/max)+'%'}]}/></View>;}
function Health({data,light=false,inline=false}){
 const value=data.health?data.health.current+' / '+data.health.max:'— / —';
 const labelStyle=light?s.paperHeading:s.hudText;
 const bar=<Bar value={data.health?.current} max={data.health?.max} label="Health" light={light}/>;
 return inline?<View style={s.inlineHealth}><Text style={s.summaryLevel}>HP  {value}</Text><View style={s.inlineHealthBar}>{bar}</View></View>:<View style={s.health}><View style={s.healthLine}><Text style={labelStyle}>HP</Text><Text style={labelStyle}>{value}</Text></View>{bar}</View>;
}
function Hud({data,dispatch,onMenu,detail}){
 const controls=[['Status home',0,()=>dispatch('status-home'),false],['Phone',1,()=>dispatch('status-phone'),false],['Menu',2,onMenu,!onMenu]];
 const buttons=controls.map(([label,icon,onPress,disabled])=><Button key={label} label={label} icon={icon} onPress={onPress} disabled={disabled} compact={!detail} style={detail?s.detailNavButton:null}/>);
 if(detail)return <View style={s.hud}>
  <View style={s.detailFacts}><Text style={[s.hudText,s.detailDate]}>{display(data.date)}</Text><Text style={[s.hudText,s.detailLocation]}>{display(data.location)}</Text><View style={s.detailHealth}><Health data={data}/></View></View>
  <View style={s.detailNav}>{buttons}</View>
 </View>;
 return <View style={s.hud}>
  <View style={s.hudLine}><Text style={[s.hudText,{flex:1}]}>{display(data.date)}</Text><Text style={[s.hudText,{flex:1,textAlign:'right'}]}>{display(data.location)}</Text></View>
  <View style={s.hudLine}><View style={{flex:1,minWidth:92}}><Health data={data}/></View><View style={s.hudButtons}>{buttons}</View></View>
 </View>;
}
function SummaryField({label,value}){
 const unavailable=value===null||value===undefined;
 return <Text style={s.summaryText} accessibilityLabel={label+': '+display(value)}>{label}: {unavailable?'—':String(value)}</Text>;
}
function Home({data,dispatch,onCompleteProfile}){
 const missing=[data.name,data.background,data.occupation,data.level,data.alignment,data.condition].some(v=>v===null||v===undefined);
 return <><Paper style={s.homePaper}>
  <View style={s.summaryHeading}><Text accessibilityRole="header" style={[s.name,s.summaryName]}>{display(data.name)}</Text><Text style={s.summaryLevel} accessibilityLabel={'Level '+display(data.level)}>Level {data.level??'—'}</Text></View>
  <View style={s.summary}>
   <View style={s.summaryIdentity}><SummaryField label="Background" value={data.background}/><SummaryField label="Occupation" value={data.occupation}/></View>
   <View style={s.summaryState}><SummaryField label="Alignment" value={data.alignment}/><SummaryField label="Condition" value={data.condition}/></View>
  </View>
  <Health data={data} light inline/>
  {missing&&<Text style={s.summaryLegend}>— = Unavailable</Text>}
 </Paper>
 {STATUS_PAGES.map((p,i)=><Pressable key={p.id} accessibilityRole="button" accessibilityLabel={p.label} onPress={()=>dispatch('status-detail',p.id)} style={({pressed})=>[s.homeRow,pressed&&s.pressed]}>
  <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" style={s.homeRowInset}/>
  <Icon index={i+3} size={34}/><View style={s.homeCopy}><Text style={s.homeTitle}>{p.label.toUpperCase()}</Text><Text style={s.homeSubtitle}>{p.description}</Text></View><Text style={s.arrow}>›</Text>
 </Pressable>)}
 {onCompleteProfile&&<Button label="Complete missing creation profile" onPress={onCompleteProfile}/>}</>;
}
function Character({data}){return <><Paper><Text accessibilityRole="header" style={s.name}>{display(data.name)}</Text>{[['Alias',data.alias],['Species',data.species],['Background',data.background],['Occupation',data.occupation],['Affiliation',data.affiliation],['Title',data.title],['Declared path',data.declaredPath],['Alignment',data.alignment]].map(([label,value])=><Row key={label} label={label} value={value}/>)}<Health data={data} light/><Text style={s.paperText}>Condition: {display(data.condition)}</Text></Paper><View style={s.darkPanel}><Text style={s.homeTitle}>INJURIES</Text>{data.injuries===null?<Text style={s.homeSubtitle}>Injury information unavailable.</Text>:data.injuries.length===0?<Text style={s.homeSubtitle}>No active recorded injuries.</Text>:data.injuries.map(i=><View key={i.injury_id} style={{gap:4,paddingVertical:6}}><Text style={s.homeSubtitle}>{i.site.replace(/[-_]/g,' ')} — {i.severity}</Text><Text style={s.homeSubtitle}>Restricted functions: {i.limits.map(l=>l.replace(/[-_]/g,' ')).join(', ')}</Text></View>)}</View><View style={s.darkPanel}><Text style={s.homeTitle}>STATUS EFFECTS</Text><Text style={s.homeSubtitle}>Status effect information unavailable.</Text></View></>;}
const practiceDuration=ms=>ms%60000===0?String(ms/60000)+' min':String(ms/1000)+' s';
function BalanceEvidence({evidence}){
 return <View style={s.balanceEvidence}><Text style={s.paperHeading}>Recorded Balance practice</Text>{evidence?<><Row label="Completed sessions" value={evidence.sessions}/><Row label="Total practice" value={practiceDuration(evidence.totalMs)}/><Row label="Today" value={practiceDuration(evidence.todayMs)}/><Row label="Foundation course" value={evidence.foundationSessions+' / '+evidence.foundationRequired}/><Row label="Controlled sessions" value={evidence.controlSessions}/></>:<Text style={s.paperText}>Verified practice history unavailable.</Text>}<Text style={s.paperNote}>Recorded practice only. Attribute growth and training toward the next increase are not connected.</Text></View>;
}
function Attributes({data,group,setGroup,expanded,setExpanded}){return <><Paper><View style={s.points}><View style={{flex:1}}><Text style={s.paperText}>Available attribute points</Text><Text style={s.name}>—</Text></View><Button label="Allocate" disabled/></View><Text style={s.paperNote}>Live allocation is not connected.</Text></Paper><View style={s.tabs}>{['Physical','Mental','Social'].map(g=><Button key={g} label={g+' ('+data.attributes.filter(a=>a.group===g).length+')'} selected={group===g} onPress={()=>{setGroup(g);setExpanded(null);}} style={{flex:1,minWidth:0}}/>)}</View><Paper><Text style={s.paperNote}>0–20 · 4 = Ordinary · 20 = Maximum</Text><Text style={s.paperNote}>Training toward next increase</Text>{data.attributes.filter(a=>a.group===group).map(a=><View key={a.id} style={s.attributeRow}><Pressable accessibilityRole="button" accessibilityLabel={a.name+', attribute unavailable'} accessibilityState={{expanded:expanded===a.id}} onPress={()=>setExpanded(expanded===a.id?null:a.id)} style={s.attributeHeader}><Text style={s.attributeName}>{a.name} {expanded===a.id?'⌃':'⌄'}</Text><Text style={s.paperHeading}>—</Text></Pressable><Text style={s.paperNote}>Training unavailable</Text>{expanded===a.id&&<><Text style={s.paperText}>{a.description}</Text>{a.id==='balance'&&<BalanceEvidence evidence={data.balanceEvidence}/>}</>}</View>)}</Paper></>;}
function FinanceHistory({report}){
 if(!report)return <Text style={s.paperNote}>Verified employment and purchase history unavailable.</Text>;
 const money=n=>n===null?null:formatMinor(n)+' CR';
 return <><Text style={s.paperHeading}>Recorded employment and finances</Text>
 <Row label="Last recorded job event" value={report.last_job_event==='job_accepted'?'Offer accepted':report.last_job_event==='job_offer'?'Offer received':'No recorded offer'}/>
 <Row label="Recorded hourly rate" value={report.rate_minor_per_hour===null?null:money(report.rate_minor_per_hour)+'/hour'}/>
 <Row label="Completed work actions" value={report.work_actions}/><Row label="Wages earned" value={money(report.earned_minor)}/><Row label="Wages paid" value={money(report.paid_minor)}/><Row label="Payable at last work" value={money(report.last_reported_payable_minor)}/>
 <Row label="Clean credits spent" value={money(report.clean_spent_minor)}/><Row label="Dirty credits spent" value={money(report.dirty_spent_minor)}/>
 <Text style={s.paperHeading}>Recorded purchases</Text>{report.purchases.length===0?<Text style={s.paperText}>No recorded purchases.</Text>:report.purchases.map(p=><Row key={p.item_id} label={p.item_id==='ECO-SUPPLY'?'Supply item':p.item_id} value={p.quantity+' purchased / '+money(p.spent_minor)}/>)}
 <Text style={s.paperNote}>History only. Purchases do not establish current inventory or active employment.</Text></>;
}
function Interim({page,data,view,profile,busy,pending}){const p=validateAgeFreeProfile(profile)||validatePreviewProfile(profile)?profile:null;const a=view?.activity,practice=view?.practice;return <Paper><Text style={s.paperHeading}>Design pending</Text><Text style={s.paperNote}>Existing read-only preview data. This is not an approved detail layout.</Text>{page==='development'?<><Row label="Level" value={data.level}/><Row label="General experience" value={null}/><Row label="Available attribute points" value={data.availablePoints}/>{a&&<><Text style={s.paperHeading}>Recorded player activity</Text>{[['Committed actions',number(a.actions)],['Recorded world time',seconds(a.elapsed_ms)],['Walking action time',seconds(a.movement_ms)],['Distance walked',Number.isSafeInteger(a.walked_mm)&&a.walked_mm>=0?String(a.walked_mm/1000)+' m':unknown],['Waiting time',seconds(a.wait_ms)],['Other action time',seconds(a.other_ms)],['Completed walking legs',number(a.arrivals)],['Observations',number(a.observations)],['Accepted conversations',number(a.accepted_conversations)],['Outgoing messages',number(a.messages_sent)],['Balance practice sessions',number(a.balance_sessions)],['Foundation milestone',Number.isSafeInteger(a.balance_foundation_sessions)?String(a.balance_foundation_sessions)+' / 3':unknown],['Controlled practice sessions',number(a.balance_control_sessions)],['Time until repeat controlled practice',seconds(a.control_spacing_remaining_ms)],['Balance practice time',seconds(a.balance_practice_ms)]].map(([label,value])=><Row key={label} label={label} value={value}/>)}</>}{practice&&<><Text style={s.paperHeading}>Balance practice history</Text><Row label="Today" value={seconds(practice.today_ms)}/><Row label="Last seven fictional days" value={seconds(practice.last_seven_days_ms)}/><Row label="Days with recorded practice" value={number(practice.distinct_days)}/><Row label="Last practice date" value={practice.last_practice_date??null}/></>}</>:page==='field-mastery'?<><Text style={s.paperText}>Learned skills unavailable. Saved creation choices are not earned proficiency.</Text>{p&&disciplines.flatMap(([title,attrs],i)=>attrs.flatMap((label,j)=>p.allocation[i+':'+j]?[<Row key={i+':'+j} label={label+' (creation selection)'} value={p.allocation[i+':'+j]}/>]:[]))}</>:page==='finances'?<><Row label="Clean credits" value={data.clean}/><Row label="Dirty credits" value={data.dirty}/><Row label="Employment" value={data.occupation}/><FinanceHistory report={view?.financeHistory}/><OwnedInventoryPanel view={view} busy={busy} pending={pending} Row={Row} styles={s}/></>:page==='public-standing'?<><Row label="Alignment" value={data.alignment}/><Row label="Hero rank" value={null}/><Row label="Public reputation" value={null}/></>:<Text style={s.paperText}>Owned ability and technique information unavailable. No awakening state is assumed.</Text>}</Paper>;}
function AbilityPage({data}){
 return <Paper><Text accessibilityRole="header" style={s.paperHeading}>{data.title}</Text><Text style={s.paperNote}>Review-only ability information. Mastery calibration is provisional.</Text>
 {data.potential!==null&&<><Row label="Fixed potential" value={data.potential}/><Row label="Core mastery (full-credit minutes)" value={data.mastery}/></>}
 {data.rows.map(t=><View key={t.id} style={s.attributeRow}><Text accessibilityRole="header" style={s.paperHeading}>{t.title}</Text><Row label="Technique" value={t.status}/><Text style={s.paperText}>{t.effect}</Text><Row label="Technique mastery (full-credit minutes)" value={t.mastery}/>{t.requirements.map((r,i)=><Text key={i} style={s.paperNote}>{r}</Text>)}</View>)}</Paper>;
}
function StatusScroll({memory,positionKey,children}){
 const scroll=useRef(null),layout=useRef({viewport:null,content:null,ready:false});
 const initial=useRef(readStatusOffset(memory,positionKey)).current;
 function restore(){
  const l=layout.current;
  if(l.ready||l.viewport===null||l.content===null)return;
  const y=restoredStatusOffset(initial,l.content,l.viewport);
  if(y===null)return;
  l.ready=true;
  if(y>0)scroll.current?.scrollTo({y,animated:false});
  rememberStatusOffset(memory,positionKey,y);
 }
 return <ScrollView ref={scroll} style={{flex:1}} contentContainerStyle={s.content}
  onLayout={e=>{layout.current.viewport=e.nativeEvent.layout.height;restore();}}
  onContentSizeChange={(_,h)=>{layout.current.content=h;restore();}}
  onScroll={e=>{if(layout.current.ready)rememberStatusOffset(memory,positionKey,e.nativeEvent.contentOffset.y);}}
  scrollEventThrottle={16}>{children}</ScrollView>;
}
export function ApprovedStatusPanel({route,dispatch,view,profile,onMenu,onCompleteProfile,statusMemory,busy,pending}){
 const part=statusRouteParts(route),page=part?.page??'home';
 const data=projectApprovedStatus(view,profile,{busy,pending});
 const abilityPage=page==='abilities'?selectM2AbilityPageReview(view,{busy,pending}):null;
 const local=useRef(null);if(local.current===null)local.current=createStatusUiMemory();
 const memory=statusMemory??local.current;
 const [group,changeGroup]=useState(()=>readStatusGroup(memory)),[expanded,setExpanded]=useState(null);
 const setGroup=g=>{if(rememberStatusGroup(memory,g))changeGroup(g);};
 const positionKey=statusScrollKey(page,group);
 const heading=page==='home'?'CHARACTER STATUS':(STATUS_PAGES.find(x=>x.id===page)?.label??'Status').toUpperCase();
 return <View style={s.root}><Hud data={data} dispatch={dispatch} onMenu={onMenu} detail={page!=='home'}/><StatusScroll key={positionKey} memory={memory} positionKey={positionKey}><View style={[s.titleBand,page==='home'&&s.homeTitleBand]}><Text accessibilityRole="header" style={[s.title,page==='home'&&s.homeScreenTitle]}>{heading}</Text></View>{page==='home'?<Home data={data} dispatch={dispatch} onCompleteProfile={onCompleteProfile}/>:page==='character'?<Character data={data}/>:page==='attributes'?<Attributes data={data} group={group} setGroup={setGroup} expanded={expanded} setExpanded={setExpanded}/>:abilityPage?<AbilityPage data={abilityPage}/>:<Interim page={page} data={data} view={view} profile={profile} busy={busy} pending={pending}/>}<Button label="RETURN" onPress={()=>dispatch('back')} style={page==='home'?s.homeReturn:s.detailReturn}/></StatusScroll></View>;
}
const s=StyleSheet.create({
 root:{flex:1,backgroundColor:C.black,borderColor:C.gold,borderWidth:1,borderRadius:7,margin:5,overflow:'hidden'},
 hud:{borderBottomWidth:1,borderColor:C.gold,paddingHorizontal:9,paddingVertical:6,gap:5},
 hudLine:{flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:8},
 hudText:{fontFamily:'serif',color:C.cream,fontSize:15},
 hudButtons:{flexDirection:'row',gap:4,flexWrap:'wrap'},
 detailFacts:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:6,borderColor:C.gold,borderWidth:1,borderRadius:3,padding:5},
 detailDate:{flex:1,minWidth:85,textAlign:'center'},
 detailLocation:{flex:1,minWidth:85,textAlign:'center',borderLeftWidth:1,borderColor:C.gold,paddingLeft:4},
 detailHealth:{flex:1,minWidth:90,borderLeftWidth:1,borderColor:C.gold,paddingLeft:4},
 detailNav:{flexDirection:'row',flexWrap:'wrap',gap:8},
 detailNavButton:{flex:1,minWidth:80,backgroundColor:C.purple},
 health:{gap:3,paddingVertical:3},healthLine:{flexDirection:'row',justifyContent:'space-between',gap:5,flexWrap:'wrap'},
 track:{height:10,borderColor:C.gold,borderWidth:1,backgroundColor:C.track,borderRadius:3,overflow:'hidden'},
 fill:{height:'100%',backgroundColor:C.violet},
 unavailable:{fontFamily:'serif',fontSize:12,color:'#909090'},
 button:{borderWidth:1.4,borderColor:C.gold,borderRadius:6,backgroundColor:C.purple,minHeight:48,paddingHorizontal:9,paddingVertical:7,justifyContent:'center',alignItems:'center'},
 compact:{minWidth:48,minHeight:48,padding:5,backgroundColor:C.panel},
 buttonText:{color:C.cream,fontFamily:'serif',fontSize:16,textAlign:'center',flexShrink:1},
 selected:{backgroundColor:'#3c3c3c',borderColor:C.goldLight,borderWidth:2},
 disabled:{opacity:.48},pressed:{opacity:.75},
 content:{width:'100%',maxWidth:540,alignSelf:'center',padding:8,paddingBottom:16,gap:6},
 titleBand:{borderWidth:1,borderColor:C.gold,borderRadius:5,backgroundColor:'#1c1c1c',paddingHorizontal:6,paddingVertical:7},
 title:{fontFamily:'serif',fontSize:21,fontWeight:'700',color:C.goldLight,textAlign:'center'},
 paper:{backgroundColor:C.paper,borderColor:C.gold,borderWidth:2,borderRadius:6,padding:12,gap:6},
 name:{color:C.ink,fontSize:24,fontWeight:'700',fontFamily:'serif',flexShrink:1},
 homePaper:{padding:8,gap:4},
 summaryHeading:{flexDirection:'row',flexWrap:'wrap',alignItems:'baseline',justifyContent:'space-between',gap:6},
 summaryName:{flex:1,minWidth:140,fontSize:20,includeFontPadding:false},
 summaryLevel:{fontFamily:'serif',fontSize:16,color:C.ink,fontWeight:'700',includeFontPadding:false},
 summary:{flexDirection:'row',flexWrap:'wrap',gap:8},
 summaryIdentity:{flex:2,minWidth:145,gap:2},
 summaryState:{flex:1,minWidth:96,gap:2,borderLeftWidth:StyleSheet.hairlineWidth,borderColor:'#808080',paddingLeft:7},
 summaryText:{fontFamily:'serif',fontSize:14,lineHeight:18,color:C.ink,includeFontPadding:false},
 summaryLegend:{fontFamily:'serif',fontSize:13,lineHeight:17,color:C.muted,includeFontPadding:false},
 inlineHealth:{flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:8,paddingVertical:4},
 inlineHealthBar:{flex:1,minWidth:100},
 homeTitleBand:{backgroundColor:C.black,borderColor:'#747474',paddingVertical:5},
 homeScreenTitle:{fontSize:18,includeFontPadding:false},
 paperHeading:{color:C.ink,fontFamily:'serif',fontSize:17,fontWeight:'700'},
 paperText:{fontFamily:'serif',fontSize:16,color:C.ink,flexShrink:1,lineHeight:22},
 paperNote:{fontFamily:'serif',fontSize:13,color:C.muted,lineHeight:18},
 homeRow:{minHeight:48,flexDirection:'row',alignItems:'center',gap:6,paddingHorizontal:7,paddingVertical:5,borderWidth:1.4,borderColor:C.gold,borderRadius:6,backgroundColor:C.panel},
 homeRowInset:{position:'absolute',top:2,right:2,bottom:2,left:2,borderWidth:StyleSheet.hairlineWidth,borderColor:'#6e6e6e',borderRadius:4},
 homeCopy:{flex:1,minWidth:0,borderLeftWidth:1,borderColor:C.gold,paddingLeft:6,gap:1},
 homeTitle:{fontFamily:'serif',fontSize:15,fontWeight:'700',color:C.cream,includeFontPadding:false},
 homeSubtitle:{fontFamily:'serif',fontSize:14,color:C.cream,lineHeight:18,includeFontPadding:false},
 arrow:{color:C.goldLight,fontSize:22,includeFontPadding:false},
 row:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',borderBottomWidth:StyleSheet.hairlineWidth,borderColor:'#9b9b9b',gap:6,paddingVertical:6},
 rowLabel:{flex:1,minWidth:96,backgroundColor:'#353535',color:C.cream,fontFamily:'serif',fontSize:15,paddingHorizontal:6,paddingVertical:3},
 rowValue:{flex:1,minWidth:110,color:C.ink,fontFamily:'serif',fontSize:16,paddingHorizontal:2},
 darkPanel:{backgroundColor:C.panel,borderWidth:1.4,borderColor:C.gold,borderRadius:6,padding:12,gap:6},
 points:{flexDirection:'row',alignItems:'center',gap:8,flexWrap:'wrap'},
 tabs:{flexDirection:'row',flexWrap:'wrap',gap:4},
 balanceEvidence:{borderTopWidth:StyleSheet.hairlineWidth,borderColor:'#9b9b9b',paddingTop:8,gap:5},
 attributeRow:{paddingVertical:5,borderBottomWidth:StyleSheet.hairlineWidth,borderColor:'#9b9b9b',gap:2},
 attributeHeader:{minHeight:48,flexDirection:'row',alignItems:'center',gap:8,justifyContent:'space-between'},
 attributeName:{fontFamily:'serif',fontSize:17,fontWeight:'600',color:C.ink,flex:1},
 homeReturn:{alignSelf:'center',width:'50%',marginTop:5,backgroundColor:C.panel},
 detailReturn:{alignSelf:'center',width:'94%',marginTop:5,backgroundColor:C.purple}
});
