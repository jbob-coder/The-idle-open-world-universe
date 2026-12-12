import React,{useState} from 'react';
import {ScrollView,Text,TextInput,View,StyleSheet} from 'react-native';
import {ACTION_CATEGORIES,filterCatalog,catalogChoices} from './scoped_action_catalog.mjs';
// Passive UI. Selection and closure belong to App; Continue remains sole commit.
export function ScopedActionCatalog({choices,location,selected,disabled,onSelect,onBack,Control}){
 const [scope,setScope]=useState('current'),[category,setCategory]=useState('All'),[query,setQuery]=useState(''),[categoriesOpen,setCategoriesOpen]=useState(false);
 const rows=filterCatalog(choices,scope,category,query),current=catalogChoices(choices).find(c=>c.id===selected);
 return <ScrollView style={s.page} contentContainerStyle={s.body} keyboardShouldPersistTaps="handled">
  <Text accessibilityRole="header" style={s.heading}>Other actions</Text>
  <Text style={s.text}>Current location: {location??'Location unavailable'}</Text>
  <View style={s.scopes}>
   <View style={s.half}><Control label="Current area" selected={scope==='current'} onPress={()=>{setScope('current');setCategory('All');setCategoriesOpen(false);}}/></View>
   <View style={s.half}><Control label="Other areas" selected={scope==='other'} onPress={()=>{setScope('other');setCategory('All');setCategoriesOpen(false);}}/></View>
  </View>
  <TextInput accessibilityLabel="Search available actions" placeholder="Search actions" placeholderTextColor="#aaa" style={s.input} value={query} onChangeText={setQuery} maxLength={128}/>
  <Control label={'Category: '+category} onPress={()=>setCategoriesOpen(v=>!v)}/>
  {categoriesOpen&&ACTION_CATEGORIES.map(c=><Control key={c} label={c} selected={category===c} onPress={()=>{setCategory(c);setCategoriesOpen(false);}}/>)}
  {scope==='other'&&<Text style={s.note}>Only available route actions are listed. Use Journal for existing remote messages.</Text>}
  {current&&<Text style={s.note}>Selected: {current.label}</Text>}
  {!rows.length&&<Text style={s.note}>No available actions match this filter.</Text>}
  {rows.map(c=><View key={c.id}><Control label={c.label} story selected={selected===c.id} disabled={disabled} onPress={()=>onSelect(c.id)}/><Text style={s.note}>Time estimate: not supplied separately by the current session.{c.consequence?' '+c.consequence:''}</Text></View>)}
  <Control label="Return to game" onPress={onBack}/>
 </ScrollView>;
}
const s=StyleSheet.create({page:{flex:1,width:'100%'},body:{padding:16,gap:8},heading:{fontFamily:'serif',fontSize:22,color:'#eee',fontWeight:'700'},text:{color:'#eee',fontSize:16},note:{color:'#ccc',fontSize:13},scopes:{flexDirection:'row',gap:8},half:{flex:1},input:{color:'#eee',borderWidth:1,borderColor:'#777',minHeight:48,padding:10,fontSize:16}});
