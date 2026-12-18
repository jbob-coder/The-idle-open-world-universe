// Text-only location information. No artwork or reserved artwork space.
import React from 'react';
import {Text,View} from 'react-native';
export function ApprovedMapPanel({map}){
 const locations=Array.isArray(map?.locations)?map.locations:[];
 return <View style={{gap:8}}><Text style={{color:'#eee',fontWeight:'700'}}>Explored locations</Text>{locations.length?locations.map(p=><Text key={p.id} style={{color:'#eee'}}>{p.label}{p.current?' · You are here':''}</Text>):<Text style={{color:'#ccc'}}>No verified locations available.</Text>}<Text style={{color:'#ccc'}}>Location information only. Choose movement in the story.</Text></View>;
}
