import React,{useEffect,useRef,useState} from 'react';
import {createStatusUiMemory,statusScrollKey,rememberStatusGroup,readStatusGroup,rememberStatusOffset,readStatusOffset,restoredStatusOffset} from './status_ui_memory.mjs';
import {Pressable,ScrollView,StyleSheet,Text,View,useWindowDimensions} from 'react-native';
import {projectApprovedStatus,boundedProgress,characterProgress,coreStatTiles,coreStatTarget} from './approved_status_model.mjs';
import {formatMinor} from './player_preferences.mjs';
import {OwnedInventoryPanel} from './OwnedInventoryPanel';
import {selectM2AbilityPageReview} from '../tools/m2_ability_status_presentation.mjs';
import {statusRouteParts,STATUS_PAGES} from './approved_status_routes.mjs';
import {disciplines} from './character_draft.mjs';
import {validateAgeFreeProfile} from './age_free_profile_candidate.mjs';
import {validatePreviewProfile} from './character_draft.mjs';

const unknown='Unavailable';
const display=v=>v===null||v===undefined?unknown:String(v);
const number=v=>Number.isSafeInteger(v)&&v>=0?String(v):unknown;
const seconds=v=>Number.isSafeInteger(v)&&v>=0?String(v/1000)+' s':unknown;

