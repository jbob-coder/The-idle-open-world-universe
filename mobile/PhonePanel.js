import React from 'react';
import {Pressable,ScrollView,StyleSheet,Text,View} from 'react-native';
import {CharacterStatus} from './CharacterPanels';
import {PHONE_APPS,phoneFacts,phoneAvailabilityLabel} from './phone_navigation.mjs';
const C={bg:'#100e15',ink:'#e6e4ea',muted:'#d4c7e2',violet:'#b38be7',amber:'#d4a05b',line:'#493751'};
const symbols={status:'ST',maps:'MAP',whisper:'W',threadline:'T',streethop:'SH',dayframe:'D',pulsewire:'P',chronicle:'C'};
function Button({label,onPress}){return <Pressable accessibilityRole="button" onPress={onPress} style={s.button}><Text style={s.action}>{label}</Text></Pressable>;}
export function PhonePanel({route,dispatch,view,profile,journal}){
 const facts=phoneFacts(view), app=PHONE_APPS.find(a=>a.id===route);
 if(route==='status'||route==='direct-status')return <View style={s.overlay} accessibilityViewIsModal>
  {route==='status'&&<Button label="Back to phone" onPress={()=>dispatch('back')}/>}
  <CharacterStatus view={view} profile={profile} onClose={()=>dispatch('close')}/>
 </View>;
 return <View style={s.overlay} accessibilityViewIsModal>
  <View style={s.header}><Text style={s.small}>{facts.date??'Time unavailable'}</Text><Text style={s.heading}>{route==='home'?'Phone':app?.name??'Phone'}</Text><Text style={s.small}>{facts.location??'Location unavailable'}</Text></View>
  <ScrollView contentContainerStyle={s.body}>
   {route==='home'?<><View style={s.grid}>{PHONE_APPS.map(a=><Pressable key={a.id} accessibilityRole="button" accessibilityLabel={a.name+', '+a.label+', '+phoneAvailabilityLabel(a.availability,a.id,journal)} onPress={()=>dispatch('app',a.id)} style={s.tile}><View style={s.symbol}><Text style={s.symbolText}>{symbols[a.id]}</Text></View><Text style={s.name}>{a.name}</Text><Text style={s.small}>{a.label}</Text>{a.availability!=='ready'&&<Text style={s.pending}>{phoneAvailabilityLabel(a.availability,a.id,journal)}</Text>}</Pressable>)}</View><Text style={s.small}>Development preview · no real device services</Text></>:<>
    <Text style={s.heading}>{app?.label}</Text>
    {route==='maps'?<><Text style={s.name}>Current location</Text><Text style={s.heading}>{facts.location??'Unknown'}</Text><Text style={s.small}>Map geometry and route navigation are not connected to this preview.</Text></>:route==='chronicle'?<>
     {journal?<><Text style={s.name}>{journal.objective.title}</Text>
       <Text style={s.small}>{journal.objective.status==='completed'?'Completed exploration':journal.objective.status==='available'?'Suggested exploration · optional':'Movement currently unavailable'}</Text>
       {journal.objective.instruction&&<Text style={s.small}>Return to story and select: {journal.objective.instruction}</Text>}
       <Text style={s.heading}>Exploration history</Text>
       {journal.entries.length===0?<Text style={s.small}>No completed exploration milestones.</Text>:journal.entries.map(entry=><View key={entry.id} style={{borderTopWidth:StyleSheet.hairlineWidth,borderColor:C.line,paddingVertical:12,gap:4}}><Text style={s.name}>{entry.task}</Text><Text style={s.small}>{entry.at}</Text><Text style={s.small}>Decision: {entry.decision}</Text><Text style={s.small}>{entry.outcome}</Text></View>)}
     </>:<Text style={s.small}>Exploration journal unavailable. Refresh the story.</Text>}
     <Text style={s.small}>Chapter objectives, side quests and deadlines are not active in this preview.</Text>
    </>:<Text style={s.small}>This app is not connected to the world simulation yet. No data or actions are available.</Text>}
    <Button label="Back to phone" onPress={()=>dispatch('back')}/>
   </>}
  </ScrollView>
  <Button label="Back to story" onPress={()=>dispatch('close')}/>
 </View>;
}
const s=StyleSheet.create({overlay:{...StyleSheet.absoluteFillObject,backgroundColor:C.bg,padding:16,zIndex:10},header:{alignItems:'center',gap:4,borderBottomWidth:1,borderColor:C.line,paddingBottom:12},heading:{fontSize:20,color:C.ink,fontWeight:'700',textAlign:'center'},small:{fontSize:12,color:C.muted,textAlign:'center',lineHeight:18},body:{paddingVertical:18,gap:12},grid:{flexDirection:'row',flexWrap:'wrap',justifyContent:'center',gap:8},tile:{width:'30%',minHeight:126,alignItems:'center',paddingVertical:6,gap:4},symbol:{width:48,height:48,borderWidth:1,borderColor:C.violet,borderRadius:12,alignItems:'center',justifyContent:'center'},symbolText:{color:C.violet,fontSize:14,fontWeight:'700'},name:{color:C.ink,fontSize:14,fontWeight:'600',textAlign:'center'},pending:{color:C.amber,fontSize:10,textAlign:'center'},button:{minHeight:48,alignItems:'center',justifyContent:'center',borderTopWidth:StyleSheet.hairlineWidth,borderColor:C.line,padding:8},action:{color:C.amber,fontSize:16,fontWeight:'600',textAlign:'center'}});
