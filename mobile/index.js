import React,{useEffect,useRef,useState} from 'react';
import {createStatusUiMemory} from './status_ui_memory.mjs';
import {registerRootComponent} from 'expo';
import {AccessibilityInfo,ActivityIndicator,Alert,Animated,AppState,BackHandler,Easing,FlatList,Image,Modal,Pressable,ScrollView,StatusBar,StyleSheet,Text,View,useWindowDimensions} from 'react-native';
import {SafeAreaProvider,SafeAreaView,useSafeAreaInsets} from 'react-native-safe-area-context';
import {frontLayout} from './front_layout.mjs';
import {storyActionRows,scenePanelHeight} from './story_reference_layout.mjs';
import {randomUUID} from 'expo-crypto';
import Storage from 'expo-sqlite/kv-store';
import {DEFAULT_PREFS,TEXT_SIZES,readPrefs,changePrefs,readingStyle,statusFields} from './player_preferences.mjs';
import {openNativePreview,previewExists} from './native_preview_store';
import {previewGatewayOptions,previewOpenDecision} from './preview_modes.mjs';
import {PREVIEW_MODES,pendingSummary,readySummary,inspectSavedPreview,saveExists,continueTarget,savedPreviewLabel,canCreatePreview,inspectPreviewSaves,inspectCreationAdmission} from './saved_previews.mjs';
import {previewIdentity} from './preview_store.mjs';
import {createPendingActionJournal} from './pending_action_journal.mjs';
import {createM1aDemoGateway} from '../tools/m1a_demo_gateway.mjs';
import {createM1aPlayerSession} from '../tools/m1a_player_session.mjs';
import {FRAGMENT_COUNT,GROUP_COUNT,fragmentSpec,motionSpec,initialPhase,motionEnabled} from './fragment_motion.mjs';
import {CharacterCreation} from './CharacterPanels';
import {PhonePanel} from './PhonePanel';
import {stageChronicleAction} from './chronicle_actions.mjs';
import {stageContactAction} from './contact_actions.mjs';
import {transitionPhone} from './phone_navigation.mjs';
import {novelPassage} from './b2_novel.mjs';
import {introductionPages,startIntroduction,nextIntroduction,storyOpening} from './b2_introduction.mjs';
import {GUIDE_KEY,readGuideDismissed,openingGuide} from './opening_guide.mjs';
import {newDraft,profileFromDraft,canSkipCreationProfile,profileForNewPreview} from './character_draft.mjs';
import fixture from '../data/npcs/m1a_synthetic.json';
import routeCatalog from '../data/world/local_route_design.json';

