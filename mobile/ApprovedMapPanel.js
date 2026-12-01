import React,{useEffect,useRef,useState} from 'react';
import {Image,Pressable,Text,View,useWindowDimensions} from 'react-native';
import {File,Paths} from 'expo-file-system';
import {sha256} from '@noble/hashes/sha256';
import {projectMapSelection} from './approved_map_pins.mjs';
import {APPROVED_MAP,verifyApprovedMap} from './approved_map_reference.mjs';
import {mapCamera,zoomMap,panMap,focusMap,mapViewport,visibleMapPins} from './map_viewport.mjs';
const digest=b=>Array.from(sha256(b),v=>v.toString(16).padStart(2,'0')).join('');
const stored=()=>new File(Paths.document,APPROVED_MAP.file);
const read=async file=>{
 if(!file.exists||file.size!==APPROVED_MAP.bytes)throw Error('incorrect map size');
 const bytes=await file.bytes();
 if(!verifyApprovedMap(bytes,digest))throw Error('incorrect approved map');
 return bytes;
};
export function ApprovedMapPanel({map}){
 const [selected,setSelected]=useState(null),[uri,setUri]=useState(null),[camera,setCamera]=useState(()=>mapCamera()),[viewportWidth,setViewportWidth]=useState(null),[busy,setBusy]=useState(false),[note,setNote]=useState(null);
 const active=useRef(true),locked=useRef(false);
 const {width}=useWindowDimensions(),{pins,currentPin,selectedPin}=projectMapSelection(map,selected);
 const viewport=mapViewport(viewportWidth??Math.max(1,width-64),APPROVED_MAP.height/APPROVED_MAP.width,camera);
 const visible=visibleMapPins(pins,viewport);
 const choose=pin=>{setSelected(pin.id);setCamera(c=>focusMap(c,pin));};
 const center=pin=>{if(pin)setCamera(c=>mapCamera(Math.max(4,c.zoom),pin));};
 const zoom=direction=>setCamera(c=>zoomMap(c,direction,c.zoom===1&&direction===1?(selectedPin??currentPin):null));
 const pan=(dx,dy)=>setCamera(c=>panMap(c,dx,dy));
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
   if(active.current){setUri(dest.uri);setCamera(mapCamera());}
  }catch{if(active.current)setNote('No approved map imported. Select the original approved PNG; existing world saves are unchanged.');}
  finally{locked.current=false;if(active.current)setBusy(false);}
 }
 const control=(label,action,disabled=false)=><Pressable accessibilityRole="button" accessibilityState={{disabled}} disabled={disabled} onPress={action} style={{minHeight:48,justifyContent:'center',padding:8,opacity:disabled?.4:1}}><Text style={{color:'#d4a05b',textAlign:'center'}}>{label}</Text></Pressable>;
 return <View style={{gap:8}}>
  <Text style={{color:'#e6e4ea',textAlign:'center',fontSize:18,fontWeight:'700'}}>Regional map</Text>
  {uri?<><View style={{flexDirection:'row',justifyContent:'space-evenly'}}>{control('Zoom −',()=>zoom(-1),camera.zoom===1)}<Text style={{color:'#d4c7e2',alignSelf:'center'}}>{camera.zoom}×</Text>{control('Zoom +',()=>zoom(1),camera.zoom===8)}{control('Fit map',()=>setCamera(mapCamera()),camera.zoom===1)}</View>
  <View onLayout={e=>{const w=e.nativeEvent.layout.width;if(Number.isFinite(w)&&w>0)setViewportWidth(w);}} style={{width:'100%',height:viewport.height,overflow:'hidden',backgroundColor:'#100e15'}}>
   <Image accessibilityLabel="Approved Godseed coastal map" source={{uri}} resizeMode="contain" style={{position:'absolute',left:viewport.left,top:viewport.top,width:viewport.imageWidth,height:viewport.imageHeight}}/>
   {visible.map(pin=><Pressable key={pin.id} accessibilityRole="button" accessibilityState={{selected:pin.id===selectedPin?.id}} accessibilityLabel={pin.currentLabel?`Current building: ${pin.currentLabel}`:pin.labels.join(", ")} onPress={()=>choose(pin)} hitSlop={8} style={{position:'absolute',left:pin.screenX-8,top:pin.screenY-8,width:16,height:16,borderRadius:8,backgroundColor:pin.current?'#d4a05b':'#b38be7',borderColor:pin.id===selectedPin?.id?'#ffffff':'#100e15',borderWidth:2}}/>)}
  </View>
  <View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-evenly'}}>{control('Pan left',()=>pan(-.35,0),camera.zoom===1)}{control('Pan right',()=>pan(.35,0),camera.zoom===1)}{control('Pan up',()=>pan(0,-.35),camera.zoom===1)}{control('Pan down',()=>pan(0,.35),camera.zoom===1)}</View>
  <View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-evenly'}}>{control('Center current',()=>center(currentPin),!currentPin)}{control('Center selected',()=>center(selectedPin),!selectedPin)}</View>
  <Text style={{color:'#d4c7e2',fontSize:12,textAlign:'center'}}>Registered building pins · approximate roof positions, not measured ground coordinates. Only discovered locations appear.</Text><Text style={{color:'#e6e4ea',textAlign:'center'}}>{currentPin?'You are here: '+currentPin.currentLabel:'No registered current-position pin. Check the location below.'}</Text>{pins.length>0&&<><Text style={{color:'#d4c7e2',textAlign:'center'}}>Inspect discovered buildings</Text>{pins.map(pin=><Pressable key={pin.id} accessibilityRole="button" accessibilityState={{selected:pin.id===selectedPin?.id}} onPress={()=>choose(pin)} style={{minHeight:48,padding:8,justifyContent:'center',borderWidth:pin.id===selectedPin?.id?1:0,borderColor:'#b38be7'}}><Text style={{color:pin.current?'#d4a05b':'#e6e4ea',textAlign:'center'}}>{pin.labels.join(' · ')}{pin.current?' · Current building':''}</Text></Pressable>)}{selectedPin&&<><Text style={{color:'#e6e4ea',textAlign:'center'}}>Selected building: {selectedPin.labels.join(' · ')}</Text>{control('Clear selection',()=>setSelected(null))}</>}</>}</>:<>{control(busy?'Checking map…':'Import approved map PNG',importMap,busy)}<Text style={{color:'#d4c7e2',fontSize:12,textAlign:'center'}}>Select the original approved map file once. It is stored locally for offline use.</Text></>}
  {!!note&&<Text accessibilityRole="alert" style={{color:'#d4c7e2',fontSize:12,textAlign:'center'}}>{note}</Text>}
 </View>;
}
