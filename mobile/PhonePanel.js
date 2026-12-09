import React,{useState} from 'react';
import {Image,Pressable,ScrollView,StyleSheet,Text,View} from 'react-native';
import {projectDayframe} from './dayframe.mjs';
import {projectWhisperHistory} from './whisper_history.mjs';
import {DayframePanel} from './DayframePanel';
import {chronicleAction} from './chronicle_actions.mjs';
import {contactAction} from './contact_actions.mjs';
import {projectStreetHop} from './streethop.mjs';
import {ApprovedMapPanel} from './ApprovedMapPanel';
import {CharacterStatus} from './CharacterPanels';
import {PHONE_APPS,phoneFacts,phoneAvailabilityLabel} from './phone_navigation.mjs';
const C={bg:'#100e15',ink:'#e6e4ea',muted:'#d4c7e2',violet:'#b38be7',amber:'#d4a05b',line:'#493751'};
const icons=Object.freeze({
 status:require('./assets/ui/phone/status.webp'),
 maps:require('./assets/ui/phone/maps.webp'),
 whisper:require('./assets/ui/phone/whisper.webp'),
 threadline:require('./assets/ui/phone/threadline.webp'),
 streethop:require('./assets/ui/phone/streethop.webp'),
 dayframe:require('./assets/ui/phone/dayframe.webp'),
 pulsewire:require('./assets/ui/phone/pulsewire.webp'),
 chronicle:require('./assets/ui/phone/chronicle.webp')
});
function Button({label,onPress}){return <Pressable accessibilityRole="button" onPress={onPress} style={s.button}><Text style={s.action}>{label}</Text></Pressable>;}
function WhisperPanel({whisper,busy,pending,notice,onSend,onRecover}){
 const [selected,setSelected]=useState(null);
 const choices=whisper?.choices??[],choice=choices.find(c=>c.id===selected),history=projectWhisperHistory(whisper?.history);
 return <View style={{gap:12}}>
  {!whisper?<Text style={s.small}>Message history unavailable.</Text>:<>
   <Text style={s.heading}>Outgoing history</Text>
   {history===null?<Text style={s.small}>Committed message history could not be verified.</Text>:history.length?history.map(m=><View key={m.id} style={{borderBottomWidth:StyleSheet.hairlineWidth,borderColor:C.line,padding:8,gap:4}}><Text style={s.name}>To {m.to}</Text><Text style={s.name}>{m.text}</Text><Text style={s.small}>{m.timestamp} · fictional time</Text><Text style={s.small}>Sent · No delivery or reply recorded</Text></View>):<Text style={s.small}>No messages sent.</Text>}
   {!whisper.active?<Text style={s.small}>No active contact permission. Existing history is retained.</Text>:<><Text style={s.heading}>Prepared messages</Text>
   {choices.length?choices.map(c=><Pressable key={c.id} accessibilityRole="button" accessibilityState={{selected:c.id===selected,disabled:!!(busy||pending)}} disabled={!!(busy||pending)} onPress={()=>setSelected(c.id)} style={[s.button,c.id===selected&&{borderWidth:1,borderColor:C.violet}]}><Text style={s.name}>{c.label}</Text></Pressable>):<Text style={s.small}>No new prepared messages are available.</Text>}
   {!pending&&<Pressable accessibilityRole="button" accessibilityState={{disabled:!choice||!!busy}} disabled={!choice||!!busy} onPress={()=>{setSelected(null);onSend(choice.id);}} style={[s.button,(!choice||busy)&&{opacity:0.45}]}><Text style={s.action}>Send</Text></Pressable>}</>}
  </>}
  {pending&&<Pressable accessibilityRole="button" disabled={!!busy} onPress={onRecover} style={s.button}><Text style={s.action}>Recover pending action</Text></Pressable>}
  {!!notice&&<Text accessibilityRole="alert" style={s.small}>{notice}</Text>}
  <Text style={s.small}>Delivery and autonomous replies are not connected. Reading or selecting a message does not advance time.</Text>
 </View>;
}
function StreetHopPanel({movement,busy,pending,notice,onReturn,onRecover}){
 return <View style={{gap:12}}>
  {movement?<><Text style={s.name}>{movement.location}</Text>
   {movement.remaining_mm!==null&&<Text style={s.small}>Remaining walking distance: {movement.remaining_mm/1000} m</Text>}
   <Text style={s.heading}>Walking options</Text>
   {movement.actions.length?movement.actions.map((label,i)=><Text key={i} style={s.name}>{label}</Text>):<Text style={s.small}>No movement currently available.</Text>}
  </>:<Text style={s.small}>Current movement information unavailable.</Text>}
  {pending&&<Pressable accessibilityRole="button" disabled={!!busy} onPress={onRecover} style={s.button}><Text style={s.action}>Recover pending action</Text></Pressable>}
  {!!notice&&<Text accessibilityRole="alert" style={s.small}>{notice}</Text>}
  <Button label="Return to story" onPress={onReturn}/>
  <Text style={s.small}>Walking information only. Choose and confirm movement in the story. Vehicle transport, bookings and fares are not connected.</Text>
 </View>;
}
// Whisper and StreetHop already own their recovery controls. All other routes
// use one shared surface, including the direct status overlay.
const usesSharedRecovery=route=>route!=='whisper'&&route!=='streethop';
function PhoneRecovery({pending,busy,notice,onRecover}){
 if(!pending&&!notice)return null;
 const disabled=!!busy||typeof onRecover!=='function';
 return <View style={{gap:4}}>
  {pending&&<Pressable accessibilityRole="button" accessibilityState={{disabled}} disabled={disabled} onPress={onRecover} style={[s.button,disabled&&{opacity:.45}]}><Text style={s.action}>Recover pending action</Text></Pressable>}
  {!!notice&&<Text accessibilityRole="alert" style={s.small}>{notice}</Text>}
 </View>;
}
export function PhonePanel({route,dispatch,view,profile,journal,map,contacts,whisper,busy,pending,notice,onSend,onRecover,onCompleteProfile,onChooseObjective,onChooseContact}){
 const permissionAction=contactAction({view,contacts,busy,pending});
 const objectiveState={view,journal,busy,pending},explorationAction=chronicleAction(objectiveState,'exploration'),observationAction=chronicleAction(objectiveState,'observation');
 const facts=phoneFacts(view), calendar=projectDayframe(view), movement=projectStreetHop(view,map), app=PHONE_APPS.find(a=>a.id===route);
 if(route==='status'||route==='direct-status')return <View style={s.overlay} accessibilityViewIsModal>
  {route==='status'&&<Button label="Back to phone" onPress={()=>dispatch('back')}/>}
  <PhoneRecovery pending={pending} busy={busy} notice={notice} onRecover={onRecover}/>
  <CharacterStatus view={view} profile={profile} onCompleteProfile={busy||pending?null:onCompleteProfile} onClose={()=>dispatch('close')}/>
 </View>;
 return <View style={s.overlay} accessibilityViewIsModal>
  <View style={s.header}><Text style={s.small}>{facts.date??'Time unavailable'}</Text><Text style={s.heading}>{route==='home'?'Phone':app?.name??'Phone'}</Text><Text style={s.small}>{facts.location??'Location unavailable'}</Text></View>
  {usesSharedRecovery(route)&&<PhoneRecovery pending={pending} busy={busy} notice={notice} onRecover={onRecover}/>}
  <ScrollView contentContainerStyle={s.body}>
   {route==='home'?<><View style={s.grid}>{PHONE_APPS.map(a=><Pressable key={a.id} accessibilityRole="button" accessibilityLabel={a.name+', '+a.label+', '+phoneAvailabilityLabel(a.availability,a.id,!!journal,!!map,!!calendar,Array.isArray(contacts),!!whisper,!!movement)} onPress={()=>dispatch('app',a.id)} style={({pressed})=>[s.tile,pressed&&s.tilePressed]}><Image source={icons[a.id]} resizeMode="contain" accessible={false} importantForAccessibility="no" style={s.symbol}/><Text style={s.name}>{a.name}</Text><Text style={s.small}>{a.label}</Text>{a.availability!=='ready'&&<Text style={s.pending}>{phoneAvailabilityLabel(a.availability,a.id,!!journal,!!map,!!calendar,Array.isArray(contacts),!!whisper,!!movement)}</Text>}</Pressable>)}</View><Text style={s.small}>Development preview · no real device services</Text></>:<>
    <Text style={s.heading}>{app?.label}</Text>
    {route==='maps'?<><ApprovedMapPanel map={map}/><Text style={s.name}>Current location</Text><Text style={s.heading}>{facts.location??'Unknown'}</Text>{map?<><Text style={s.heading}>Explored locations</Text>{map.locations.map(p=><Text key={p.id} style={s.name}>{p.label}{p.current?' · You are here':''}</Text>)}{map.remaining_mm!==null&&<Text style={s.small}>Remaining distance: {map.remaining_mm/1000} m</Text>}<Text style={s.heading}>Previously traversed routes</Text>{map.routes.length===0?<Text style={s.small}>No completed routes.</Text>:map.routes.map(r=><Text key={r.id} style={s.small}>{map.locations.find(p=>p.id===r.from)?.label} — {map.locations.find(p=>p.id===r.to)?.label}</Text>)}<Text style={s.heading}>Available movement</Text>{map.movement.length?map.movement.map((label,i)=><Text key={i} style={s.small}>{label}</Text>):<Text style={s.small}>No movement currently available.</Text>}<Text style={s.small}>Return to the story to choose an action. Previously traversed routes may not be accessible now.</Text></>:<Text style={s.small}>Exploration history unavailable.</Text>}<Text style={s.small}>Exploration history uses committed game locations. Registered building markers are approximate; geographic route geometry is not connected.</Text></>:route==='whisper'?<WhisperPanel whisper={whisper} busy={busy} pending={pending} notice={notice} onSend={onSend} onRecover={onRecover}/>:route==='threadline'?<>{Array.isArray(contacts)?<>{contacts.length?contacts.map(c=><View key={c.id}><Text style={s.name}>{c.name}</Text><Text style={s.small}>Contact permission granted</Text></View>):<Text style={s.small}>No active contact permissions recorded.</Text>}{permissionAction&&<><Button label={permissionAction.label} onPress={()=>onChooseContact(permissionAction.id)}/>{permissionAction.consequence&&<Text style={s.small}>{permissionAction.consequence}</Text>}</>}<Text style={s.small}>{permissionAction?'Select to return to the story, then press Continue.':'No contact permission change currently available.'} Open Whisper for prepared outgoing messages.</Text>{whisper&&<Button label="Open Whisper" onPress={()=>{dispatch('back');dispatch('app','whisper');}}/>}</>:<Text style={s.small}>Contacts unavailable.</Text>}</>:route==='streethop'?<StreetHopPanel movement={movement} busy={busy} pending={pending} notice={notice} onReturn={()=>dispatch('close')} onRecover={onRecover}/>:route==='dayframe'?<DayframePanel view={view}/>:route==='chronicle'&&journal?<><Text style={s.name}>{journal.objective.title}</Text><Text style={s.small}>{journal.objective.status==='completed'?'Completed':journal.objective.status==='available'?'Suggested objective · optional':'No movement currently available'}</Text>{journal.objective.instruction&&<Text style={s.small}>{journal.objective.instruction}</Text>}{explorationAction&&<Button label={'Select: '+explorationAction.label} onPress={()=>onChooseObjective('exploration',explorationAction.id)}/>}<Text style={s.heading}>Exploration history</Text>{journal.entries.length===0?<Text style={s.small}>No completed exploration milestones.</Text>:journal.entries.map(entry=><View key={entry.id} style={{borderTopWidth:StyleSheet.hairlineWidth,borderColor:C.line,paddingVertical:12,gap:4}}><Text style={s.name}>{entry.task}</Text><Text style={s.small}>{entry.at}</Text><Text style={s.small}>Decision: {entry.decision}</Text><Text style={s.small}>{entry.outcome}</Text></View>)}{journal.observationObjective&&<View><Text style={s.heading}>Optional objective</Text><Text style={s.name}>{journal.observationObjective.title}</Text><Text style={s.small}>{journal.observationObjective.status==='completed'?'Completed':'Available · no deadline'}</Text>{journal.observationObjective.instruction&&<Text style={s.small}>{journal.observationObjective.instruction}</Text>}{observationAction&&<Button label={'Select: '+observationAction.label} onPress={()=>onChooseObjective('observation',observationAction.id)}/>}</View>}<Text style={s.small}>Selecting an objective returns to the story. Press Continue to perform the action. Chapter quests and timed opportunities are not connected.</Text></>:<Text style={s.small}>This app is not connected to the world simulation yet. No data or actions are available.</Text>}
    <Button label="Back to phone" onPress={()=>dispatch('back')}/>
   </>}
  </ScrollView>
  <Button label="Back to story" onPress={()=>dispatch('close')}/>
 </View>;
}
const s=StyleSheet.create({overlay:{...StyleSheet.absoluteFillObject,backgroundColor:C.bg,padding:16,zIndex:10},header:{alignItems:'center',gap:4,borderBottomWidth:1,borderColor:C.line,paddingBottom:12},heading:{fontSize:20,color:C.ink,fontWeight:'700',textAlign:'center'},small:{fontSize:12,color:C.muted,textAlign:'center',lineHeight:18},body:{paddingVertical:18,gap:12},grid:{flexDirection:'row',flexWrap:'wrap',justifyContent:'center',gap:8},tile:{width:'30%',minHeight:126,alignItems:'center',paddingVertical:8,paddingHorizontal:2,gap:5},tilePressed:{opacity:.72},symbol:{width:64,height:64,maxWidth:'100%'},name:{color:C.ink,fontSize:14,fontWeight:'600',textAlign:'center'},pending:{color:C.amber,fontSize:10,textAlign:'center'},button:{minHeight:48,alignItems:'center',justifyContent:'center',borderTopWidth:StyleSheet.hairlineWidth,borderColor:C.line,padding:8},action:{color:C.amber,fontSize:16,fontWeight:'600',textAlign:'center'}});
