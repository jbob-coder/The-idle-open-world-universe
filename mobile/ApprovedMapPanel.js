import React,{useEffect,useRef,useState} from 'react';
import {Image,Pressable,ScrollView,Text,View,useWindowDimensions} from 'react-native';
import {File,Paths} from 'expo-file-system';
import {sha256} from '@noble/hashes/sha256';
import {projectMapSelection} from './approved_map_pins.mjs';
import {APPROVED_MAP,verifyApprovedMap} from './approved_map_reference.mjs';
const digest=b=>Array.from(sha256(b),v=>v.toString(16).padStart(2,'0')).join('');
const stored=()=>new File(Paths.document,APPROVED_MAP.file);
const read=async file=>{
 if(!file.exists||file.size!==APPROVED_MAP.bytes)throw Error('incorrect map size');
 const bytes=await file.bytes();
 if(!verifyApprovedMap(bytes,digest))throw Error('incorrect approved map');
 return bytes;
};
export function ApprovedMapPanel({map}){
 const [selected,setSelected]=useState(null),[uri,setUri]=useState(null),[zoom,setZoom]=useState(1),[busy,setBusy]=useState(false),[note,setNote]=useState(null);
 const active=useRef(true),locked=useRef(false);
 const {width}=useWindowDimensions(),displayWidth=Math.max(220,width-64)*zoom;
 const displayHeight=displayWidth*APPROVED_MAP.height/APPROVED_MAP.width,{pins,currentPin,selectedPin}=projectMapSelection(map,selected);
 useEffect(()=>{
  active.current=true;let file=stored();
  if(file.exists)read(file).then(()=>{if(active.current)setUri(file.uri)}).catch(()=>{if(active.current)setNote('Stored map could not be verified. Import the approved original PNG.');});
  return ()=>{active.current=false;};
 },[]);
 async function importMap(){
  if(locked.current)return;
  locked.current=true;setBusy(true);setNote(null);
  try{
   const file=await File.pickFileAsync(undefined,'image/png');
   const bytes=await read(file),dest=stored();
   if(!dest.exists)dest.create({overwrite:false});
   dest.write(bytes);
   await read(dest);
   if(active.current){setUri(dest.uri);setZoom(1);}
  }catch{if(active.current)setNote('No approved map imported. Select the original approved PNG; existing world saves are unchanged.');}
  finally{locked.current=false;if(active.current)setBusy(false);}
 }
 const control=(label,action,disabled=false)=><Pressable accessibilityRole="button" accessibilityState={{disabled}} disabled={disabled} onPress={action} style={{minHeight:48,justifyContent:'center',padding:8,opacity:disabled?.4:1}}><Text style={{color:'#d4a05b',textAlign:'center'}}>{label}</Text></Pressable>;
 return <View style={{gap:8}}>
  <Text style={{color:'#e6e4ea',textAlign:'center',fontSize:18,fontWeight:'700'}}>Regional map</Text>
  {uri?<><View style={{flexDirection:'row',justifyContent:'space-evenly'}}>{control('Zoom −',()=>setZoom(z=>Math.max(1,z-1)),zoom===1)}<Text style={{color:'#d4c7e2',alignSelf:'center'}}>{zoom}×</Text>{control('Zoom +',()=>setZoom(z=>Math.min(4,z+1)),zoom===4)}</View><ScrollView horizontal nestedScrollEnabled showsHorizontalScrollIndicator><View style={{width:displayWidth,height:displayHeight}}><Image accessibilityLabel="Approved Godseed coastal map" source={{uri}} resizeMode="contain" style={{width:displayWidth,height:displayHeight}}/>{pins.map(pin=><Pressable key={pin.id} accessibilityRole="button" accessibilityState={{selected:pin.id===selectedPin?.id}} accessibilityLabel={pin.currentLabel?`Current building: ${pin.currentLabel}`:pin.labels.join(", ")} onPress={()=>setSelected(pin.id)} hitSlop={12} style={{position:"absolute",left:pin.x*displayWidth-8,top:pin.y*displayHeight-8,width:16,height:16,borderRadius:8,backgroundColor:pin.current?"#d4a05b":"#b38be7",borderColor:pin.id===selectedPin?.id?"#ffffff":"#100e15",borderWidth:2}}/>)}</View></ScrollView><Text style={{color:'#d4c7e2',fontSize:12,textAlign:'center'}}>Registered building pins · approximate roof positions, not measured ground coordinates. Only discovered locations appear.</Text><Text style={{color:'#e6e4ea',textAlign:'center'}}>{currentPin?'You are here: '+currentPin.currentLabel:'No registered current-position pin. Check the location below.'}</Text>{pins.length>0&&<><Text style={{color:'#d4c7e2',textAlign:'center'}}>Inspect discovered buildings</Text>{pins.map(pin=><Pressable key={pin.id} accessibilityRole="button" accessibilityState={{selected:pin.id===selectedPin?.id}} onPress={()=>setSelected(pin.id)} style={{minHeight:48,padding:8,justifyContent:'center',borderWidth:pin.id===selectedPin?.id?1:0,borderColor:'#b38be7'}}><Text style={{color:pin.current?'#d4a05b':'#e6e4ea',textAlign:'center'}}>{pin.labels.join(' · ')}{pin.current?' · Current building':''}</Text></Pressable>)}{selectedPin&&<><Text style={{color:'#e6e4ea',textAlign:'center'}}>Selected building: {selectedPin.labels.join(' · ')}</Text>{control('Clear selection',()=>setSelected(null))}</>}</>}</>:<>{control(busy?'Checking map…':'Import approved map PNG',importMap,busy)}<Text style={{color:'#d4c7e2',fontSize:12,textAlign:'center'}}>Select the original approved map file once. It is stored locally for offline use.</Text></>}
  {!!note&&<Text accessibilityRole="alert" style={{color:'#d4c7e2',fontSize:12,textAlign:'center'}}>{note}</Text>}
 </View>;
}
