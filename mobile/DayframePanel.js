import React,{useState} from 'react';
import {Pressable,Text,View,StyleSheet} from 'react-native';
import {projectDayframe,projectDayframeMonth} from './dayframe.mjs';
const months=['January','February','March','April','May','June','July','August','September','October','November','December'];
const weekdays=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
export function DayframePanel({view}){
 const [selection,setSelection]=useState(null);
 const current=projectDayframe(view),month=projectDayframeMonth(view,selection);
 const control=(label,action,disabled=false)=><Pressable accessibilityRole="button" accessibilityState={{disabled}} disabled={disabled} onPress={action} style={[s.button,disabled&&{opacity:.4}]}><Text style={s.action}>{label}</Text></Pressable>;
 if(!current||!month)return <Text style={s.note}>Fictional calendar unavailable.</Text>;
 return <View style={{gap:12}}>
  <Text style={s.heading}>{current.weekday}, {current.date}</Text>
  <Text style={s.note}>{current.time} · fictional time</Text>
  <View style={s.controls}>{control('Previous',()=>setSelection(month.previous),month.previous===null)}<Text accessibilityLiveRegion="polite" style={s.heading}>{months[month.month-1]} {month.year}</Text>{control('Next',()=>setSelection(month.next),month.next===null)}</View>
  <View style={s.week}>{weekdays.map(d=><Text key={d} style={[s.cell,s.note]}>{d}</Text>)}</View>
  {Array.from({length:month.cells.length/7},(_,row)=><View style={s.week} key={row}>{month.cells.slice(row*7,row*7+7).map((d,col)=><View key={col} style={[s.cell,d?.current&&s.today]}>{d&&<Text accessibilityLabel={d.date+(d.current?', current fictional date':'')} style={[s.day,d.current&&s.todayText]}>{d.day}</Text>}</View>)}</View>)}
  {control('Return to today',()=>setSelection(null),selection===null)}
  <Text style={s.note}>Calendar browsing does not advance fictional time. Appointments are not connected.</Text>
 </View>;
}
const s=StyleSheet.create({heading:{fontSize:16,fontWeight:'700',color:'#e6e4ea',textAlign:'center'},note:{fontSize:12,color:'#d4c7e2',textAlign:'center'},controls:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:4},button:{minHeight:48,justifyContent:'center',paddingHorizontal:8},action:{color:'#d4a05b',fontWeight:'600',textAlign:'center'},week:{flexDirection:'row',gap:2},cell:{flex:1,minHeight:32,justifyContent:'center',alignItems:'center'},day:{fontSize:14,color:'#e6e4ea',textAlign:'center'},today:{borderWidth:1,borderColor:'#d4a05b',borderRadius:4},todayText:{fontWeight:'700',color:'#d4a05b'}});
