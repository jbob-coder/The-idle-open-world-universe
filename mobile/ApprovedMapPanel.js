// Text-only map layout. Original map import/display is quarantined; no device file is deleted.
import React from 'react';
import {Text,View} from 'react-native';
export function MapArtworkSlot(){
 return <View style={{width:'100%',maxWidth:540,alignSelf:'center',minHeight:64,padding:12,borderWidth:1,borderStyle:'dashed',borderColor:'#777',justifyContent:'center',alignItems:'center'}}><Text style={{color:'#ccc',textAlign:'center'}}>Regional map artwork — quarantined</Text></View>;
}
export function ApprovedMapPanel({map}){
 const locations=Array.isArray(map?.locations)?map.locations:[];
 return <View style={{gap:8}}><MapArtworkSlot/><Text style={{color:'#eee',fontWeight:'700'}}>Explored locations</Text>{locations.length?locations.map(p=><Text key={p.id} style={{color:'#eee'}}>{p.label}{p.current?' · You are here':''}</Text>):<Text style={{color:'#ccc'}}>No verified locations available.</Text>}<Text style={{color:'#ccc'}}>Location information only. Choose movement in the story.</Text></View>;
}
