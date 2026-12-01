import React,{useEffect,useRef,useState} from 'react';
import {registerRootComponent} from 'expo';
import {AccessibilityInfo,ActivityIndicator,Animated,AppState,BackHandler,Easing,FlatList,Pressable,StatusBar,StyleSheet,Text,View,useWindowDimensions} from 'react-native';
import {SafeAreaProvider,SafeAreaView} from 'react-native-safe-area-context';
import {randomUUID} from 'expo-crypto';
import Storage from 'expo-sqlite/kv-store';
import {DEFAULT_PREFS,TEXT_SIZES,readPrefs,changePrefs,readingStyle,statusFields} from './player_preferences.mjs';
import {openNativePreview,previewExists} from './native_preview_store';
import {createM1aDemoGateway} from '../tools/m1a_demo_gateway.mjs';
import {createM1aPlayerSession} from '../tools/m1a_player_session.mjs';
import {FRAGMENT_COUNT,GROUP_COUNT,fragmentSpec,motionSpec} from './fragment_motion.mjs';
import {CharacterCreation} from './CharacterPanels';
import {PhonePanel} from './PhonePanel';
import {projectB2Journal} from './b2_journal.mjs';
import {transitionPhone} from './phone_navigation.mjs';
import {firstAppendedPassage,recoveryOffset,MAX_ANCHOR_ATTEMPTS} from './reading_anchor.mjs';
import {novelPassage,OPENING} from './b2_novel.mjs';
import {GUIDE_KEY,readGuideDismissed,openingGuide} from './opening_guide.mjs';
import {newDraft,profileFromDraft} from './character_draft.mjs';
import fixture from '../data/npcs/m1a_synthetic.json';
import routeCatalog from '../data/world/local_route_design.json';

