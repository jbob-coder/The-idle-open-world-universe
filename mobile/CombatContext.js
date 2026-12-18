import React from 'react';
import {StyleSheet,Text,View} from 'react-native';
import {combatContext} from './combat_context.mjs';
// Render within the existing story header, not a second screen or action list.
export function CombatContext({view,busy=false,pending=false,recoveryRequired=false}){
 const c=combatContext(view,{busy,pending,recoveryRequired});
 if(!c)return null;
 return <View style={s.container}>
  <Text accessibilityRole="header" style={s.heading}>Active encounter</Text>
  {c.uncertain?<Text style={s.note}>Current encounter information awaiting session confirmation.</Text>:<>
    <Text style={s.text}>Health: {c.health?c.health.current+' / '+c.health.max:'Unavailable'}</Text>
    {c.health&&<View accessible accessibilityRole="progressbar" accessibilityLabel="Health" accessibilityValue={{min:0,max:c.health.max,now:c.health.current}} style={s.track}><View style={[s.fill,{width:String(c.health.ratio*100)+'%'}]}/></View>}
    {c.injuries===null?<Text style={s.note}>Injury information unavailable.</Text>:c.injuries.length===0?<Text style={s.note}>No active injuries recorded.</Text>:c.injuries.map(i=><Text style={s.text} key={i.injury_id}>{i.site} · {i.severity} · Restrictions: {i.limits.join(', ')}</Text>)}
    <Text style={s.note}>Opponent condition and distance unavailable.</Text>
  </>}
 </View>;
}
const s=StyleSheet.create({container:{gap:6,paddingVertical:10},heading:{fontSize:19,fontFamily:'serif',color:'#eee',fontWeight:'700'},text:{fontSize:16,color:'#eee'},note:{fontSize:13,color:'#ccc'},track:{height:12,backgroundColor:'#333',borderWidth:1,borderColor:'#777',overflow:'hidden'},fill:{height:'100%',backgroundColor:'#bbb'}});
