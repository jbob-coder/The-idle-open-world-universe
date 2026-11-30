import React,{useRef,useState} from 'react';
import {registerRootComponent} from 'expo';
import {ActivityIndicator,FlatList,Pressable,StatusBar,StyleSheet,Text,View,useWindowDimensions} from 'react-native';
import {SafeAreaProvider,SafeAreaView} from 'react-native-safe-area-context';
import {createAtomicMemoryStore} from '../tools/world_persistence_reference.mjs';
import {createM1aDemoGateway} from '../tools/m1a_demo_gateway.mjs';
import {createM1aPlayerSession} from '../tools/m1a_player_session.mjs';
import fixture from '../data/npcs/m1a_synthetic.json';
import routeCatalog from '../data/world/local_route_design.json';

const C={bg:'#100e15',title:'#100b18',ink:'#e6e4ea',muted:'#d4c7e2',violet:'#b38be7',amber:'#d4a05b',line:'#493751'};
const words=["存在","ORIGIN","世界","011010","Χρόνος","生命","ÉVOLUTION","源","واقع","VOID","未来","存在する","意识","DESTINO","01","神","無限","MEMORY"];
const colors=["#6552b6","#d19a48","#8f879f","#51576f","#b78ee8"];
function Fragments(){
  const [bounds,setBounds]=useState({width:0,height:0});
  return <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill} onLayout={e=>setBounds(e.nativeEvent.layout)}>
    {bounds.width>0&&Array.from({length:85},(_,i)=><Text key={i} style={{position:'absolute',left:((i*83+17)%370-15)*bounds.width/340,top:((i*47+12)%590)*bounds.height/580,fontSize:(i%13===0?29:i%7===0?19:7+(i*3)%8)*Math.min(1.25,bounds.width/340),fontFamily:i%3===0?'serif':'monospace',fontWeight:i%5===0?'bold':'normal',color:colors[(i*7)%5],opacity:.12+(i%9)*.065}}>{words[(i*7)%18]}</Text>)}
  </View>;
}
function Control({label,onPress,disabled=false,selected=false,primary=false,compact=false}){
 return <Pressable accessibilityRole="button" accessibilityState={{disabled,selected}} disabled={disabled} onPress={onPress} style={({pressed})=>[styles.control,compact&&styles.compact,primary&&styles.primary,selected&&styles.selected,pressed&&!disabled&&styles.pressed,disabled&&styles.disabled]}>
  <Text style={[styles.controlText,primary&&styles.primaryText]}>{label}</Text>
 </Pressable>;
}
function MenuOption({label,onPress,disabled=false,kind='secondary'}){
 return <Pressable accessibilityRole="button" accessibilityState={{disabled}} disabled={disabled} onPress={onPress} style={({pressed})=>[styles.menuOption,disabled&&styles.disabled,pressed&&!disabled&&styles.pressed]}>
   <Text style={[styles.menuText,kind==='new'&&styles.menuNew,kind==='continue'&&styles.menuContinue,kind==='return'&&styles.menuReturn]}>{label}</Text>
 </Pressable>;
}
function Brand(){return <View style={styles.brand}><Text accessibilityRole="header" style={styles.wordmark}>GODSEED</Text><View style={styles.underline}/></View>;}
function App(){
 const [screen,setScreen]=useState('title'),[model,setModel]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(null),[statusOpen,setStatusOpen]=useState(false);
 const sessionRef=useRef(null),lock=useRef(false),list=useRef(null);
 const {width}=useWindowDimensions();
 async function act(method){
  if(lock.current||!sessionRef.current)return;
  lock.current=true;setBusy(true);
  try{setModel(await sessionRef.current[method]());}
  catch{setError('Unable to recover the session. Retry without submitting a new action.');}
  finally{lock.current=false;setBusy(false);}
 }
 async function openPreview(){
  if(lock.current||sessionRef.current)return;
  lock.current=true;setBusy(true);setError(null);
  try{
    const store=createAtomicMemoryStore();
    const gateway=createM1aDemoGateway({store,fixture,routeCatalog});
    let counter=0;
    const session=createM1aPlayerSession({gateway,newCommandId:()=> 'MOBILE-'+(++counter)});
    const first=await session.refresh();
    if(!first.view)throw Error('initial view unavailable');
    sessionRef.current=session;setModel(first);setScreen('game');
  }catch{setError('The developer fixture could not initialize. No save was changed.');}
  finally{lock.current=false;setBusy(false);}
 }
 const locked=busy||model?.busy||model?.pending;
 const showMenu=()=>{if(!lock.current){setStatusOpen(false);setScreen('menu');}};
 const select=id=>{if(!lock.current)setModel(sessionRef.current.select(id));};
 const isGame=screen==='game';
 return <SafeAreaView style={[styles.safe,!isGame&&styles.titleBg]} edges={['top','bottom','left','right']}>
  <StatusBar barStyle="light-content"/>
  {!isGame&&<Fragments/>}
  {screen==='title'&&<View style={styles.titleScreen}><Brand/><View style={styles.enterWrap}><Control label="ENTER" primary onPress={()=>setScreen('menu')}/></View></View>}
  {screen==='menu'&&<View style={styles.menu}>
    <Brand/><View style={styles.menuItems}>
     <View style={styles.menuRule}/>
     <MenuOption label="NEW GAME" kind="new" disabled={!!sessionRef.current} onPress={()=>setScreen('preview')}/>
     <MenuOption label="CONTINUE" kind="continue" disabled={!sessionRef.current} onPress={()=>setScreen('game')}/>
     <View style={styles.menuRule}/>
     <MenuOption label="SAVED CHARACTERS" disabled/>
     <MenuOption label="SETTINGS" disabled/>
    </View>
    <Text style={styles.note}>Developer preview · in-memory session only</Text>
    <MenuOption label="RETURN TO TITLE" kind="return" onPress={()=>setScreen('title')}/>
  </View>}
  {screen==='preview'&&<View style={styles.preview}>
    <Brand/><Text style={styles.heading}>Character creation</Text>
    <Text style={styles.paragraph}>The approved character creation panels are not connected yet. Start the review-only Apartment B2 fixture to test the real narrative controls. No permanent character or save is created.</Text>
    {!!error&&<Text accessibilityRole="alert" style={styles.note}>{error}</Text>}
    <Control label="Start B2 test" primary disabled={busy} onPress={openPreview}/>
    <Control label="Back" disabled={busy} onPress={showMenu}/>
  </View>}
  {isGame&&<View style={styles.game}>
    <View style={styles.header}>
      <View style={styles.headerCol}><Text style={styles.small}>{model?.view?.date?.split(' ')[0]??'—'}</Text><Text style={styles.small}>{model?.view?.date?.split(' ')[1]??'—'}</Text></View>
      <View style={[styles.headerCol,{alignItems:'center'}]}><Text style={styles.small}>{model?.view?.actor??'—'}</Text><Text style={styles.small}>HP — · Credits —</Text></View>
      <View style={[styles.headerCol,{alignItems:'flex-end'}]}><Text style={styles.small}>{model?.view?.location??'Refresh required'}</Text></View>
    </View>
    <View style={styles.toolbar}>
      <Pressable accessibilityRole="button" accessibilityLabel="Character status" onPress={()=>setStatusOpen(v=>!v)} style={styles.bubble}><Text style={styles.controlText}>•••</Text></Pressable>
      <Text style={styles.note}>TEST FIXTURE · NO SAVE</Text>
      <Control label="Menu" compact disabled={busy} onPress={showMenu}/>
    </View>
    {statusOpen&&<View style={styles.status}><Text style={styles.heading}>Character status</Text><Text style={styles.paragraph}>Actor: {model?.view?.actor??'Unavailable'}</Text><Text style={styles.small}>Health, credits, attributes, alignment and abilities are not supplied by this fixture.</Text><Control label="Close status" compact onPress={()=>setStatusOpen(false)}/></View>}
    <FlatList ref={list} style={styles.list} contentContainerStyle={{paddingHorizontal:Math.max(16,(width-540)/2),paddingBottom:28}} data={model?.passages??[]} keyExtractor={item=>item.key}
      renderItem={({item})=><Text style={styles.paragraph}>{item.text}</Text>}
      ListHeaderComponent={<Text style={styles.paragraph}>Review-only local world. Choose an available action to advance fictional time.</Text>}
      onContentSizeChange={()=>{if(model?.passages?.length)list.current?.scrollToEnd({animated:false});}}
      ListFooterComponent={<View>
        {(model?.view?.choices??[]).map(c=><Control key={c.id} label={c.label} selected={model.selected===c.id} disabled={!!locked} onPress={()=>select(c.id)}/>)}
        {!!model?.selected&&!model?.pending&&<Control label="Clear selection" compact disabled={busy} onPress={()=>setModel(sessionRef.current.cancel())}/>}
        {model?.pending||!model?.view?<Control label={model?.pending?'Recover pending action':'Refresh'} primary disabled={busy} onPress={()=>act('refresh')}/>:<Control label="Continue" primary disabled={!!locked||!model?.selected} onPress={()=>act('continue')}/>}
        {!!(model?.notice||error)&&<Text accessibilityRole="alert" style={styles.note}>{model?.notice||error}</Text>}
        {busy&&<ActivityIndicator color={C.amber}/>}
      </View>}/>
  </View>}
 </SafeAreaView>;
}
function Root(){return <SafeAreaProvider><App/></SafeAreaProvider>;}
const styles=StyleSheet.create({
 safe:{flex:1,backgroundColor:C.bg},titleBg:{backgroundColor:C.title},titleScreen:{flex:1,justifyContent:'center',paddingHorizontal:24,gap:40},menu:{flex:1,paddingHorizontal:28,justifyContent:'space-evenly'},menuItems:{gap:8},enterWrap:{alignSelf:'center',width:154},menuRule:{height:StyleSheet.hairlineWidth,backgroundColor:C.violet,opacity:.5,marginHorizontal:26},menuOption:{minHeight:48,justifyContent:'center',alignItems:'center'},menuText:{color:C.muted,fontSize:17,letterSpacing:2,textAlign:'center'},menuNew:{color:C.amber,fontSize:33,fontWeight:'900',letterSpacing:1},menuContinue:{color:C.ink,fontSize:27,fontWeight:'700',letterSpacing:0},menuReturn:{fontFamily:'monospace',fontSize:10,letterSpacing:2},
 brand:{alignItems:'center'},wordmark:{fontSize:46,fontWeight:'900',letterSpacing:-2,color:C.ink},underline:{height:2,width:'88%',backgroundColor:C.violet},control:{minHeight:48,padding:12,justifyContent:'center',alignItems:'center',borderBottomWidth:StyleSheet.hairlineWidth,borderColor:C.line,marginVertical:3},compact:{paddingHorizontal:8,paddingVertical:4},primary:{backgroundColor:C.amber,borderRadius:3,borderBottomWidth:0},selected:{backgroundColor:'#30233d',borderColor:C.violet,borderWidth:1,borderRadius:4},pressed:{opacity:.75},disabled:{opacity:.38},controlText:{color:C.ink,fontSize:16,fontWeight:'600',textAlign:'center'},primaryText:{color:'#151017',fontWeight:'800'},note:{color:C.muted,fontSize:12,textAlign:'center',padding:6},heading:{color:C.ink,fontWeight:'700',fontSize:20},preview:{flex:1,padding:24,justifyContent:'center',gap:15},game:{flex:1},header:{flexDirection:'row',gap:8,padding:12,borderBottomWidth:1,borderColor:C.line},headerCol:{flex:1},small:{fontSize:12,color:C.muted},toolbar:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:12},bubble:{width:48,height:48,borderWidth:1,borderColor:C.line,borderRadius:24,alignItems:'center',justifyContent:'center'},status:{padding:16,borderBottomWidth:1,borderColor:C.line},list:{flex:1},paragraph:{fontFamily:'serif',fontSize:18,lineHeight:29,textAlign:'justify',color:C.ink,marginVertical:14}
});
registerRootComponent(Root);