const C={bg:'#100e15',title:'#100b18',ink:'#e6e4ea',muted:'#d4c7e2',violet:'#b38be7',amber:'#d4a05b',line:'#493751'};
const words=["存在","ORIGIN","世界","011010","Χρόνος","生命","ÉVOLUTION","源","واقع","VOID","未来","存在する","意识","DESTINO","01","神","無限","MEMORY"];
const colors=["#6552b6","#d19a48","#8f879f","#51576f","#b78ee8"];
function Fragments({menu=false,motion=true}){
  const [bounds,setBounds]=useState({width:0,height:0});
  // Start static until accessibility preference is known.
  const [reduced,setReduced]=useState(true),[active,setActive]=useState(AppState.currentState==='active');
  const phases=useRef(null);
  if(!phases.current)phases.current=Array.from({length:GROUP_COUNT},()=>new Animated.Value(0));
  useEffect(()=>{
    let mounted=true,changed=false;
    const motion=AccessibilityInfo.addEventListener('reduceMotionChanged',v=>{changed=true;setReduced(v);});
    const app=AppState.addEventListener('change',v=>setActive(v==='active'));
    AccessibilityInfo.isReduceMotionEnabled().then(v=>{if(mounted&&!changed)setReduced(v);}).catch(()=>{});
    setActive(AppState.currentState==='active');
    return ()=>{mounted=false;motion.remove();app.remove();};
  },[]);
  useEffect(()=>{
    if(!motion||reduced||!active||!bounds.width||!bounds.height)return;
    const loops=phases.current.map((phase,i)=>{
      phase.setValue(0);
      const m=motionSpec(i,bounds.width,bounds.height);
      const loop=Animated.loop(Animated.sequence([
        Animated.delay(m.delay),
        Animated.timing(phase,{toValue:1,duration:m.duration,easing:Easing.linear,useNativeDriver:true,isInteraction:false})
      ]));
      loop.start();return loop;
    });
    return ()=>loops.forEach(loop=>loop.stop());
  },[motion,reduced,active,bounds.width,bounds.height]);
  const animated=motion&&!reduced&&active&&bounds.width>0&&bounds.height>0;
  const fragments=Array.from({length:FRAGMENT_COUNT},(_,i)=>({...fragmentSpec(i,bounds.width,bounds.height,menu),i}));
  return <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" style={[StyleSheet.absoluteFill,{overflow:'hidden'}]} onLayout={e=>{const {width,height}=e.nativeEvent.layout;setBounds(old=>old.width===width&&old.height===height?old:{width,height});}}>
    {bounds.width>0&&Array.from({length:GROUP_COUNT},(_,g)=>{
      const m=motionSpec(g,bounds.width,bounds.height),phase=phases.current[g];
      const effect=animated?{opacity:phase.interpolate({inputRange:m.input,outputRange:m.alpha}),transform:[{translateX:phase.interpolate({inputRange:[0,1],outputRange:[0,m.dx]})},{translateY:phase.interpolate({inputRange:[0,1],outputRange:[0,m.dy]})}]}:{opacity:1};
      return <Animated.View key={g} pointerEvents="none" style={[StyleSheet.absoluteFill,effect]}>
        {fragments.filter(f=>f.group===g).map(f=><Text key={f.i} style={{position:'absolute',left:f.x,top:f.y,fontSize:f.size,fontFamily:f.i%3===0?'serif':'monospace',fontWeight:f.i%5===0?'bold':'normal',color:colors[f.color],opacity:f.opacity}}>{words[f.word]}</Text>)}
      </Animated.View>;
    })}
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
 const [screen,setScreen]=useState('title'),[model,setModel]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(null),[phoneScreen,setPhoneScreen]=useState('story');
 const [draft,setDraft]=useState(newDraft),[step,setStep]=useState(0);
 const sessionRef=useRef(null),storeRef=useRef(null),lock=useRef(false),list=useRef(null);
 const [readingHeight,setReadingHeight]=useState(0);
 const headerHeight=useRef(0),anchor=useRef(null),queuedAnchor=useRef(null),readingGeneration=useRef(0);
 const retryAnchor=useRef(()=>{});
 const onVisible=useRef(()=>retryAnchor.current()).current;
 function cancelAnchor(){readingGeneration.current++;anchor.current=null;queuedAnchor.current=null;}
 function attemptAnchor(){
  const target=anchor.current;
  if(!target||!list.current||target.attempts>=MAX_ANCHOR_ATTEMPTS){anchor.current=null;return;}
  target.attempts++;target.failed=false;
  list.current.scrollToIndex({index:target.index,viewPosition:0,animated:false});
  if(!target.failed&&anchor.current===target)anchor.current=null;
 }
 function onAnchorFailure(info){
  const target=anchor.current;
  if(!target||info.index!==target.index)return;
  target.failed=true;
  const offset=recoveryOffset(info.index,info.averageItemLength,headerHeight.current);
  if(offset===null||target.attempts>=MAX_ANCHOR_ATTEMPTS){anchor.current=null;return;}
  list.current?.scrollToOffset({offset,animated:false});
 }
 retryAnchor.current=()=>{if(anchor.current?.failed)attemptAnchor();};
 useEffect(()=>{
  const target=queuedAnchor.current;
  if(!target)return;
  queuedAnchor.current=null;
  if(screen!=='game'||phoneScreen!=='story'||model?.passages?.[target.index]?.key!==target.key)return;
  anchor.current={...target,attempts:0,failed:false};attemptAnchor();
 },[model,screen,phoneScreen]);
 const [hasSave,setHasSave]=useState(null),[profile,setProfile]=useState(null);
 const [prefs,setPrefs]=useState(()=>({...DEFAULT_PREFS})),[prefsError,setPrefsError]=useState(null);
 useEffect(()=>{try{setPrefs(readPrefs(Storage.getItemSync('godseed-ui-preferences-v1')));}catch{setPrefsError('Local preferences could not be read. Defaults in use.');}},[]);
 function updatePrefs(patch){try{const next=changePrefs(prefs,patch);Storage.setItemSync('godseed-ui-preferences-v1',JSON.stringify(next));setPrefs(next);setPrefsError(null);}catch{setPrefsError('Unable to save preferences. Previous settings retained.');}}
 const [guideDismissed,setGuideDismissed]=useState(null),[guideError,setGuideError]=useState(null);
 useEffect(()=>{try{setGuideDismissed(readGuideDismissed(Storage.getItemSync(GUIDE_KEY)));}catch{setGuideDismissed(true);}},[]);
 function skipGuide(){cancelAnchor();setGuideDismissed(true);try{Storage.setItemSync(GUIDE_KEY,'dismissed');setGuideError(null);}catch{setGuideError('Tutorial hidden for this session. Local preference could not be saved.');}}
 const guide=guideDismissed===false&&!model?.pending&&!busy?openingGuide(model?.view):null;
 const storyStyle=readingStyle(prefs),status=statusFields(model?.view);
 useEffect(()=>{let saved=null;try{const exists=previewExists();setHasSave(exists);if(exists){saved=openNativePreview('open');setProfile(saved.readProfile());}}catch{setError('Unable to inspect local preview storage safely. Existing data preserved.');}finally{saved?.close();}return ()=>{storeRef.current?.close();storeRef.current=null;};},[]);
 const {width}=useWindowDimensions();
 async function act(method){
  if(lock.current||!sessionRef.current)return;
  lock.current=true;setBusy(true);
  const generation=readingGeneration.current;
  const before=model?.passages??[];
  try{const next=await sessionRef.current[method]();
   if(generation===readingGeneration.current){
    queuedAnchor.current=firstAppendedPassage(before,next.passages);
    if(queuedAnchor.current)anchor.current=null;
   }
   setModel(next);
  }
  catch{setError('Unable to recover the session. Retry without submitting a new action.');}
  finally{lock.current=false;setBusy(false);}
 }
 async function openPreview(mode,useDraft=false){
  if(lock.current)return;
  if(sessionRef.current){setScreen('game');return;}
  lock.current=true;setBusy(true);setError(null);let store=null;
  try{
    store=openNativePreview(mode,mode==='create'&&useDraft?profileFromDraft(draft):null);
    const gateway=createM1aDemoGateway({store,fixture,routeCatalog});
    const session=createM1aPlayerSession({gateway,newCommandId:()=> 'M-'+randomUUID().replace(/-/g,''),renderPassage:novelPassage,projectJournal:projectB2Journal});
    const first=await session.refresh();
    if(!first.view)throw Error('initial view unavailable');
    setProfile(store.readProfile());storeRef.current=store;sessionRef.current=session;setHasSave(true);setModel(first);setScreen('game');
  }catch{store?.close();try{setHasSave(previewExists());}catch{setHasSave(null);}setError('Unable to open the local preview safely. Existing data was not reset.');}
  finally{lock.current=false;setBusy(false);}
 }
 const locked=busy||model?.busy||model?.pending;
 const dispatchPhone=(action,appId)=>{cancelAnchor();setPhoneScreen(old=>transitionPhone(old,action,appId));};
 useEffect(()=>{if(screen!=='game'||phoneScreen==='story')return;const sub=BackHandler.addEventListener('hardwareBackPress',()=>{setPhoneScreen(old=>transitionPhone(old,'back'));return true;});return ()=>sub.remove();},[screen,phoneScreen]);
 const showMenu=()=>{if(!lock.current){cancelAnchor();setPhoneScreen('story');setScreen('menu');}};
 const select=id=>{if(!lock.current)setModel(sessionRef.current.select(id));};
 const isGame=screen==='game';
 return <SafeAreaView style={[styles.safe,(screen==='title'||screen==='menu')&&styles.titleBg]} edges={['top','bottom','left','right']}>
  <StatusBar barStyle="light-content"/>
  {(screen==='title'||screen==='menu')&&<Fragments menu={screen==='menu'} motion={prefs.motion}/>}
  {screen==='title'&&<View style={styles.titleScreen}><Brand/><View style={styles.enterWrap}><Control label="ENTER" primary onPress={()=>setScreen('menu')}/></View></View>}
  {screen==='menu'&&<View style={styles.menu}>
    <Brand/><View style={styles.menuItems}>
     <View style={styles.menuRule}/>
     <MenuOption label="NEW GAME" kind="new" disabled={busy||hasSave!==false} onPress={()=>setScreen('preview')}/>
     <MenuOption label="CONTINUE" kind="continue" disabled={busy||hasSave!==true} onPress={()=>openPreview('open')}/>
     <View style={styles.menuRule}/>
     <MenuOption label="SAVED CHARACTERS" disabled={busy||hasSave===null} onPress={()=>setScreen('saves')}/>
     <MenuOption label="SETTINGS" disabled={busy} onPress={()=>setScreen('settings')}/>
    </View>
    <Text style={styles.note}>Developer preview · single local test world</Text>
    {!!error&&<Text accessibilityRole="alert" style={styles.note}>{error}</Text>}
    <MenuOption label="RETURN TO TITLE" kind="return" onPress={()=>setScreen('title')}/>
  </View>}
  {screen==='settings'&&<View style={styles.preview}><Brand/><Text style={styles.heading}>Settings</Text><Text style={styles.small}>Story text size</Text><View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'center',gap:6}}>{TEXT_SIZES.map(n=><Control key={n} compact label={String(n)} selected={prefs.textSize===n} onPress={()=>updatePrefs({textSize:n})}/>)}</View><Text style={[styles.paragraph,storyStyle]}>Your story unfolds through the choices you make.</Text><Control label={'Text alignment: '+(prefs.alignment==='justify'?'Justified':'Left')} onPress={()=>updatePrefs({alignment:prefs.alignment==='justify'?'left':'justify'})}/><Control label={'Menu animation: '+(prefs.motion?'On':'Off')} onPress={()=>updatePrefs({motion:!prefs.motion})}/><Text style={styles.note}>System reduced-motion settings always take priority. These preferences do not affect game time or saves.</Text>{!!prefsError&&<Text accessibilityRole="alert" style={styles.note}>{prefsError}</Text>}<Control label="Restore defaults" onPress={()=>updatePrefs(DEFAULT_PREFS)}/><Control label="Back" onPress={showMenu}/></View>}
  {screen==='saves'&&<View style={styles.preview}><Brand/><Text style={styles.heading}>Saved characters</Text><Text style={styles.paragraph}>{hasSave?(profile?profile.name+' · saved B2 preview':'Apartment B2 · saved test world'):'No local preview has been created.'}</Text>{hasSave&&<Control label="Open saved preview" primary disabled={busy} onPress={()=>openPreview('open')}/>}<Text style={styles.note}>Technical resume only. Three character slots and intentional rewind are not active.</Text>{!!error&&<Text accessibilityRole="alert" style={styles.note}>{error}</Text>}<Control label="Back" disabled={busy} onPress={showMenu}/></View>}
  {screen==='preview'&&<CharacterCreation draft={draft} setDraft={setDraft} step={step} setStep={setStep} onBack={showMenu} onTest={useDraft=>openPreview('create',useDraft)} busy={busy} error={error}/>}
  {isGame&&<View style={styles.game}>
    <View style={{flex:1}} pointerEvents={phoneScreen==='story'?'auto':'none'} importantForAccessibility={phoneScreen==='story'?'auto':'no-hide-descendants'} accessibilityElementsHidden={phoneScreen!=='story'}>
    <View style={styles.header}>
      <View style={styles.headerCol}><Text style={styles.small}>{model?.view?.date?.split(' ')[0]??'—'}</Text><Text style={styles.small}>{model?.view?.date?.split(' ')[1]??'—'}</Text></View>
      <View style={[styles.headerCol,{alignItems:'center'}]}><Text style={styles.small}>{model?.view?.ownStatus?.display_name??profile?.name??status.name??'—'}</Text><Text style={styles.small}>HP {status.health??'—'}</Text><Text style={styles.small}>{status.clean??'—'} CR · {status.dirty??'—'} DCR</Text></View>
      <View style={[styles.headerCol,{alignItems:'flex-end'}]}><Text style={styles.small}>{model?.view?.location??'Refresh required'}</Text></View>
    </View>
    <View style={styles.toolbar}>
      <Pressable accessibilityRole="button" accessibilityLabel="Open phone" onPress={()=>dispatchPhone('open')} style={styles.bubble}><View style={{width:16,height:25,borderRadius:3,borderColor:C.ink,borderWidth:1.5,alignItems:'center',justifyContent:'flex-end',paddingBottom:3}}><View style={{width:5,height:1,backgroundColor:C.ink}}/></View></Pressable>
      <Text style={styles.note}>TEST FIXTURE · LOCAL SAVE</Text>
      <Control label="Menu" compact disabled={busy} onPress={showMenu}/>
    </View>
    <View style={{flex:1}} onLayout={e=>setReadingHeight(e.nativeEvent.layout.height)}><FlatList ref={list} style={styles.list} contentContainerStyle={{paddingHorizontal:Math.max(16,(width-540)/2),paddingBottom:28}} data={model?.passages??[]} keyExtractor={item=>item.key}
      renderItem={({item})=><Text style={[styles.paragraph,storyStyle]}>{item.text}</Text>}
      ListHeaderComponent={<View onLayout={e=>{headerHeight.current=e.nativeEvent.layout.height;}}><Text style={[styles.paragraph,storyStyle]}>{OPENING}</Text></View>}
      onScrollToIndexFailed={onAnchorFailure}
      onViewableItemsChanged={onVisible}
      onContentSizeChange={()=>retryAnchor.current()}
      onScrollBeginDrag={cancelAnchor}
      ListFooterComponent={<View style={{minHeight:model?.passages?.length?readingHeight:0}}>
        {guide&&<View style={{paddingVertical:8}}>
          {!!guide.objective&&<Text style={styles.small}>Suggested objective: {guide.objective}</Text>}
          {!!guide.action&&<Text style={styles.note}>Available movement: {guide.action}</Text>}
          <Text style={styles.note}>{guide.instructions}</Text>
          <Control label="Skip tutorial" compact onPress={skipGuide}/>
        </View>}
        {!!guideError&&<Text accessibilityRole="alert" style={styles.note}>{guideError}</Text>}
        {(model?.view?.choices??[]).map(c=><Control key={c.id} label={c.label} selected={model.selected===c.id} disabled={!!locked} onPress={()=>select(c.id)}/>)}
        {model?.pending||!model?.view?<Control label={model?.pending?'Recover pending action':'Refresh'} primary disabled={busy} onPress={()=>act('refresh')}/>:<Control label="Continue" primary disabled={!!locked||!model?.selected} onPress={()=>act('continue')}/>}
        {!!(model?.notice||error)&&<Text accessibilityRole="alert" style={styles.note}>{model?.notice||error}</Text>}
        {busy&&<ActivityIndicator color={C.amber}/>}
      </View>}/></View>
    </View>
    {phoneScreen!=='story'&&<PhonePanel route={phoneScreen} dispatch={dispatchPhone} view={model?.view} profile={profile} journal={model?.journal}/>}
  </View>}
 </SafeAreaView>;
}
function Root(){return <SafeAreaProvider><App/></SafeAreaProvider>;}
const styles=StyleSheet.create({
 safe:{flex:1,backgroundColor:C.bg},titleBg:{backgroundColor:C.title},titleScreen:{flex:1,justifyContent:'center',paddingHorizontal:24,gap:40},menu:{flex:1,paddingHorizontal:28,justifyContent:'space-evenly'},menuItems:{gap:8},enterWrap:{alignSelf:'center',width:154},menuRule:{height:StyleSheet.hairlineWidth,backgroundColor:C.violet,opacity:.5,marginHorizontal:26},menuOption:{minHeight:48,justifyContent:'center',alignItems:'center'},menuText:{color:C.muted,fontSize:17,letterSpacing:2,textAlign:'center'},menuNew:{color:C.amber,fontSize:33,fontWeight:'900',letterSpacing:1},menuContinue:{color:C.ink,fontSize:27,fontWeight:'700',letterSpacing:0},menuReturn:{fontFamily:'monospace',fontSize:10,letterSpacing:2},
 brand:{alignItems:'center'},wordmark:{fontSize:46,fontWeight:'900',letterSpacing:-2,color:C.ink},underline:{height:2,width:'88%',backgroundColor:C.violet},control:{minHeight:48,padding:12,justifyContent:'center',alignItems:'center',borderBottomWidth:StyleSheet.hairlineWidth,borderColor:C.line,marginVertical:3},compact:{paddingHorizontal:8,paddingVertical:4},primary:{backgroundColor:C.amber,borderRadius:3,borderBottomWidth:0},selected:{backgroundColor:'#30233d',borderColor:C.violet,borderWidth:1,borderRadius:4},pressed:{opacity:.75},disabled:{opacity:.38},controlText:{color:C.ink,fontSize:16,fontWeight:'600',textAlign:'center'},primaryText:{color:'#151017',fontWeight:'800'},note:{color:C.muted,fontSize:12,textAlign:'center',padding:6},heading:{color:C.ink,fontWeight:'700',fontSize:20},preview:{flex:1,padding:24,justifyContent:'center',gap:15},game:{flex:1},header:{flexDirection:'row',gap:8,padding:12,borderBottomWidth:1,borderColor:C.line},headerCol:{flex:1},small:{fontSize:12,color:C.muted},toolbar:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:12},bubble:{width:48,height:48,borderWidth:1,borderColor:C.line,borderRadius:24,alignItems:'center',justifyContent:'center'},status:{padding:16,borderBottomWidth:1,borderColor:C.line},list:{flex:1},paragraph:{fontFamily:'serif',fontSize:18,lineHeight:29,textAlign:'justify',color:C.ink,marginVertical:14}
});
registerRootComponent(Root);
