import React from 'react';
import {Pressable,ScrollView,StyleSheet,Text,View} from 'react-native';
import {TEXT_SIZES,LINE_SPACINGS,READING_THEMES,DEFAULT_PREFS,readingStyle,readingColors} from './player_preferences.mjs';
const label=v=>v[0].toUpperCase()+v.slice(1);
function Choice({text,selected,onPress,disabled=false}){
 return <Pressable accessibilityRole="button" accessibilityState={{selected:!!selected,disabled}} disabled={disabled} onPress={onPress} style={[s.choice,selected&&s.selected,disabled&&s.disabled]}><Text style={s.ink}>{text}</Text></Pressable>;
}
// Passive UI only: parent owns persisted preferences and safe return routing.
// No session, clock, actions, save import or direct storage calls.
export function SettingsPanel({prefs,onChange,onBack,onSavedCharacters,onDevelopmentWorlds,allowDevelopment=false,disabled=false,error=null}){
 const colors=readingColors(prefs),style=readingStyle(prefs);
 const titleContext=typeof onSavedCharacters==='function';
 const showDevelopment=allowDevelopment===true&&typeof onDevelopmentWorlds==='function';
 const row=(title,field,values)=><View style={s.group}><Text accessibilityRole="header" style={s.heading}>{title}</Text><View style={s.row}>{values.map(v=><Choice key={String(v)} text={typeof v==='number'?String(v):v==='justify'?'Justified':label(v)} selected={prefs[field]===v} disabled={disabled} onPress={()=>onChange({[field]:v})}/>)}</View></View>;
 return <ScrollView style={s.page} contentContainerStyle={s.body}>
  <Text accessibilityRole="header" style={s.title}>Settings</Text>
  {row('Text size','textSize',TEXT_SIZES)}
  {row('Alignment','alignment',['left','justify'])}
  {row('Line spacing','spacing',LINE_SPACINGS)}
  {row('Reading background','theme',READING_THEMES)}
  <Text accessibilityRole="header" style={s.heading}>Live reading preview</Text>
  <View style={[s.preview,{backgroundColor:colors.backgroundColor}]}><Text style={[style,{fontFamily:'serif',color:colors.color}]}>You open the door and pause at the threshold. The corridor is quiet. What you decide to do next will shape the hours ahead.</Text></View>
  {error?<Text accessibilityRole="alert" style={s.ink}>{error}</Text>:null}
  <Choice text="Restore defaults" disabled={disabled} onPress={()=>onChange(DEFAULT_PREFS)}/>
  {(titleContext||showDevelopment)&&<Text accessibilityRole="header" style={s.heading}>Game management</Text>}
  {titleContext&&<Choice text="Saved characters" disabled={disabled} onPress={onSavedCharacters}/>}
  {showDevelopment&&<Choice text="Development test worlds" disabled={disabled} onPress={onDevelopmentWorlds}/>}
  <Text style={s.note}>Reading preferences do not advance game time or change world saves.</Text>
  <Choice text={titleContext?'Return to title':'Return to game'} onPress={onBack}/>
  {/* Owner-approved entry only. Cheat effects and persistence are not admitted. */}
  <Pressable accessibilityRole="button" accessibilityLabel="Cheats" accessibilityHint="Not available in this version" accessibilityState={{disabled:true}} disabled={true} style={s.cheatsEntry}>
   <Text style={s.cheatsLabel}>Cheats</Text>
  </Pressable>
 </ScrollView>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:'#111'},body:{padding:20,gap:12},title:{fontSize:26,color:'#eee',fontFamily:'serif',fontWeight:'700'},heading:{fontSize:17,color:'#eee',fontWeight:'600'},group:{gap:6},row:{flexDirection:'row',flexWrap:'wrap',gap:8},choice:{minHeight:48,minWidth:48,borderWidth:1,borderColor:'#777',paddingHorizontal:12,paddingVertical:9,justifyContent:'center',alignItems:'center'},selected:{borderColor:'#eee',backgroundColor:'#333'},disabled:{opacity:.45},ink:{color:'#eee',fontSize:16},note:{color:'#ccc',fontSize:13},preview:{padding:16,borderWidth:1,borderColor:'#777'},cheatsEntry:{alignSelf:'flex-end',minHeight:48,minWidth:48,justifyContent:'center',paddingHorizontal:8},cheatsLabel:{fontSize:12,color:'#aaa'}});
