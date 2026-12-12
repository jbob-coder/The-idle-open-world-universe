import React,{useState} from 'react';
import {Pressable,ScrollView,StyleSheet,Text,TextInput,View} from 'react-native';
import {ACTION_CATEGORIES,catalogRows,filterCatalog,actionTimeLabel} from './scoped_action_catalog.mjs';
export function ActionCatalogPanel({view,selected,onChoose,onBack,disabled=false,notice=null,Control}){
 const [scope,setScope]=useState('current'),[query,setQuery]=useState(''),[category,setCategory]=useState('All'),[categoryOpen,setCategoryOpen]=useState(false);
 const rows=filterCatalog(catalogRows(view),{scope,category,query});
 const button=(label,onPress,{selected=false,disabled=false}={})=><Pressable accessibilityRole="button" accessibilityState={{selected,disabled}} disabled={disabled} onPress={onPress} style={[s.control,selected&&s.selected,disabled&&s.disabled]}><Text style={s.label}>{label}</Text></Pressable>;
 return <View style={s.page}>
  <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>
   <Text accessibilityRole="header" style={s.heading}>Other actions</Text>
   <Text style={s.note}>Current location: {view?.location??'Unavailable'}</Text>
   {button('Current area',()=>setScope('current'),{selected:scope==='current'})}
   {button('Other areas / remote',()=>setScope('other'),{selected:scope==='other'})}
   <TextInput accessibilityLabel="Search available actions" placeholder="Search actions" placeholderTextColor="#bbb" value={query} onChangeText={setQuery} style={s.search} maxLength={120}/>
   <Pressable accessibilityRole="button" accessibilityState={{expanded:categoryOpen}} onPress={()=>setCategoryOpen(v=>!v)} style={s.control}><Text style={s.label}>Category: {category}</Text></Pressable>
   {categoryOpen&&ACTION_CATEGORIES.map(group=><React.Fragment key={group}>{button(group,()=>{setCategory(group);setCategoryOpen(false);},{selected:group===category})}</React.Fragment>)}
   <Text style={s.note}>Only current authorized actions are listed. Selection returns to the story; Continue commits the action.</Text>
   {!rows.length&&<Text style={s.note}>No available actions match these filters.</Text>}
   {rows.map(c=><View key={c.id}><Control label={(selected===c.id?'Selected: ':'')+c.label} story selected={selected===c.id} disabled={disabled} onPress={()=>onChoose(c.id)}/><Text style={s.note}>{actionTimeLabel(c)}</Text>{c.consequence&&<Text style={s.note}>{c.consequence}</Text>}</View>)}
   {!!notice&&<Text accessibilityRole="alert" style={s.note}>{notice}</Text>}
  </ScrollView>
  {button('Back to story',onBack)}
 </View>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:'#111',paddingHorizontal:12},content:{paddingVertical:12,gap:6},heading:{fontSize:22,color:'#eee',fontWeight:'700'},note:{fontSize:14,color:'#ccc',paddingVertical:5},label:{fontSize:17,color:'#eee',textAlign:'center',flexShrink:1},control:{minHeight:52,borderWidth:1,borderColor:'#777',padding:10,justifyContent:'center',marginVertical:2},selected:{backgroundColor:'#333',borderColor:'#ddd'},disabled:{opacity:.4},search:{minHeight:48,borderWidth:1,borderColor:'#777',padding:10,color:'#eee',fontSize:16}});