const C={bg:'#100e15',title:'#100b18',ink:'#e6e4ea',muted:'#d4c7e2',violet:'#b38be7',amber:'#d4a05b',line:'#493751'};
const words=["存在","ORIGIN","世界","011010","Χρόνος","生命","ÉVOLUTION","源","واقع","VOID","未来","存在する","意识","DESTINO","01","神","無限","MEMORY"];
const colors=["#6552b6","#d19a48","#8f879f","#51576f","#b78ee8"];
function Fragments({menu=false,motion=true}){
  const [bounds,setBounds]=useState({width:0,height:0});
  // Start static until accessibility preference is known.
  const [reduced,setReduced]=useState(null),[appState,setAppState]=useState(AppState.currentState);
  const phases=useRef(null);
  if(!phases.current)phases.current=Array.from({length:GROUP_COUNT},(_,i)=>new Animated.Value(initialPhase(i)));
  useEffect(()=>{
    let mounted=true,changed=false;
    const motion=AccessibilityInfo.addEventListener('reduceMotionChanged',v=>{changed=true;setReduced(v);});
    const app=AppState.addEventListener('change',v=>setAppState(v));
    AccessibilityInfo.isReduceMotionEnabled().then(v=>{if(mounted&&!changed)setReduced(v);}).catch(()=>{});
    setAppState(AppState.currentState);
    return ()=>{mounted=false;motion.remove();app.remove();};
  },[]);
  const animated=motionEnabled({preference:motion,reduced,appState,width:bounds.width,height:bounds.height});
  useEffect(()=>{
    if(!animated)return;
    let disposed=false;
    const runs=phases.current.map((phase,i)=>{
      const m=motionSpec(i,bounds.width,bounds.height),start=initialPhase(i);
      phase.setValue(start);
      const timing=duration=>Animated.timing(phase,{toValue:1,duration,easing:Easing.linear,useNativeDriver:true,isInteraction:false});
      const run={first:timing(Math.round(m.duration*(1-start))),loop:null};
      run.first.start(({finished})=>{
        if(!finished||disposed)return;
        phase.setValue(0);
        run.loop=Animated.loop(timing(m.duration),{resetBeforeIteration:true});
        run.loop.start();
      });
      return run;
    });
    return ()=>{disposed=true;for(const run of runs){run.first.stop();run.loop?.stop();}};
  },[animated,bounds.width,bounds.height]);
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
function Control({label,onPress,disabled=false,selected=false,primary=false,compact=false,story=false}){
 return <Pressable accessibilityRole="button" accessibilityState={{disabled,selected}} disabled={disabled} onPress={onPress} android_ripple={disabled?undefined:{color:primary?'#ffffff30':'#b38be733',borderless:false}} style={({pressed})=>[styles.control,compact&&styles.compact,story&&styles.storyControl,primary&&styles.primary,story&&primary&&styles.storyPrimary,selected&&styles.selected,pressed&&!disabled&&styles.pressed,disabled&&styles.disabled]}>
  <Text style={[styles.controlText,story&&styles.storyControlText,primary&&styles.primaryText]}>{label}</Text>
 </Pressable>;
}
const OWNER_MENU_ART=require('./assets/ui/menu-owner-10.png');
function FrontScreen({children,motion=true,primaryActions=[]}){
 const window=useWindowDimensions(),insets=useSafeAreaInsets();
 const [bounds,setBounds]=useState(null);
 const width=bounds?.width||window.width,height=bounds?.height||window.height;
 const art=frontLayout(Math.max(1,width-insets.left-insets.right),Math.max(1,height-insets.top-insets.bottom),window.fontScale||1);
 return <View style={styles.frontShell} onLayout={e=>{const {width,height}=e.nativeEvent.layout;setBounds(old=>old?.width===width&&old?.height===height?old:{width,height});}}>
  <StatusBar barStyle="light-content" translucent backgroundColor="transparent"/>
  <View pointerEvents="none" style={[StyleSheet.absoluteFillObject,{opacity:.22}]}><Fragments menu motion={motion}/></View>
  <SafeAreaView style={styles.frontSafe} edges={['top','bottom','left','right']}>
   <ScrollView style={styles.frontSafe} contentContainerStyle={styles.frontContent} keyboardShouldPersistTaps="handled">
    <View style={{minHeight:art.viewportHeight,justifyContent:'center',alignItems:'center'}}>
     <View style={{width:art.artWidth,height:art.artHeight,position:'relative'}}>
      <Image source={OWNER_MENU_ART} accessible accessibilityLabel="GODSEED" resizeMode="contain" style={{width:art.artWidth,height:art.artHeight}}/>
      {primaryActions.map((action,i)=>React.cloneElement(action,{key:action.props.label,artRect:art.rows[i],compactArt:!art.exact}))}
     </View>
    </View>
    {!art.exact&&<View style={styles.menu}>{primaryActions}</View>}
    <View style={styles.menu}>{children}</View>
   </ScrollView>
  </SafeAreaView>
 </View>;
}
function MenuOption({label,onPress,disabled=false,kind='secondary',artRect=null,compactArt=false}){
 if(artRect)return <Pressable accessible={!compactArt} importantForAccessibility={compactArt?'no':'yes'} accessibilityRole="button" accessibilityLabel={label} accessibilityHint={kind==='return'?'Leave the app':undefined} accessibilityState={{disabled}} disabled={disabled} onPress={onPress} style={({pressed})=>[{position:'absolute',left:artRect.left,top:artRect.top,width:artRect.width,height:artRect.height,borderRadius:4,overflow:'hidden',backgroundColor:disabled?'#100b1899':pressed&&!disabled?'#100b1859':'transparent'}]}/>;
 return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityHint={kind==='return'?'Leave the app':undefined} accessibilityState={{disabled}} disabled={disabled} onPress={onPress} android_ripple={disabled?undefined:{color:'#c5a7e33d',borderless:false}} style={({pressed})=>[styles.menuOption,kind==='enter'&&styles.enterWrap,kind==='new'&&styles.menuPrimary,disabled&&styles.disabled,pressed&&!disabled&&styles.menuPressed]}>
  {({pressed})=><Text style={[styles.menuText,kind==='new'&&styles.menuNew,kind==='continue'&&styles.menuContinue,kind==='return'&&styles.menuReturn,pressed&&!disabled&&styles.menuPressedText]}>{label.toLowerCase().replace(/(^| )\w/g,c=>c.toUpperCase())}</Text>}
 </Pressable>;
}
function Brand(){return <View style={styles.brand}><Text accessibilityRole="header" style={styles.wordmark}>GODSEED</Text><View style={styles.underline}/></View>;}
function App(){
 const [screen,setScreen]=useState('menu'),[model,setModel]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(null),[phoneScreen,setPhoneScreen]=useState('story');
 const [draft,setDraft]=useState(newDraft),[step,setStep]=useState(0),[creationMode,setCreationMode]=useState('legacy'),[creationOperation,setCreationOperation]=useState('create'),[canCompleteProfile,setCanCompleteProfile]=useState(false);
 const sessionRef=useRef(null),storeRef=useRef(null),activeMode=useRef(null),lock=useRef(false);
 const statusUiMemory=useRef(null);if(statusUiMemory.current===null)statusUiMemory.current=createStatusUiMemory();
 const [saves,setSaves]=useState(()=>({legacy:pendingSummary(),clock:pendingSummary()})),[profile,setProfile]=useState(null),[worldMode,setWorldMode]=useState(null);
 const hasSave=saveExists(saves.legacy),hasClockSave=saveExists(saves.clock);
 const canStart=mode=>!busy&&canCreatePreview(saves,mode,!!model?.pending);
 const resumeTarget=continueTarget(saves,activeMode.current,!!model?.pending);
 const saveAccess={exists:previewExists,open:m=>openNativePreview('open',null,m),readPending:m=>createPendingActionJournal(Storage,{worldMode:m,identity:previewIdentity(m)}).read()};
 const inspectMode=mode=>inspectSavedPreview(mode,saveAccess);
 function refreshSaves(){if(!lock.current)setSaves(inspectPreviewSaves(saveAccess));}
 function updateSaveSummary(mode,summary){setSaves(old=>({...old,[mode]:summary}));}
 const [prefs,setPrefs]=useState(()=>({...DEFAULT_PREFS})),[prefsError,setPrefsError]=useState(null);
 useEffect(()=>{try{setPrefs(readPrefs(Storage.getItemSync('godseed-ui-preferences-v1')));}catch{setPrefsError('Local preferences could not be read. Defaults in use.');}},[]);
 function updatePrefs(patch){try{const next=changePrefs(prefs,patch);Storage.setItemSync('godseed-ui-preferences-v1',JSON.stringify(next));setPrefs(next);setPrefsError(null);}catch{setPrefsError('Unable to save preferences. Previous settings retained.');}}
 const [introIndex,setIntroIndex]=useState(null),[introPresented,setIntroPresented]=useState(false);
 const [guideDismissed,setGuideDismissed]=useState(null),[guideError,setGuideError]=useState(null);
 useEffect(()=>{try{setGuideDismissed(readGuideDismissed(Storage.getItemSync(GUIDE_KEY)));}catch{setGuideDismissed(true);}},[]);
 function skipGuide(){setGuideDismissed(true);try{Storage.setItemSync(GUIDE_KEY,'dismissed');setGuideError(null);}catch{setGuideError('Tutorial hidden for this session. Local preference could not be saved.');}}
 const guide=guideDismissed===false&&!model?.pending&&!busy?openingGuide(model?.view,model?.journal):null;
 const storyStyle=readingStyle(prefs),status=statusFields(model?.view,profile);
 useEffect(()=>{refreshSaves();return ()=>{storeRef.current?.close();storeRef.current=null;};},[]);
 const {width,height,fontScale}=useWindowDimensions();
 async function act(method,arg){
  if(lock.current||!sessionRef.current)return;
  lock.current=true;setBusy(true);
  try{const next=await sessionRef.current[method](arg);setModel(next);if(next.view&&activeMode.current)updateSaveSummary(activeMode.current,readySummary(profile,!!next.pending));}
  catch{setError('Unable to recover the session. Retry without submitting a new action.');}
  finally{lock.current=false;setBusy(false);}
 }
 async function openPreview(mode,useDraft=false,targetMode='legacy'){
  if(lock.current)return;
  lock.current=true;setBusy(true);setError(null);let store=null;
  try{
    if(mode==='create'){
      const admission=inspectCreationAdmission(saveAccess,targetMode,!!sessionRef.current?.state().pending);
      setSaves(admission.saves);
      if(!admission.allowed){setError('New world creation blocked: local storage changed or an action needs recovery. Your draft and existing saves are preserved.');return;}
    }
    const decision=previewOpenDecision({activeMode:activeMode.current,pending:!!sessionRef.current?.state().pending,targetMode,operation:mode,exists:previewExists(targetMode)});
    if(decision==='resume'){setScreen(introIndex===null?'game':'intro');return;}
    if(decision==='deny'){setError('Preview unavailable or another world has an unresolved action. Return to that world to recover it.');return;}
    const pendingStore=createPendingActionJournal(Storage,{worldMode:targetMode,identity:previewIdentity(targetMode)});
    if(mode==='create'&&pendingStore.read()!==null)throw Error('existing pending journal preserved');
    store=openNativePreview(mode,mode==='create'?profileForNewPreview(targetMode,useDraft,draft):null,targetMode);
    const gateway=createM1aDemoGateway({store,fixture,routeCatalog,...previewGatewayOptions(targetMode)});
    const session=createM1aPlayerSession({gateway,newCommandId:()=> 'M-'+randomUUID().replace(/-/g,''),renderPassage:novelPassage,pendingStore,clockObjectives:targetMode==='clock'});
    const first=await session.refresh();
    if(!first.view)throw Error('initial view unavailable');
    const nextProfile=store.readProfile(),canComplete=store.canAttachProfile();
    // Do not discard the old host until the new world is validated.
    storeRef.current?.close();
    storeRef.current=store;sessionRef.current=session;activeMode.current=targetMode;store=null;
    statusUiMemory.current=createStatusUiMemory();
    setProfile(nextProfile);setCanCompleteProfile(canComplete);setWorldMode(targetMode);setPhoneScreen('story');
    updateSaveSummary(targetMode,readySummary(nextProfile,!!first.pending));
    const intro=startIntroduction(targetMode,nextProfile,first);setIntroIndex(intro);setIntroPresented(intro!==null);
    setModel(first);setScreen(intro===null?'game':'intro');
  }catch{store?.close();updateSaveSummary(targetMode,inspectMode(targetMode));setError('Unable to open the selected preview safely. Existing data was not reset.');}
  finally{lock.current=false;setBusy(false);}
 }
 const locked=busy||model?.busy||model?.pending;
 const storyOverlay=phoneScreen!=='story';
 function startProfileCompletion(){
  if(locked||lock.current||!canCompleteProfile||profile)return;
  setError(null);setCreationOperation('attach');setCreationMode(worldMode);setDraft(newDraft());setStep(0);setScreen('preview');
 }
 function finishProfileCompletion(){
  if(lock.current||sessionRef.current?.state().pending||!storeRef.current)return;
  lock.current=true;setBusy(true);setError(null);
  try{const chosen=storeRef.current.attachProfile(profileFromDraft(draft));setProfile(chosen);setCanCompleteProfile(false);updateSaveSummary(activeMode.current,readySummary(chosen));setCreationOperation('create');setScreen('game');setPhoneScreen('status');}
  catch{setError('Unable to complete this profile safely. Existing character and world data were preserved.');}
  finally{lock.current=false;setBusy(false);}
 }
 function cancelCreation(){if(creationOperation==='attach'){setCreationOperation('create');setError(null);setScreen('game');setPhoneScreen('status');}else showMenu();}
 const dispatchPhone=(action,appId)=>{setPhoneScreen(old=>transitionPhone(old,action,appId));};
 // Android Modal handles hardware Back through onRequestClose, not the background story handler.
 const showMenu=()=>{if(!lock.current){setPhoneScreen('story');setScreen('menu');}};
 const select=id=>{if(!storyOverlay&&!lock.current)setModel(sessionRef.current.select(id));};
 function chooseContact(id){
  if(lock.current||phoneScreen!=='threadline'||!sessionRef.current)return;
  const next=stageContactAction(sessionRef.current,id);
  if(next){setModel(next);dispatchPhone('close');}
  else setModel(sessionRef.current.state());
 }
 function chooseObjective(kind,id){
  if(lock.current||phoneScreen!=='chronicle'||!sessionRef.current)return;
  const next=stageChronicleAction(sessionRef.current,kind,id);
  if(next){setModel(next);dispatchPhone('close');}
  else setModel(sessionRef.current.state());
 }
 const introPage=introductionPages(profile?.background)[introIndex]??null;
 const isGame=screen==='game'||(screen==='intro'&&!introPage);
 const openingText=storyOpening(introPresented);
 const referenceActions=storyActionRows(model?.view);
 const sceneHeight=scenePanelHeight(Math.max(1,width),Math.max(1,height),fontScale||1);
 function advanceIntro(expected){
  if(busy||lock.current||screen!=='intro'||!introPage)return;
  setIntroIndex(current=>nextIntroduction(current,expected,profile?.background));
 }
 useEffect(()=>{if(screen==='intro'&&introIndex===null)setScreen('game');},[screen,introIndex]);
 useEffect(()=>{if(screen!=='intro')return;const sub=BackHandler.addEventListener('hardwareBackPress',()=>{showMenu();return true;});return ()=>sub.remove();},[screen]);
 function exitMenu(){if(!lock.current&&!locked)BackHandler.exitApp();return true;}
 useEffect(()=>{if(screen!=='menu')return;const sub=BackHandler.addEventListener('hardwareBackPress',exitMenu);return ()=>sub.remove();},[screen,locked]);
 if(screen==='menu')return <FrontScreen motion={prefs.motion} primaryActions={[
    <MenuOption label="NEW GAME" kind="new" disabled={!canStart('clock')} onPress={()=>{if(!canStart('clock'))return;setCreationOperation('create');setCreationMode('clock');setDraft(newDraft());setStep(0);setScreen('preview');}}/>,
    <MenuOption label="CONTINUE" kind="continue" disabled={busy||!resumeTarget} onPress={()=>resumeTarget==='choose'?setScreen('saves'):openPreview('open',false,resumeTarget)}/>,
    <MenuOption label="SETTINGS" disabled={busy} onPress={()=>setScreen('settings')}/>,
    <MenuOption label="EXIT" kind="return" disabled={!!locked} onPress={exitMenu}/>
  ]}>
    <View style={styles.menuItems}>
     <MenuOption label="SAVED CHARACTERS" disabled={busy} onPress={()=>setScreen('saves')}/>
     <MenuOption label="TEST WORLDS" disabled={busy} onPress={()=>setScreen('clock-preview')}/>
    </View>
    <Text style={styles.note}>New Game opens the NPC-enabled preview. Legacy saves remain available in Test Worlds.</Text>
    {!!error&&<Text accessibilityRole="alert" style={styles.note}>{error}</Text>}
  </FrontScreen>;
 return <SafeAreaView style={styles.safe} edges={['top','bottom','left','right']}>
  <StatusBar barStyle="light-content"/>
  {screen==='clock-preview'&&<View style={styles.preview}><Brand/><Text style={styles.heading}>Test worlds</Text><Text style={styles.paragraph}>NPC-enabled world</Text><Text style={styles.note}>Conversations, contacts, fictional time and optional objectives.</Text><Control label="Create NPC-enabled world" primary disabled={!canStart('clock')} onPress={()=>{if(!canStart('clock'))return;setCreationOperation('create');setCreationMode('clock');setDraft(newDraft());setStep(0);setScreen('preview');}}/><Control label="Resume NPC-enabled world" disabled={busy||hasClockSave!==true||!!model?.pending&&activeMode.current!=='clock'} onPress={()=>openPreview('open',false,'clock')}/><Text style={styles.heading}>Legacy B2 preview</Text><Text style={styles.note}>Separate earlier movement fixture; existing saves are not converted.</Text><Control label="Create legacy test" disabled={!canStart('legacy')} onPress={()=>{if(!canStart('legacy'))return;setCreationOperation('create');setCreationMode('legacy');setDraft(newDraft());setStep(0);setScreen('preview');}}/><Control label="Resume legacy test" disabled={busy||hasSave!==true||!!model?.pending&&activeMode.current!=='legacy'} onPress={()=>openPreview('open',false,'legacy')}/>{!!error&&<Text accessibilityRole="alert" style={styles.note}>{error}</Text>}<Control label="Back" disabled={busy} onPress={showMenu}/></View>}
  {screen==='settings'&&<View style={styles.preview}><Brand/><Text style={styles.heading}>Settings</Text><Text style={styles.small}>Story text size</Text><View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'center',gap:6}}>{TEXT_SIZES.map(n=><Control key={n} compact label={String(n)} selected={prefs.textSize===n} onPress={()=>updatePrefs({textSize:n})}/>)}</View><Text style={[styles.paragraph,storyStyle]}>Your story unfolds through the choices you make.</Text><Control label={'Text alignment: '+(prefs.alignment==='justify'?'Justified':'Left')} onPress={()=>updatePrefs({alignment:prefs.alignment==='justify'?'left':'justify'})}/><Control label={'Menu animation: '+(prefs.motion?'On':'Off')} onPress={()=>updatePrefs({motion:!prefs.motion})}/><Text style={styles.note}>System reduced-motion settings always take priority. These preferences do not affect game time or saves.</Text>{!!prefsError&&<Text accessibilityRole="alert" style={styles.note}>{prefsError}</Text>}<Control label="Restore defaults" onPress={()=>updatePrefs(DEFAULT_PREFS)}/><Control label="Back" onPress={showMenu}/></View>}
  {screen==='saves'&&<View style={styles.preview}><Brand/><Text style={styles.heading}>Saved characters</Text>
   {PREVIEW_MODES.map(mode=><View key={mode}><Text style={styles.heading}>{mode==='legacy'?'B2 preview':'NPC clock test'}</Text><Text style={styles.paragraph}>{savedPreviewLabel(saves[mode])}</Text>{saves[mode].profile&&<Text style={styles.small}>Starting age: {saves[mode].profile.age}</Text>}{saves[mode].state==='ready'&&saves[mode].recovery&&<Text style={styles.note}>Pending action recorded. Open this world to inspect and recover it.</Text>}{saves[mode].state==='ready'&&<Control label={(activeMode.current===mode&&model?.pending)||saves[mode].recovery?'Recover this world':'Open saved character'} primary disabled={busy||!!model?.pending&&activeMode.current!==mode} onPress={()=>openPreview('open',false,mode)}/>}</View>)}
   {!!model?.pending&&<Text style={styles.note}>Recover the pending action in the active world before switching.</Text>}
   <Text style={styles.note}>Two isolated developer worlds. Three character slots and intentional rewind are not active.</Text>{!!error&&<Text accessibilityRole="alert" style={styles.note}>{error}</Text>}<Control label="Refresh saved characters" disabled={busy} onPress={refreshSaves}/><Control label="Back" disabled={busy} onPress={showMenu}/></View>}
  {screen==='preview'&&<CharacterCreation draft={draft} setDraft={setDraft} step={step} setStep={setStep} onBack={cancelCreation} completing={creationOperation==='attach'} allowProfileSkip={canSkipCreationProfile(creationMode,creationOperation==='attach')} onTest={useDraft=>creationOperation==='attach'?finishProfileCompletion():openPreview('create',useDraft,creationMode)} busy={busy} error={error}/>}
  {screen==='intro'&&introPage&&<View style={styles.game}>
    <View style={styles.toolbar}><Text style={styles.small}>Introduction</Text><Control label="Menu" compact disabled={busy} onPress={showMenu}/></View>
    <ScrollView key={introPage.id} style={styles.list} contentContainerStyle={{paddingHorizontal:Math.max(16,(width-540)/2),paddingBottom:28}}>
      <Text style={[styles.paragraph,storyStyle]}>{introPage.text}</Text>
      <Control label="Continue" primary disabled={busy} onPress={()=>advanceIntro(introIndex)}/>
    </ScrollView>
  </View>}
  {isGame&&<View style={styles.game}>
    <View style={{flex:1}} pointerEvents={phoneScreen==='story'?'auto':'none'} importantForAccessibility={phoneScreen==='story'?'auto':'no-hide-descendants'} accessibilityElementsHidden={phoneScreen!=='story'}>
    <Image source={require('./assets/ui/story-wordmark.webp')} accessible accessibilityLabel="GODSEED" resizeMode="contain" style={styles.storyWordmark}/>
    <View style={[styles.header,styles.storyHeader]}>
      <View style={styles.headerCol}><Text style={styles.storyMeta}>DATE & TIME</Text><Text style={styles.storyValue}>{model?.view?.date??'—'}</Text></View>
      <View style={[styles.headerCol,styles.storyHeaderCenter]}><Text style={styles.storyValue}>{model?.view?.ownStatus?.display_name??profile?.name??status.name??'—'}</Text><Text style={styles.storyMeta}>HP {status.health??'—'}</Text><Text style={styles.small}>{status.clean??'—'} CR · {status.dirty??'—'} DCR</Text></View>
      <View style={[styles.headerCol,{alignItems:'flex-end'}]}><Text style={styles.storyMeta}>LOCATION</Text><Text style={[styles.storyValue,{textAlign:'right'}]}>{model?.view?.location??'Refresh required'}</Text></View>
    </View>
    <View style={[styles.toolbar,styles.storyToolbar]}>
      <Control label="Status" story compact disabled={storyOverlay} onPress={()=>dispatchPhone('direct-status')}/>
      <Control label="Phone" story compact disabled={storyOverlay} onPress={()=>dispatchPhone('open')}/>
      <View style={{flex:1}}/>
      <Control label="Menu" story compact disabled={storyOverlay||busy} onPress={showMenu}/>
    </View>
    <View style={[styles.sceneFrame,{height:sceneHeight,marginHorizontal:Math.max(16,(width-540)/2)}]}>
      {model?.view?.location==='Apartment B2'?<Image source={require('./assets/ui/apartment-b2-reference.webp')} resizeMode="cover" accessibilityLabel="Apartment B2 reference illustration" accessible style={styles.sceneArt}/>:<Text style={styles.sceneUnavailable}>{model?.view?.location??'Location unavailable'}</Text>}
    </View>
    <View style={{flex:1}}><FlatList scrollEnabled={!storyOverlay} style={styles.list} contentContainerStyle={{paddingHorizontal:Math.max(16,(width-540)/2),paddingBottom:28}} data={model?.passages??[]} keyExtractor={item=>item.key}
      renderItem={({item})=><Text style={[styles.paragraph,storyStyle]}>{item.text}</Text>}
      ListHeaderComponent={<View>
        <Text style={styles.storySectionTitle}>Story</Text>
        {openingText!==null&&<Text style={[styles.paragraph,storyStyle]}>{openingText}</Text>}
      </View>}
      ListFooterComponent={<View style={styles.storyActions}>
        {guide&&<View style={{paddingVertical:8}}>
          {!!guide.objective&&<Text style={styles.small}>Suggested objective: {guide.objective}</Text>}
          {!!guide.action&&<Text style={styles.note}>Available movement: {guide.action}</Text>}
          <Text style={styles.note}>{guide.instructions}</Text>
          <Control label="Skip tutorial" compact disabled={storyOverlay} onPress={skipGuide}/>
        </View>}
        {!!guideError&&<Text accessibilityRole="alert" style={styles.note}>{guideError}</Text>}
        {!!referenceActions.reference.length&&<Text style={styles.storySectionTitle}>Actions</Text>}
        {referenceActions.reference.map(a=><Control key={a.key} label={a.label} story selected={a.kind==='choice'&&model?.selected===a.choiceId} disabled={storyOverlay||(a.kind==='choice'&&!!locked)} onPress={()=>{if(a.kind==='phone'){dispatchPhone('open');return;}if(a.kind==='unavailable'){Alert.alert(a.label,a.message);return;}select(a.choiceId);}}/>)}
        {!!referenceActions.additional.length&&<Text style={styles.storySectionTitle}>{referenceActions.reference.length?'Other available actions':'Available actions'}</Text>}
        {referenceActions.additional.map(c=><Control key={c.id} label={c.label} story selected={model?.selected===c.id} disabled={storyOverlay||!!locked} onPress={()=>select(c.id)}/>)}
        {!model?.pending&&model?.view?.choices.find(c=>c.id===model.selected)?.consequence&&<Text style={styles.note}>{model.view.choices.find(c=>c.id===model.selected).consequence}</Text>}
        {model?.pending||!model?.view?<Control label={model?.pending?'Recover pending action':'Refresh'} story primary disabled={storyOverlay||busy} onPress={()=>act('refresh')}/>:<Control label="Continue" story primary disabled={storyOverlay||!!locked||!model?.selected} onPress={()=>act('continue')}/>}
        {!!(model?.notice||error)&&<Text accessibilityRole="alert" style={styles.note}>{model?.notice||error}</Text>}
        {busy&&<ActivityIndicator color={C.amber}/>}
        <Text style={styles.note}>{worldMode==='clock'?'NPC CLOCK TEST · LOCAL SAVE':'TEST FIXTURE · LOCAL SAVE'}</Text>
      </View>}/></View>
    </View>
    {storyOverlay&&<Modal visible animationType="none" transparent={false} statusBarTranslucent navigationBarTranslucent onRequestClose={()=>dispatchPhone('back')}><SafeAreaProvider><SafeAreaView style={styles.safe} edges={['top','bottom','left','right']}><PhonePanel statusMemory={statusUiMemory.current} route={phoneScreen} dispatch={dispatchPhone} view={model?.view} profile={profile} journal={model?.journal} map={model?.map} contacts={model?.contacts} whisper={model?.whisper} busy={busy||model?.busy} pending={model?.pending} notice={model?.notice||error} onChooseObjective={chooseObjective} onChooseContact={chooseContact} onSend={id=>act('send',id)} onMove={id=>act('move',id)} onRecover={()=>act('refresh')} onCompleteProfile={canCompleteProfile&&!locked&&!profile?startProfileCompletion:null} onMenu={!locked?showMenu:null}/></SafeAreaView></SafeAreaProvider></Modal>}
  </View>}
 </SafeAreaView>;
}
function Root(){return <SafeAreaProvider><App/></SafeAreaProvider>;}
const styles=StyleSheet.create({
 storyWordmark:{width:'100%',height:32},storyHeader:{marginHorizontal:8,borderWidth:1,borderColor:'#9b805e',borderRadius:6,backgroundColor:'#1d1727',padding:9},storyHeaderCenter:{alignItems:'center',borderLeftWidth:StyleSheet.hairlineWidth,borderRightWidth:StyleSheet.hairlineWidth,borderColor:'#65546e',paddingHorizontal:6},storyMeta:{fontSize:10,letterSpacing:.4,color:'#d2b88d'},storyValue:{fontFamily:'serif',fontSize:14,color:'#f1e9db'},storyToolbar:{paddingHorizontal:12,gap:6,paddingVertical:4},storyControl:{borderWidth:1,borderBottomWidth:1,borderColor:'#8b729c',borderRadius:4,backgroundColor:'#21192d',minHeight:52,overflow:'hidden'},storyControlText:{fontFamily:'serif',fontSize:17},storyPrimary:{backgroundColor:'#d4a05b',borderColor:'#f2d3a0',borderBottomWidth:1,minHeight:56,marginTop:12},sceneFrame:{marginTop:6,overflow:'hidden',borderWidth:1,borderColor:'#b49a70',borderRadius:8,backgroundColor:'#1d1727',justifyContent:'center',alignItems:'center'},sceneArt:{width:'100%',height:'100%'},sceneUnavailable:{fontFamily:'serif',fontSize:14,color:C.muted,textAlign:'center',padding:8},storySectionTitle:{color:'#e1c294',fontFamily:'serif',fontSize:19,marginTop:12,paddingBottom:7,borderBottomWidth:1,borderColor:'#65546e'},storyActions:{paddingTop:6,paddingBottom:8},
 safe:{flex:1,backgroundColor:C.bg},frontShell:{flex:1,backgroundColor:C.title,overflow:'hidden'},frontSafe:{flex:1},frontContent:{flexGrow:1,paddingBottom:18},titleScreen:{alignItems:'center',marginTop:8,paddingHorizontal:16,paddingBottom:20},menu:{gap:8,alignSelf:'center',width:'84%',maxWidth:360,marginTop:8,paddingBottom:12},menuItems:{gap:8},enterWrap:{width:'86%',maxWidth:340,borderColor:'#d2b88d',backgroundColor:'#34253e'},menuOption:{position:'relative',minHeight:56,justifyContent:'center',alignItems:'center',paddingHorizontal:14,paddingVertical:12,backgroundColor:'#21192d',borderWidth:1,borderColor:'#8b729c',borderRadius:4,overflow:'hidden'},menuPrimary:{borderColor:'#d2b88d',backgroundColor:'#34253e'},menuPressed:{backgroundColor:'#513866',borderColor:'#f0d4a2'},menuPressedText:{color:'#fff2cf'},menuText:{color:'#f1e9db',fontFamily:'serif',fontSize:18,letterSpacing:.5,textAlign:'center'},menuNew:{color:'#f1dec1',fontWeight:'700'},menuContinue:{color:'#f1e9db'},menuReturn:{fontSize:16},
 brand:{alignItems:'center'},wordmark:{fontSize:46,fontWeight:'900',letterSpacing:-2,color:C.ink},underline:{height:2,width:'88%',backgroundColor:C.violet},control:{minHeight:48,padding:12,justifyContent:'center',alignItems:'center',borderBottomWidth:StyleSheet.hairlineWidth,borderColor:C.line,marginVertical:3},compact:{paddingHorizontal:8,paddingVertical:4},primary:{backgroundColor:C.amber,borderRadius:3,borderBottomWidth:0},selected:{backgroundColor:'#30233d',borderColor:C.violet,borderWidth:1,borderRadius:4},pressed:{opacity:.75},disabled:{opacity:.38},controlText:{color:C.ink,fontSize:16,fontWeight:'600',textAlign:'center'},primaryText:{color:'#151017',fontWeight:'800'},note:{color:C.muted,fontSize:12,textAlign:'center',padding:6},heading:{color:C.ink,fontWeight:'700',fontSize:20},preview:{flex:1,padding:24,justifyContent:'center',gap:15},game:{flex:1},header:{flexDirection:'row',gap:8,padding:12,borderBottomWidth:1,borderColor:C.line},headerCol:{flex:1},small:{fontSize:12,color:C.muted},toolbar:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:12},bubble:{width:48,height:48,borderWidth:1,borderColor:C.line,borderRadius:24,alignItems:'center',justifyContent:'center'},status:{padding:16,borderBottomWidth:1,borderColor:C.line},list:{flex:1},paragraph:{fontFamily:'serif',fontSize:18,lineHeight:29,textAlign:'justify',color:C.ink,marginVertical:14}
});
registerRootComponent(Root);