function Button({label,onPress,disabled=false,selected=false,style=null}){return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{disabled,selected}} disabled={disabled} onPress={onPress} style={({pressed})=>[s.button,selected&&s.selected,style,disabled&&s.disabled,pressed&&!disabled&&s.pressed]}><Text style={s.buttonText}>{label}</Text></Pressable>;}
function Paper({children,style}){return <View style={[s.paper,style]}>{children}</View>;}
function Row({label,value}){return <View style={s.row}><Text style={s.rowLabel}>{label}</Text><Text style={s.rowValue}>{display(value)}</Text></View>;}
const progressText=p=>p?p.current+' / '+p.max+' · '+p.percent+'%':'Unavailable';
function Progress({label,progress,small=false}){
 return <View style={{gap:4}}><View style={s.progressLine}><Text style={small?s.smallLabel:s.progressLabel}>{label}</Text><Text style={small?s.smallValue:s.progressValue}>{progressText(progress)}</Text></View>
 <View accessible accessibilityRole={progress?'progressbar':undefined} accessibilityLabel={label+': '+progressText(progress)} accessibilityValue={progress?{min:0,max:progress.max,now:progress.current,text:progressText(progress)}:undefined} style={[s.track,small&&s.smallTrack]}>{progress&&<View style={[s.fill,{width:String(progress.ratio*100)+'%'}]}/>}</View></View>;
}
function Identity({data}){return <View style={s.identity}><View style={s.summaryHeading}><Text accessibilityRole="header" style={s.name}>{display(data.name)}</Text><Text style={s.summaryLevel}>Level {display(data.level)}</Text></View>{characterProgress(data).map(x=><Progress key={x.label} label={x.label} progress={x.progress}/>)}</View>;}
function Home({data,openDetail,openCore}){
 const {width,fontScale}=useWindowDimensions(),single=width<300||fontScale>1.45;
 return <><Text accessibilityRole="header" style={s.heading}>Core stats</Text><View style={s.coreGrid}>{coreStatTiles(data).map(a=><Pressable key={a.id} accessibilityRole="button" accessibilityLabel={a.name+', '+progressText(a.progress)+', open Attributes'} onPress={()=>openCore(a.id)} style={[s.coreTile,single&&{flexBasis:'100%'}]}><Progress label={a.name} progress={a.progress} small/></Pressable>)}</View>
 <Text accessibilityRole="header" style={s.heading}>Character details</Text>{STATUS_PAGES.map(p=><Pressable key={p.id} accessibilityRole="button" accessibilityLabel={p.label} onPress={()=>openDetail(p.id)} style={({pressed})=>[s.homeRow,pressed&&s.pressed]}><View style={s.homeCopy}><Text style={s.homeTitle}>{p.label}</Text><Text style={s.homeSubtitle}>{p.description}</Text></View><Text accessible={false} style={s.arrow}>›</Text></Pressable>)}</>;
}
function Character({data}){return <><Paper><Text accessibilityRole="header" style={s.name}>{display(data.name)}</Text>{[['Alias',data.alias],['Species',data.species],['Background',data.background],['Occupation',data.occupation],['Affiliation',data.affiliation],['Title',data.title],['Declared path',data.declaredPath],['Alignment',data.alignment]].map(([label,value])=><Row key={label} label={label} value={value}/>)}<Text style={s.paperText}>Condition: {display(data.condition)}</Text></Paper><View style={s.darkPanel}><Text style={s.homeTitle}>INJURIES</Text>{data.injuries===null?<Text style={s.homeSubtitle}>Injury information unavailable.</Text>:data.injuries.length===0?<Text style={s.homeSubtitle}>No active recorded injuries.</Text>:data.injuries.map(i=><View key={i.injury_id} style={{gap:4,paddingVertical:6}}><Text style={s.homeSubtitle}>{i.site.replace(/[-_]/g,' ')} — {i.severity}</Text><Text style={s.homeSubtitle}>Restricted functions: {i.limits.map(l=>l.replace(/[-_]/g,' ')).join(', ')}</Text></View>)}</View><View style={s.darkPanel}><Text style={s.homeTitle}>STATUS EFFECTS</Text><Text style={s.homeSubtitle}>Status effect information unavailable.</Text></View></>;}
const practiceDuration=ms=>ms%60000===0?String(ms/60000)+' min':String(ms/1000)+' s';
function BalanceEvidence({evidence,connected}){
 return <View style={s.balanceEvidence}><Text style={s.paperHeading}>Recorded Balance practice</Text>{evidence?<><Row label="Completed sessions" value={evidence.sessions}/><Row label="Total practice" value={practiceDuration(evidence.totalMs)}/><Row label="Today" value={practiceDuration(evidence.todayMs)}/><Row label="Foundation course" value={evidence.foundationSessions+' / '+evidence.foundationRequired}/><Row label="Controlled sessions" value={evidence.controlSessions}/>{evidence.course&&<><Row label="Foundation status" value={evidence.course.foundationComplete?'Complete':'In progress'}/>{evidence.course.foundationComplete&&<Row label="Controlled practice spacing" value={evidence.course.remainingMs===0?'Elapsed':practiceDuration(evidence.course.remainingMs)+' remaining'}/>}<Row label="Current next course action" value={evidence.course.nextAction??'Not currently available'}/>{evidence.course.nextAction&&<Text style={s.paperNote}>Close Character and select this action from the available actions. Continue confirms it.</Text>}</>}</>:<Text style={s.paperText}>Verified practice history unavailable.</Text>}<Text style={s.paperNote}>{connected?'Recorded practice is separate from the qualifying sessions toward your next Balance increase.':'Recorded practice only. Attribute growth and training toward the next increase are not connected.'}</Text></View>;
}
function Attributes({data,group,setGroup,expanded,setExpanded}){
 return <><Text style={s.paperNote}>Attribute percentage = current value / 20, not probability of success.</Text><View style={s.tabs}>{['Physical','Mental','Social'].map(g=><Button key={g} label={g+' ('+data.attributes.filter(a=>a.group===g).length+')'} selected={group===g} onPress={()=>{setGroup(g);setExpanded(null);}} style={{flexGrow:1}}/>)}</View><Paper><Text style={s.paperNote}>{data.attributes.length===15?'1–20 natural scale · 20 natural maximum. Attribute progression is not connected.':'0–20 natural scale · 7–9 ordinary range (8 reference) · 20 natural maximum. Individual values vary; training is separate.'}</Text>{data.attributes.filter(a=>a.group===group).map(a=>{const progress=boundedProgress(a.value,20),open=expanded===a.id;return <View key={a.id} style={[s.attributeRow,open&&s.expanded]}><Pressable accessibilityRole="button" accessibilityLabel={a.name+', '+progressText(progress)} accessibilityState={{expanded:open}} onPress={()=>setExpanded(open?null:a.id)} style={s.attributeHeader}><View style={{flex:1,minWidth:0}}><Progress label={a.name} progress={progress} small/></View><Text accessible={false} style={s.arrow}>{open?'⌃':'⌄'}</Text></Pressable>{open&&<><Text style={s.paperText}>{a.description}</Text><Row label="Current value" value={progress?.current??null}/><Row label="Maximum" value={20}/>{data.attributes.length!==15&&<Row label="Training toward next increase" value={a.training}/>} {a.id==='balance'&&<BalanceEvidence evidence={data.balanceEvidence} connected={data.attributes.length!==15&&a.value!==null}/>}</>}</View>;})}</Paper><Text style={s.paperNote}>Live allocation is not connected.</Text></>;
}
function FinanceHistory({report}){
 if(!report)return <Text style={s.paperNote}>Verified employment and purchase history unavailable.</Text>;
 const money=n=>n===null?null:formatMinor(n)+' CR';
 return <><Text style={s.paperHeading}>Recorded employment and finances</Text>
 <Row label="Last recorded job event" value={report.last_job_event==='job_resigned'?'Resigned':report.last_job_event==='job_accepted'?'Offer accepted':report.last_job_event==='job_offer'?'Offer received':'No recorded offer'}/>
 <Row label="Recorded hourly rate" value={report.rate_minor_per_hour===null?null:money(report.rate_minor_per_hour)+'/hour'}/>
 <Row label="Completed work actions" value={report.work_actions}/><Row label="Wages earned" value={money(report.earned_minor)}/><Row label="Wages paid" value={money(report.paid_minor)}/><Row label={report.last_job_event==='job_resigned'?'Unpaid wages at resignation':'Payable at last work'} value={money(report.last_reported_payable_minor)}/>
 <Row label="Clean credits spent" value={money(report.clean_spent_minor)}/><Row label="Dirty credits spent" value={money(report.dirty_spent_minor)}/>
 <Text style={s.paperHeading}>Recorded purchases</Text>{report.purchases.length===0?<Text style={s.paperText}>No recorded purchases.</Text>:report.purchases.map(p=><Row key={p.item_id} label={p.item_id==='ECO-SUPPLY'?'Supply item':p.item_id} value={p.quantity+' purchased / '+money(p.spent_minor)}/>)}
 <Text style={s.paperNote}>History only. Purchases do not establish current inventory or active employment.</Text></>;
}
function Interim({page,data,view,profile,busy,pending}){const p=validateAgeFreeProfile(profile)||validatePreviewProfile(profile)?profile:null;const a=view?.activity,practice=view?.practice;return <Paper>{page==='development'?<><Row label="Level" value={data.level}/><Row label="General experience" value={null}/><Row label="Available attribute points" value={data.availablePoints}/>{a&&<><Text style={s.paperHeading}>Recorded player activity</Text>{[['Committed actions',number(a.actions)],['Recorded world time',seconds(a.elapsed_ms)],['Walking action time',seconds(a.movement_ms)],['Distance walked',Number.isSafeInteger(a.walked_mm)&&a.walked_mm>=0?String(a.walked_mm/1000)+' m':unknown],['Waiting / rest time',seconds(a.wait_ms)],['Of which: home rest',seconds(a.rest_ms)],['Other action time',seconds(a.other_ms)],['Of which: work (elapsed)',seconds(a.work_elapsed_ms)],['Completed walking legs',number(a.arrivals)],['Observations',number(a.observations)],['Accepted conversations',number(a.accepted_conversations)],['Outgoing messages',number(a.messages_sent)],['Balance practice sessions',number(a.balance_sessions)],['Foundation milestone',Number.isSafeInteger(a.balance_foundation_sessions)?String(a.balance_foundation_sessions)+' / 3':unknown],['Controlled practice sessions',number(a.balance_control_sessions)],['Time until repeat controlled practice',seconds(a.control_spacing_remaining_ms)],['Balance practice time',seconds(a.balance_practice_ms)]].map(([label,value])=><Row key={label} label={label} value={value}/>)}</>}{practice&&<><Text style={s.paperHeading}>Balance practice history</Text><Row label="Today" value={seconds(practice.today_ms)}/><Row label="Last seven fictional days" value={seconds(practice.last_seven_days_ms)}/><Row label="Days with recorded practice" value={number(practice.distinct_days)}/><Row label="Last practice date" value={practice.last_practice_date??null}/></>}</>:page==='field-mastery'?<><Text style={s.paperText}>Learned skills unavailable. Saved creation choices are not earned proficiency.</Text>{p&&disciplines.flatMap(([title,attrs],i)=>attrs.flatMap((label,j)=>p.allocation[i+':'+j]?[<Row key={i+':'+j} label={label+' (creation selection)'} value={p.allocation[i+':'+j]}/>]:[]))}</>:page==='finances'?<><Row label="Clean credits" value={data.clean}/><Row label="Dirty credits" value={data.dirty}/><Row label="Employment" value={data.occupation}/><FinanceHistory report={view?.financeHistory}/></>:page==='inventory'?<><OwnedInventoryPanel view={view} busy={busy} pending={pending} Row={Row} styles={s}/><Row label="Equipment" value={null}/></>:page==='public-standing'?<><Row label="Alignment" value={data.alignment}/><Row label="Hero rank" value={null}/><Row label="Public reputation" value={null}/><Row label="Recognition" value={null}/><Row label="Affiliation" value={data.affiliation}/></>:<><Text style={s.paperText}>Owned ability and technique information unavailable. No awakening state is assumed.</Text><Row label="Evolution" value={null}/></>}</Paper>;}
function AbilityPage({data}){
 return <Paper><Text accessibilityRole="header" style={s.paperHeading}>{data.title}</Text><Text style={s.paperNote}>Review-only ability information. Mastery calibration is provisional.</Text>
 {data.potential!==null&&<><Row label="Fixed potential" value={data.potential}/><Row label="Core mastery (full-credit minutes)" value={data.mastery}/></>}
 {data.rows.map(t=><View key={t.id} style={s.attributeRow}><Text accessibilityRole="header" style={s.paperHeading}>{t.title}</Text><Row label="Technique" value={t.status}/><Text style={s.paperText}>{t.effect}</Text><Row label="Technique mastery (full-credit minutes)" value={t.mastery}/>{t.requirements.map((r,i)=><Text key={i} style={s.paperNote}>{r}</Text>)}</View>)}<Row label="Evolution" value={null}/></Paper>;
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
 useEffect(()=>{if(page==='home')setExpanded(null);},[page]);
 const openDetail=id=>{setExpanded(null);dispatch('status-detail',id);};
 const openCore=id=>{const target=coreStatTarget(id);if(!target)return;setGroup(target.group);setExpanded(target.expanded);rememberStatusOffset(memory,statusScrollKey('attributes',target.group),0);dispatch('status-detail',target.page);};
 const positionKey=statusScrollKey(page,group);
 const heading=STATUS_PAGES.find(x=>x.id===page)?.label??'Character';
 return <View style={s.root}><View style={s.header}><Text accessibilityRole="header" style={s.heading}>CHARACTER</Text><Button label="Close" onPress={()=>dispatch('close')}/></View><StatusScroll key={positionKey} memory={memory} positionKey={positionKey}><Identity data={data}/>{page!=='home'&&<View style={s.detailHeading}><Button label="Back" onPress={()=>{setExpanded(null);dispatch('back');}}/><Text accessibilityRole="header" style={s.heading}>{heading}</Text></View>}{page==='home'?<Home data={data} openDetail={openDetail} openCore={openCore}/>:page==='character'?<Character data={data}/>:page==='attributes'?<Attributes data={data} group={group} setGroup={setGroup} expanded={expanded} setExpanded={setExpanded}/>:abilityPage?<AbilityPage data={abilityPage}/>:<Interim page={page} data={data} view={view} profile={profile} busy={busy} pending={pending}/>}</StatusScroll></View>;
}
const s=StyleSheet.create({
 root:{flex:1,backgroundColor:'#111111'},
 header:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',paddingHorizontal:12,paddingVertical:4,gap:8,borderBottomWidth:StyleSheet.hairlineWidth,borderColor:'#555555'},
 content:{width:'100%',maxWidth:540,alignSelf:'center',padding:12,paddingBottom:20,gap:12},
 heading:{color:'#eeeeee',fontSize:18,fontWeight:'700',flexShrink:1},
 identity:{gap:12},summaryHeading:{flexDirection:'row',flexWrap:'wrap',alignItems:'baseline',justifyContent:'space-between',gap:6},
 name:{color:'#eeeeee',fontSize:24,fontWeight:'700',flexShrink:1},
 summaryLevel:{color:'#cccccc',fontSize:16,flexShrink:1},
 progressLine:{flexDirection:'row',justifyContent:'space-between',alignItems:'baseline',flexWrap:'wrap',gap:4},
 progressLabel:{color:'#eeeeee',fontSize:15,flexShrink:1},progressValue:{color:'#cccccc',fontSize:14,flexShrink:1},
 smallLabel:{color:'#eeeeee',fontSize:14,flexShrink:1},smallValue:{color:'#cccccc',fontSize:14,flexShrink:1},
 track:{height:6,backgroundColor:'#333333',overflow:'hidden'},smallTrack:{height:4},fill:{height:'100%',backgroundColor:'#cccccc'},
 coreGrid:{flexDirection:'row',flexWrap:'wrap',gap:12},coreTile:{flexBasis:'46%',flexGrow:1,minWidth:112,minHeight:52,justifyContent:'center',gap:4,paddingVertical:8,borderBottomWidth:StyleSheet.hairlineWidth,borderColor:'#555555'},
 button:{minHeight:48,minWidth:48,borderWidth:1,borderColor:'#777777',paddingHorizontal:12,paddingVertical:8,justifyContent:'center',alignItems:'center'},
 buttonText:{color:'#eeeeee',fontSize:16,textAlign:'center',flexShrink:1},selected:{backgroundColor:'#333333',borderColor:'#cccccc'},disabled:{opacity:.48},pressed:{opacity:.75},
 detailHeading:{flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:12},
 paper:{gap:8,paddingVertical:6},paperHeading:{color:'#eeeeee',fontSize:17,fontWeight:'700'},paperText:{fontSize:16,color:'#eeeeee',flexShrink:1,lineHeight:22},paperNote:{fontSize:14,color:'#bbbbbb',lineHeight:20},
 homeRow:{minHeight:52,flexDirection:'row',alignItems:'center',gap:8,paddingVertical:8,borderBottomWidth:StyleSheet.hairlineWidth,borderColor:'#555555'},
 homeCopy:{flex:1,minWidth:0,gap:3},homeTitle:{fontSize:16,fontWeight:'600',color:'#eeeeee'},homeSubtitle:{fontSize:14,color:'#bbbbbb',lineHeight:20},arrow:{color:'#999999',fontSize:20},
 row:{flexDirection:'row',flexWrap:'wrap',alignItems:'baseline',justifyContent:'space-between',borderBottomWidth:StyleSheet.hairlineWidth,borderColor:'#555555',gap:6,paddingVertical:8},rowLabel:{flex:1,minWidth:96,color:'#bbbbbb',fontSize:15},rowValue:{flex:1,minWidth:90,color:'#eeeeee',fontSize:16},
 darkPanel:{gap:8,paddingVertical:8},tabs:{flexDirection:'row',flexWrap:'wrap',gap:8},balanceEvidence:{borderTopWidth:StyleSheet.hairlineWidth,borderColor:'#555555',paddingTop:8,gap:5},
 attributeRow:{paddingVertical:6,borderBottomWidth:StyleSheet.hairlineWidth,borderColor:'#555555',gap:6},attributeHeader:{minHeight:52,flexDirection:'row',alignItems:'center',gap:8},expanded:{backgroundColor:'#202020',padding:8}
});
