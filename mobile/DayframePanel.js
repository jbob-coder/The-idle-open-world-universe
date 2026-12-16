import React,{useState} from 'react';
import {Pressable,Text,View,StyleSheet} from 'react-native';
import {projectDayframe,projectDayframeMonth} from './dayframe.mjs';
const months=['January','February','March','April','May','June','July','August','September','October','November','December'];
const weekdays=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const activityLabels=Object.freeze([['movement_ms','Movement'],['wait_ms','Waiting'],['rest_ms','Home rest'],['practice_ms','Practice'],['social_ms','Social'],['observation_ms','Observation'],['employment_ms','Job application and agreement'],['work_ms','Work'],['purchase_ms','Purchases'],['awakening_ms','Awakening'],['ability_practice_ms','Ability practice'],['encounter_ms','Encounters']]);
const duration=ms=>Number.isSafeInteger(ms)&&ms>=0?String(ms/1000)+' s':'Unavailable';
function ActivitySummary({activity,date}){
 if(!activity||activity.today?.date!==date)return <Text style={s.note}>Recorded activity unavailable.</Text>;
 return <View style={{gap:6}}>
  <Text accessibilityRole="header" style={s.heading}>Today's recorded activity</Text>
  {activityLabels.map(([key,label])=><Text key={key} style={s.note}>{label}: {duration(activity.today[key])}</Text>)}
  {[['crafting_ms','Crafting'],['medical_ms','Medical treatment']].filter(([key])=>Object.hasOwn(activity.today,key)).map(([key,label])=><Text key={key} style={s.note}>{label}: {duration(activity.today[key])}</Text>)}
  <Text style={s.heading}>Total today: {duration(activity.today.recorded_ms)}</Text>
  <Text accessibilityRole="header" style={s.heading}>Recent activity</Text>
  {activity.recent_days.map(row=><Text key={row.date} style={s.note}>{row.date}: {duration(row.recorded_ms)}</Text>)}
  <Text style={s.note}>Only committed actions are counted. Dayframe records elapsed time, not health or sleep outcomes.</Text>
 </View>;
}
export function DayframePanel({view}){
 const [selection,setSelection]=useState(null);
 const current=projectDayframe(view),month=projectDayframeMonth(view,selection);
 const control=(label,action,disabled=false)=><Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{disabled}} disabled={disabled} onPress={action} style={[s.button,disabled&&s.disabled]}><Text style={s.action}>{label}</Text></Pressable>;
 if(!current||!month)return <Text style={s.note}>Fictional calendar unavailable.</Text>;
 return <View style={{gap:12}}>
  <Text accessibilityRole="header" style={s.heading}>{current.weekday}, {current.date}</Text>
  <Text style={s.note}>{current.time} · fictional time</Text>
  <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={s.heading}>{months[month.month-1]} {month.year}</Text>
  <View style={s.controls}>{control('Previous month',()=>setSelection(month.previous),month.previous===null)}{control('Next month',()=>setSelection(month.next),month.next===null)}{control('Return to today',()=>setSelection(null),month.index===month.today)}</View>
  <View style={s.week}>{weekdays.map(d=><Text key={d} style={[s.cell,s.note]}>{d}</Text>)}</View>
  {Array.from({length:month.cells.length/7},(_,row)=><View style={s.week} key={row}>{month.cells.slice(row*7,row*7+7).map((d,col)=><View key={col} style={[s.cell,d?.current&&s.today]}>{d&&<Text accessibilityLabel={d.date+(d.current?', current fictional date':'')} style={[s.day,d.current&&s.todayText]}>{d.day}</Text>}</View>)}</View>)}
  <ActivitySummary activity={view?.dailyActivity} date={current.date}/>
  <Text style={s.note}>Calendar browsing does not advance fictional time. Appointments are not connected.</Text>
 </View>;
}
const s=StyleSheet.create({heading:{fontSize:18,fontWeight:'700',color:'#e5e5e5',textAlign:'center'},note:{fontSize:14,lineHeight:20,color:'#cecece',textAlign:'center'},controls:{flexDirection:'row',flexWrap:'wrap',justifyContent:'center',gap:8},button:{minHeight:48,minWidth:48,flexGrow:1,flexShrink:1,justifyContent:'center',borderWidth:1,borderColor:'#888',paddingHorizontal:12,paddingVertical:8},disabled:{opacity:.45},action:{color:'#e5e5e5',fontSize:16,fontWeight:'600',textAlign:'center'},week:{flexDirection:'row',gap:2},cell:{flex:1,minHeight:36,justifyContent:'center',alignItems:'center'},day:{fontSize:14,color:'#e5e5e5',textAlign:'center'},today:{borderWidth:1,borderColor:'#d0d0d0'},todayText:{fontWeight:'700',color:'#ffffff'}});
