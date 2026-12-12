import React,{useState} from 'react';
import {Pressable,ScrollView,StyleSheet,Text,View} from 'react-native';
import {projectWhisperHistory} from './whisper_history.mjs';
import {DayframePanel} from './DayframePanel';
import {recordGate,recordActions,messageChoices,selectedMessage} from './journal_record_actions.mjs';
import {actionTimeLabel} from './scoped_action_catalog.mjs';
import {projectStreetHop} from './streethop.mjs';
import {ApprovedStatusPanel} from './ApprovedStatusPanel';
import {MapArtworkSlot} from './ApprovedMapPanel';
import {statusRouteParts} from './approved_status_routes.mjs';
import {phoneFacts} from './phone_navigation.mjs';
import {JOURNAL_RECORDS} from './game_panel_navigation.mjs';
const C={bg:'#0f0f0f',ink:'#e5e5e5',muted:'#cecece',violet:'#a1a1a1',amber:'#a8a8a8',line:'#3f3f3f'};

function Button({label,onPress,disabled=false}){return <Pressable accessibilityRole="button" accessibilityState={{disabled}} disabled={disabled} onPress={()=>{if(!disabled)onPress();}} style={[s.button,disabled&&{opacity:.45}]}><Text style={s.action}>{label}</Text></Pressable>;}
function WhisperPanel({whisper,gate,onSend}){
 const [selected,setSelected]=useState(null);
 const choices=messageChoices(whisper),choice=selectedMessage(whisper,selected,gate),history=projectWhisperHistory(whisper?.history);
 return <View style={{gap:12}}>
  {!whisper?<Text style={s.small}>Message history unavailable.</Text>:<>
   <Text style={s.heading}>Outgoing history</Text>
   {history===null?<Text style={s.small}>Committed message history could not be verified.</Text>:history.length?history.map(m=><View key={m.id} style={{borderBottomWidth:StyleSheet.hairlineWidth,borderColor:C.line,padding:8,gap:4}}><Text style={s.name}>To {m.to}</Text><Text style={s.name}>{m.text}</Text><Text style={s.small}>{m.timestamp} · fictional time</Text><Text style={s.small}>Sent · No delivery or reply recorded</Text></View>):<Text style={s.small}>No messages sent.</Text>}
   {!whisper.active?<Text style={s.small}>No active contact permission. Existing history is retained.</Text>:<><Text style={s.heading}>Prepared messages</Text>
   {choices.length?choices.map(c=><Pressable key={c.id} accessibilityRole="button" accessibilityState={{selected:c.id===selected,disabled:gate.blocked}} disabled={gate.blocked} onPress={()=>{if(!gate.blocked)setSelected(c.id);}} style={[s.button,c.id===selected&&{borderWidth:1,borderColor:C.violet}]}><Text style={s.name}>{c.label}</Text><Text style={s.small}>{actionTimeLabel(c)}</Text></Pressable>):<Text style={s.small}>No new prepared messages are available.</Text>}
   <Button label="Send" disabled={!choice||gate.blocked} onPress={()=>{const current=selectedMessage(whisper,selected,gate);if(current){setSelected(null);onSend(current.id);}}}/></>}
  </>}
  <Text style={s.small}>Delivery and autonomous replies are not connected. Reading or selecting a message does not advance time.</Text>
 </View>;
}
function StreetHopPanel({movement,onReturn}){
 return <View style={{gap:12}}>
  {movement?<><Text style={s.name}>{movement.location}</Text>
   {movement.remaining_mm!==null&&<Text style={s.small}>Remaining walking distance: {movement.remaining_mm/1000} m</Text>}
   <Text style={s.heading}>Walking options</Text>
   {movement.actions.length?movement.actions.map((label,i)=><Text key={i} style={s.name}>{label}</Text>):<Text style={s.small}>No movement currently available.</Text>}
  </>:<Text style={s.small}>Current movement information unavailable.</Text>}
  <Button label="Return to story" onPress={onReturn}/>
  <Text style={s.small}>Walking information only. Choose and confirm movement in the story. Vehicle transport, bookings and fares are not connected.</Text>
 </View>;
}
export function PhonePanel({route,dispatch,view,profile,journal,map,contacts,whisper,busy,pending,recoveryRequired=false,actionBlocked=false,notice,onSend,onRecover,onCompleteProfile,onChooseObjective,onChooseContact,onMenu,statusMemory}){
 const actionState={view,journal,contacts,busy,pending,recoveryRequired,actionBlocked},gate=recordGate(actionState);
 const {contact:permissionAction,exploration:explorationAction,observation:observationAction}=recordActions(actionState);
 const facts=phoneFacts(view), movement=projectStreetHop(view,map), record=JOURNAL_RECORDS.find(([id])=>id===route);
 if(statusRouteParts(route))return <View style={[s.overlay,{padding:0,backgroundColor:'#080808'}]} accessibilityViewIsModal>
  <ApprovedStatusPanel statusMemory={statusMemory} busy={busy} pending={pending} route={route} dispatch={dispatch} view={view} profile={profile} onCompleteProfile={onCompleteProfile} onMenu={onMenu}/>
 </View>;
 return <View style={s.overlay} accessibilityViewIsModal>
  <View style={s.header}><Text style={s.small}>{facts.date??'Time unavailable'}</Text><Text style={s.heading}>{route==='chronicle'?'Journal':record?.[1]??'Record'}</Text><Text style={s.small}>{facts.location??'Location unavailable'}</Text></View>
  {gate.recover&&<View><Text accessibilityRole="alert" style={s.small}>Resolve the pending or unconfirmed session action before selecting or sending another action.</Text><Button label="Recover session" disabled={gate.recoverDisabled} onPress={onRecover}/></View>}
  {!!notice&&<Text accessibilityRole="alert" style={s.small}>{notice}</Text>}
  <ScrollView contentContainerStyle={s.body}>
    {route==='maps'?<><MapArtworkSlot/><Text style={s.name}>Current location</Text><Text style={s.heading}>{facts.location??'Unknown'}</Text>{map?<><Text style={s.heading}>Explored locations</Text>{map.locations.map(p=><Text key={p.id} style={s.name}>{p.label}{p.current?' · You are here':''}</Text>)}{movement&&movement.remaining_mm!==null&&<Text style={s.small}>Remaining distance: {movement.remaining_mm/1000} m</Text>}<Text style={s.heading}>Previously traversed routes</Text>{map.routes.length===0?<Text style={s.small}>No completed routes.</Text>:map.routes.map(r=><Text key={r.id} style={s.small}>{map.locations.find(p=>p.id===r.from)?.label} — {map.locations.find(p=>p.id===r.to)?.label}</Text>)}<Text style={s.heading}>Available movement</Text>{movement?(movement.actions.length?movement.actions.map((label,i)=><Text key={i} style={s.small}>{label}</Text>):<Text style={s.small}>No movement currently available.</Text>):<Text style={s.small}>Current movement information unavailable.</Text>}<Text style={s.small}>Return to the story to choose an action. Previously traversed routes may not be accessible now.</Text></>:<Text style={s.small}>Exploration history unavailable.</Text>}<Text style={s.small}>Exploration history uses committed game locations. Open Walking information for current walking options.</Text></>:route==='whisper'?<WhisperPanel whisper={whisper} gate={gate} onSend={onSend}/>:route==='threadline'?<>{Array.isArray(contacts)?<>{contacts.length?contacts.map(c=><View key={c.id}><Text style={s.name}>{c.name}</Text><Text style={s.small}>Contact permission granted</Text></View>):<Text style={s.small}>No active contact permissions recorded.</Text>}{permissionAction&&<><Button label={permissionAction.label} disabled={gate.blocked} onPress={()=>onChooseContact(permissionAction.id)}/><Text style={s.small}>{permissionAction.timeLabel}</Text>{permissionAction.consequence&&<Text style={s.small}>{permissionAction.consequence}</Text>}</>}<Text style={s.small}>{permissionAction?'Select to return to the story, then press Continue.':'No contact permission change currently available.'} Open Messages for prepared outgoing messages.</Text>{whisper&&<Button label="Open messages" onPress={()=>dispatch('record','whisper')}/>}</>:<Text style={s.small}>Contacts unavailable.</Text>}</>:route==='streethop'?<StreetHopPanel movement={movement} onReturn={()=>dispatch('close')}/>:route==='dayframe'?<DayframePanel view={view}/>:route==='chronicle'&&journal?<><Text style={s.name}>{journal.objective.title}</Text><Text style={s.small}>{journal.objective.status==='completed'?'Completed':journal.objective.status==='available'?'Suggested objective · optional':'No movement currently available'}</Text>{journal.objective.instruction&&<Text style={s.small}>{journal.objective.instruction}</Text>}{explorationAction&&<><Button label={'Select: '+explorationAction.label} disabled={gate.blocked} onPress={()=>onChooseObjective('exploration',explorationAction.id)}/><Text style={s.small}>{explorationAction.timeLabel}</Text>{explorationAction.consequence&&<Text style={s.small}>{explorationAction.consequence}</Text>}</>}<Text style={s.heading}>Exploration history</Text>{journal.entries.length===0?<Text style={s.small}>No completed exploration milestones.</Text>:journal.entries.map(entry=><View key={entry.id} style={{borderTopWidth:StyleSheet.hairlineWidth,borderColor:C.line,paddingVertical:12,gap:4}}><Text style={s.name}>{entry.task}</Text><Text style={s.small}>{entry.at}</Text><Text style={s.small}>Decision: {entry.decision}</Text><Text style={s.small}>{entry.outcome}</Text></View>)}{journal.observationObjective&&<View><Text style={s.heading}>Optional objective</Text><Text style={s.name}>{journal.observationObjective.title}</Text><Text style={s.small}>{journal.observationObjective.status==='completed'?'Completed':'Available · no deadline'}</Text>{journal.observationObjective.instruction&&<Text style={s.small}>{journal.observationObjective.instruction}</Text>}{observationAction&&<><Button label={'Select: '+observationAction.label} disabled={gate.blocked} onPress={()=>onChooseObjective('observation',observationAction.id)}/><Text style={s.small}>{observationAction.timeLabel}</Text>{observationAction.consequence&&<Text style={s.small}>{observationAction.consequence}</Text>}</>}</View>}<Text style={s.small}>Selecting an objective returns to the story. Press Continue to perform the action. Chapter quests and timed opportunities are not connected.</Text></>:<Text style={s.small}>This record is unavailable. No data or actions are available.</Text>}
    {route==='chronicle'?<><Text accessibilityRole="header" style={s.heading}>Existing records</Text><Text style={s.small}>Temporary access until the dedicated record screens are approved.</Text>{JOURNAL_RECORDS.map(([id,label])=><Button key={id} label={label} onPress={()=>dispatch('record',id)}/>)}</>:<Button label="Back to journal" onPress={()=>dispatch('back')}/>}
  </ScrollView>
  <Button label="Close" onPress={()=>dispatch('close')}/>
 </View>;
}
const s=StyleSheet.create({overlay:{...StyleSheet.absoluteFillObject,backgroundColor:C.bg,padding:16,zIndex:10},header:{alignItems:'center',gap:4,borderBottomWidth:1,borderColor:C.line,paddingBottom:12},heading:{fontSize:20,color:C.ink,fontWeight:'700',textAlign:'center'},small:{fontSize:12,color:C.muted,textAlign:'center',lineHeight:18},body:{paddingVertical:18,gap:12},grid:{flexDirection:'row',flexWrap:'wrap',justifyContent:'center',gap:8},tile:{width:'30%',minHeight:126,alignItems:'center',paddingVertical:8,paddingHorizontal:2,gap:5},tilePressed:{opacity:.72},symbol:{width:64,minHeight:48,maxWidth:'100%',padding:4},name:{color:C.ink,fontSize:14,fontWeight:'600',textAlign:'center'},pending:{color:C.amber,fontSize:10,textAlign:'center'},button:{minHeight:48,alignItems:'center',justifyContent:'center',borderTopWidth:StyleSheet.hairlineWidth,borderColor:C.line,padding:8},action:{color:C.amber,fontSize:16,fontWeight:'600',textAlign:'center'}});
