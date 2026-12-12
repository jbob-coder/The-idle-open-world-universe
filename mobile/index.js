import React,{useEffect,useRef,useState} from 'react';
import {createStatusUiMemory} from './status_ui_memory.mjs';
import {registerRootComponent} from 'expo';
import {ActivityIndicator,BackHandler,FlatList,Modal,Pressable,ScrollView,StatusBar,StyleSheet,Text,View,useWindowDimensions} from 'react-native';
import {SafeAreaProvider,SafeAreaView} from 'react-native-safe-area-context';
import {scenePanelHeight} from './story_reference_layout.mjs';
import {getP02ReviewApp} from './native_p02_review_app.js';
import {DEFAULT_PREFS,readPrefs,changePrefs,readingStyle,readingColors,statusFields} from './player_preferences.mjs';
import {SettingsPanel} from './SettingsPanel';
import {ActionCatalogPanel} from './ActionCatalogPanel';
import {CombatContext} from './CombatContext';
import {combatContext} from './combat_context.mjs';
import {catalogRows,shortcutRows,canSelectCatalogRow,actionTimeLabel} from './scoped_action_catalog.mjs';
import {AgeFreeCharacterCreation} from './CharacterPanels';
import {PhonePanel} from './PhonePanel';
import {stageChronicleAction} from './chronicle_actions.mjs';
import {stageContactAction} from './contact_actions.mjs';
import {transitionGamePanel,titleReturnAllowed} from './game_panel_navigation.mjs';
import {introductionPages,startIntroduction,nextIntroduction,storyOpening} from './b2_introduction.mjs';
import {GUIDE_KEY,readGuideDismissed,openingGuide} from './opening_guide.mjs';
import {newAgeFreeDraft,ageFreeStages} from './age_free_creation.mjs';
import {PRE_GAME_SCREENS,pregameBackTarget} from './pregame_navigation.mjs';

const C={bg:'#111',title:'#111',ink:'#eee',muted:'#ccc',violet:'#aaa',amber:'#ddd',line:'#777'};
function Control({label,onPress,disabled=false,selected=false,primary=false,compact=false,story=false}){
 return <Pressable accessibilityRole="button" accessibilityState={{disabled,selected}} disabled={disabled} onPress={onPress} android_ripple={disabled?undefined:{color:primary?'#ffffff30':'#ffffff33',borderless:false}} style={({pressed})=>[styles.control,compact&&styles.compact,story&&styles.storyControl,primary&&styles.primary,story&&primary&&styles.storyPrimary,selected&&styles.selected,pressed&&!disabled&&styles.pressed,disabled&&styles.disabled]}>
  <Text style={[styles.controlText,story&&styles.storyControlText,primary&&styles.primaryText]}>{label}</Text>
 </Pressable>;
}
function AssetSlot({label,style}){return <View style={[styles.assetSlot,style]}><Text style={styles.note}>{label}</Text></View>;}
function FrontScreen({children,primaryActions=[]}){
 return <SafeAreaView style={styles.bookSafe} edges={['top','bottom','left','right']}>
  <StatusBar barStyle="dark-content"/>
  <ScrollView style={styles.list} contentContainerStyle={styles.bookFront} keyboardShouldPersistTaps="handled">
   <Text accessibilityRole="header" style={styles.bookWordmark}>GODSEED</Text>
   <View style={styles.bookMenu}>{primaryActions}</View>
   {children}
  </ScrollView>
 </SafeAreaView>;
}
function MenuOption({number,label,onPress,disabled=false}){
 return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{disabled}} disabled={disabled} onPress={onPress} style={({pressed})=>[styles.bookOption,pressed&&!disabled&&styles.bookPressed,disabled&&styles.bookDisabled]}>
  <Text accessible={false} style={styles.bookNumber}>{number}.</Text>
  <Text style={styles.bookLabel}>{label}</Text>
 </Pressable>;
}
function Brand(){return <View style={styles.brand}><Text accessibilityRole="header" style={styles.wordmark}>GODSEED</Text><View style={styles.underline}/></View>;}
function App(){
 const [screen,setScreen]=useState('menu'),[model,setModel]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(null),[phoneScreen,setPhoneScreen]=useState('story');
 const [draft,setDraft]=useState(newAgeFreeDraft),[step,setStep]=useState(0),[creationOrigin,setCreationOrigin]=useState('menu');
 const [historyOpen,setHistoryOpen]=useState(false),[shellOverlay,setShellOverlay]=useState(null);
 const [reviewState,setReviewState]=useState('checking'),[profile,setProfile]=useState(null),[savedName,setSavedName]=useState(null);
 const reviewRef=useRef(null),sessionRef=useRef(null),lock=useRef(false),actionRecovery=useRef(false);
 const [actionRecoveryRequired,setActionRecoveryRequired]=useState(false);
 const app=getP02ReviewApp();
 if(reviewRef.current===null)reviewRef.current=app.controller;
 const statusUiMemory=useRef(null);if(statusUiMemory.current===null)statusUiMemory.current=createStatusUiMemory();
 const worldMode='clock';
 const canStart=!busy&&reviewState==='missing',canResume=!busy&&reviewState==='present';
 const refreshSaves=()=>{if(!lock.current){const summary=reviewRef.current.menuSummary();setSavedName(summary.name);setReviewState(summary.state);}};
 function startCreation(){
  if(lock.current||busy||!['menu','clock-preview'].includes(screen)||(screen==='clock-preview'&&__DEV__!==true)||reviewRef.current.availability()!=='missing')return;
  setCreationOrigin(screen);setError(null);setDraft(newAgeFreeDraft());setStep(0);setScreen('preview');
 }
 const [prefs,setPrefs]=useState(()=>({...DEFAULT_PREFS})),[prefsError,setPrefsError]=useState(null);
 const prefsRef=useRef(prefs);
 function updatePrefs(patch){if(lock.current)return;try{const store=app.settings();if(!store)throw Error('settings unavailable');const next=changePrefs(prefsRef.current,patch);store.setItemSync('godseed-ui-preferences-v1',JSON.stringify(next));prefsRef.current=next;setPrefs(next);setPrefsError(null);}catch{setPrefsError('Unable to verify saved preferences. Further writes may be blocked.');}}
 const [introIndex,setIntroIndex]=useState(null),[introPresented,setIntroPresented]=useState(false);
 const [guideDismissed,setGuideDismissed]=useState(null),[guideError,setGuideError]=useState(null);
 function skipGuide(){setGuideDismissed(true);try{const store=app.settings();if(!store)throw Error('settings unavailable');store.setItemSync(GUIDE_KEY,'dismissed');setGuideError(null);}catch{setGuideError('Tutorial hidden for this session. Local preference could not be verified.');}}
 const guide=guideDismissed===false&&!model?.pending&&!busy?openingGuide(model?.view,model?.journal):null;
 const storyStyle={...readingStyle(prefs),...readingColors(prefs)},status=statusFields(model?.view,profile);
 useEffect(()=>{
  refreshSaves();
  try{const store=app.settings();if(!store)throw Error('settings unavailable');const restored=readPrefs(store.getItemSync('godseed-ui-preferences-v1'));prefsRef.current=restored;setPrefs(restored);setGuideDismissed(readGuideDismissed(store.getItemSync(GUIDE_KEY)));}catch{setPrefsError(app.settingsError()??'Preferences unavailable. Defaults in use.');setGuideDismissed(true);}
  return ()=>{
   // Only clean closure. Never discard an unresolved action or take over a stale lease.
   if(reviewRef.current.state()==='active'&&reviewRef.current.retained()&&!lock.current){
    try{reviewRef.current.close();sessionRef.current=null;}catch{}
   }
  };
 },[]);
 const {width,height,fontScale}=useWindowDimensions();
 function reportActionFailure(){
  actionRecovery.current=true;setActionRecoveryRequired(true);
  try{setModel(sessionRef.current.state());}catch{setModel(null);}
  setReviewState(reviewRef.current.availability());
  setError('Unable to recover the session. Do not submit another action until recovery succeeds.');
 }
 async function act(method,arg){
  if(lock.current||!sessionRef.current||reviewRef.current.state()!=='active'||reviewRef.current.initializationPending()||(actionRecovery.current||model?.recoveryRequired)&&method!=='refresh')return;
  lock.current=true;setBusy(true);setError(null);
  try{const next=await sessionRef.current[method](arg);setModel(next);if(method==='refresh'&&next.view&&!next.pending&&!next.busy&&next.recoveryRequired===false){actionRecovery.current=false;setActionRecoveryRequired(false);}}
  catch{reportActionFailure();}
  finally{lock.current=false;setBusy(false);}
 }
 function publishOpened(opened){
  sessionRef.current=reviewRef.current.session();
  if(!['open','resume','recovery'].includes(opened?.status))throw Error('world admission blocked');
  if(!sessionRef.current||!opened.profile||!opened.model)throw Error('retained world incomplete');
  const first=opened.model,nextProfile=opened.profile;
  actionRecovery.current=false;setActionRecoveryRequired(false);
    statusUiMemory.current=createStatusUiMemory();
    setProfile(nextProfile);setPhoneScreen('story');setHistoryOpen(false);setShellOverlay(null);setReviewState('active');
  const intro=opened.status==='recovery'?null:startIntroduction(worldMode,nextProfile,first);setIntroIndex(intro);
  setIntroPresented(intro!==null||introductionPages(nextProfile.background).length>0);
  setModel(first);setScreen(intro===null?'game':'intro');
 }
 async function openReview(mode,chosen=null){
  if(lock.current||reviewRef.current.retained())return;
  lock.current=true;setBusy(true);setError(null);setSavedName(null);
  try{
    const required=mode==='create'?'missing':'present';
    if(reviewRef.current.availability()!==required)throw Error('review admission changed');
    const opened=mode==='create'?await reviewRef.current.create(chosen,draft):await reviewRef.current.open();
    publishOpened(opened);
  }catch{
    sessionRef.current=reviewRef.current.session();
    setReviewState(reviewRef.current.availability());
    setError('World admission incomplete. Existing files and retained session are preserved; no automatic retry or reset.');
  }finally{lock.current=false;setBusy(false);}
 }
 async function retryRetainedInitialization(){
  if(lock.current||reviewRef.current.state()!=='active'||!reviewRef.current.retained())return;
  lock.current=true;setBusy(true);setError(null);
  try{publishOpened(await reviewRef.current.retryInitialRefresh());}
  catch{sessionRef.current=reviewRef.current.session();setReviewState(reviewRef.current.availability());setError('Retained initialization remains unresolved. No new world was opened.');}
  finally{lock.current=false;setBusy(false);}
 }
 const locked=busy||model?.busy||model?.pending||model?.recoveryRequired||actionRecoveryRequired||reviewState==='blocked'||reviewRef.current.initializationPending();
 const panelOpen=phoneScreen!=='story',storyOverlay=panelOpen||shellOverlay!==null||historyOpen;
 const dispatchPhone=(action,appId)=>{setPhoneScreen(old=>transitionGamePanel(old,action,appId));};
 // Android Modal handles hardware Back through onRequestClose, not the background story handler.
 const showMenu=()=>{
  if(lock.current||actionRecovery.current||reviewRef.current.state()==='blocked')return;
  if(reviewRef.current.retained()){
   try{
    reviewRef.current.close();
    sessionRef.current=null;setModel(null);setProfile(null);setIntroIndex(null);setIntroPresented(false);
   }catch{
    setReviewState(reviewRef.current.availability());
    setError('Cannot close the review world safely. Recover any pending action before returning to Menu.');
    return;
   }
  }
  setReviewState(reviewRef.current.availability());setPhoneScreen('story');setHistoryOpen(false);setShellOverlay(null);setScreen('menu');
 };
 function pregameBack(){
  const target=pregameBackTarget({screen,step,stageCount:ageFreeStages.length,origin:creationOrigin,busy:!!locked,localLock:lock.current,recovery:actionRecovery.current,retained:reviewRef.current.retained(),authority:reviewRef.current.state(),development:__DEV__===true});
  if(target){if(target.step!==null)setStep(target.step);if(target.screen!==screen)setScreen(target.screen);}
  return true;
 }
 const select=(id,fromCatalog=false)=>{const permitted=fromCatalog?shellOverlay==='catalog'&&!panelOpen&&!historyOpen:!storyOverlay;if(permitted&&!lock.current){if(!actionRecovery.current&&!locked&&sessionRef.current&&reviewRef.current.state()==='active'&&canSelectCatalogRow(model?.view,id)){
  try{const next=sessionRef.current.select(id);setModel(next);if(fromCatalog&&next.selected===id&&!next.pending&&!next.recoveryRequired)setShellOverlay(null);}catch{reportActionFailure();}
 }}};
 function chooseContact(id){
  if(lock.current||actionRecovery.current||locked||reviewRef.current.state()!=='active'||phoneScreen!=='threadline'||!sessionRef.current)return;
  try{
   const next=stageContactAction(sessionRef.current,id);
   if(next){setModel(next);setHistoryOpen(false);dispatchPhone('close');}
   else setModel(sessionRef.current.state());
  }catch{reportActionFailure();}
 }
 function chooseObjective(kind,id){
  if(lock.current||actionRecovery.current||locked||reviewRef.current.state()!=='active'||phoneScreen!=='chronicle'||!sessionRef.current)return;
  try{
   const next=stageChronicleAction(sessionRef.current,kind,id);
   if(next){setModel(next);setHistoryOpen(false);dispatchPhone('close');}
   else setModel(sessionRef.current.state());
  }catch{reportActionFailure();}
 }
 const introPage=introductionPages(profile?.background)[introIndex]??null;
 const isGame=screen==='game'||(screen==='intro'&&!introPage);
 const openingText=storyOpening(introPresented);
 const availableActions=catalogRows(model?.view),shortcuts=shortcutRows(availableActions);
 const passages=model?.passages??[],latest=passages[passages.length-1],selectedAction=availableActions.find(c=>c.id===model?.selected);
 const sceneHeight=scenePanelHeight(Math.max(1,width),Math.max(1,height),fontScale||1);
 const encounterFlags={busy:!!(busy||model?.busy),pending:!!model?.pending,recoveryRequired:!!(model?.recoveryRequired||actionRecoveryRequired)};
 const activeEncounter=combatContext(model?.view,encounterFlags)!==null;
 function advanceIntro(expected){
  if(busy||lock.current||screen!=='intro'||!introPage)return;
  setIntroIndex(current=>nextIntroduction(current,expected,profile?.background));
 }
 useEffect(()=>{if(screen==='intro'&&introIndex===null)setScreen('game');},[screen,introIndex]);
 useEffect(()=>{if(!['intro','game'].includes(screen)||storyOverlay)return;const sub=BackHandler.addEventListener('hardwareBackPress',()=>{setShellOverlay('drawer');return true;});return ()=>sub.remove();},[screen,storyOverlay]);
 useEffect(()=>{if(!PRE_GAME_SCREENS.includes(screen))return;const sub=BackHandler.addEventListener('hardwareBackPress',pregameBack);return ()=>sub.remove();},[screen,step,creationOrigin,locked]);
 function exitMenu(){if(!lock.current&&!locked&&reviewRef.current.state()==='idle')BackHandler.exitApp();return true;}
 useEffect(()=>{if(screen!=='menu')return;const sub=BackHandler.addEventListener('hardwareBackPress',exitMenu);return ()=>sub.remove();},[screen,locked]);
 // Exception-only view also covers a blocked initial open or a close from a modal.
 if(reviewState==='blocked')return <SafeAreaView style={styles.safe} edges={['top','bottom','left','right']}><StatusBar barStyle="light-content"/><View style={styles.preview}><Brand/><Text style={styles.heading}>Saved world unavailable</Text><Text style={styles.paragraph}>Storage authority or closure could not be verified. Existing files and retained state are preserved. No automatic retry or reset is available.</Text><Text style={styles.note}>{app.startupDiagnosticText()}</Text><Text style={styles.note}>{app.nativeIdentityDiagnosticText()}</Text>{!!error&&<Text accessibilityRole="alert" style={styles.note}>{error}</Text>}</View></SafeAreaView>;
 if(reviewRef.current.retained()&&(!model||reviewRef.current.initializationPending()))return <SafeAreaView style={styles.safe} edges={['top','bottom','left','right']}><View style={styles.preview}><Brand/><Text style={styles.heading}>Resume retained session</Text>{!!error&&<Text accessibilityRole="alert" style={styles.note}>{error}</Text>}<Control label="Retry initialization" primary disabled={busy} onPress={retryRetainedInitialization}/></View></SafeAreaView>;
 if(screen==='menu')return <FrontScreen primaryActions={[
    <MenuOption key="new" number={1} label="New game" disabled={!canStart} onPress={startCreation}/>,
    <MenuOption key="continue" number={2} label="Continue" disabled={!canResume} onPress={()=>openReview('open')}/>,
    <MenuOption key="settings" number={3} label="Settings" disabled={busy} onPress={()=>setScreen('settings')}/>,
    <MenuOption key="exit" number={4} label="Exit" disabled={!!locked||reviewState==='active'} onPress={exitMenu}/>
  ]}>
    <Text style={styles.bookNote}>New Game opens the consolidated P02 Clock review. Existing installations are not imported.</Text>
    {reviewState==='unavailable'&&<><Text style={styles.bookNote}>{app.startupDiagnosticText()}</Text><Text style={styles.bookNote}>{app.nativeIdentityDiagnosticText()}</Text></>}
    {!!error&&<Text accessibilityRole="alert" style={styles.bookNote}>{error}</Text>}
  </FrontScreen>;
 return <SafeAreaView style={styles.safe} edges={['top','bottom','left','right']}>
  <StatusBar barStyle="light-content"/>
  {screen==='clock-preview'&&<ScrollView style={styles.list} contentContainerStyle={[styles.preview,{flex:undefined,flexGrow:1}]} keyboardShouldPersistTaps="handled"><Brand/><Text style={styles.heading}>V4 test world</Text><Text style={styles.note}>Consolidated isolated Clock review. No production saves or automatic recovery takeover.</Text><Control label="Create NPC-enabled world" primary disabled={!canStart} onPress={startCreation}/><Control label="Resume NPC-enabled world" disabled={!canResume} onPress={()=>openReview('open')}/>{!!error&&<Text accessibilityRole="alert" style={styles.note}>{error}</Text>}<Control label="Back" disabled={busy} onPress={pregameBack}/></ScrollView>}
   {screen==='settings'&&<SettingsPanel prefs={prefs} onChange={updatePrefs} onBack={pregameBack} onSavedCharacters={()=>{if(!lock.current){refreshSaves();setScreen('saves');}}} onDevelopmentWorlds={()=>setScreen('clock-preview')} allowDevelopment={__DEV__===true} disabled={busy} error={prefsError}/>}
  {screen==='saves'&&<ScrollView style={styles.list} contentContainerStyle={[styles.preview,{flex:undefined,flexGrow:1}]} keyboardShouldPersistTaps="handled"><Brand/><Text style={styles.heading}>Saved characters</Text><Text style={styles.heading}>{reviewState==='present'?(savedName??'Saved character — name unavailable'):'Local Clock review'}</Text><Text style={styles.paragraph}>{reviewState==='present'?'Verified local save. Open to continue.':reviewState==='missing'?'No review character saved.':reviewState==='checking'?'Checking local storage.':reviewState==='active'?'A session already owns this save.':'Storage or recovery state could not be verified. Existing data preserved.'}</Text><Control label="Open saved character" primary disabled={!canResume} onPress={()=>openReview('open')}/><Text style={styles.note}>One review file, not the final three-slot save system.</Text>{!!error&&<Text accessibilityRole="alert" style={styles.note}>{error}</Text>}<Control label="Refresh saved characters" disabled={busy} onPress={refreshSaves}/><Control label="Back" disabled={busy} onPress={pregameBack}/></ScrollView>}
  {screen==='preview'&&<AgeFreeCharacterCreation draft={draft} setDraft={setDraft} step={step} setStep={setStep} onBack={pregameBack} onProfile={chosen=>openReview('create',chosen)} busy={busy} error={error}/>}
  {screen==='intro'&&introPage&&<View style={styles.game}>
    <View style={styles.toolbar}><Text style={styles.small}>Introduction</Text><Control label="☰ Menu" compact disabled={!!storyOverlay} onPress={()=>setShellOverlay('drawer')}/></View>
    <ScrollView key={introPage.id} style={styles.list} contentContainerStyle={{paddingHorizontal:Math.max(16,(width-540)/2),paddingBottom:28}}>
      <Text style={[styles.paragraph,storyStyle]}>{introPage.text}</Text>
      <Control label="Continue" primary disabled={busy} onPress={()=>advanceIntro(introIndex)}/>
    </ScrollView>
  </View>}
  {isGame&&<View style={styles.game}>
    <View style={{flex:1}} pointerEvents={storyOverlay?'none':'auto'} importantForAccessibility={storyOverlay?'no-hide-descendants':'auto'} accessibilityElementsHidden={!!storyOverlay}>
    <View style={[styles.toolbar,styles.storyToolbar,{borderBottomWidth:1,borderColor:C.line}]}>
      <Text style={[styles.small,{flex:1}]}>{model?.view?.location??'Location unavailable'} · {model?.view?.date??'Time unavailable'}</Text>
      <Control label="☰ Menu" compact disabled={storyOverlay} onPress={()=>setShellOverlay('drawer')}/>
    </View>
    <FlatList key={'current:'+String(latest?.key??'opening')} scrollEnabled={!storyOverlay} style={styles.list} contentContainerStyle={{paddingHorizontal:Math.max(16,(width-540)/2),paddingBottom:28}} data={latest?[latest]:[]} keyExtractor={item=>item.key}
      renderItem={({item})=><Text style={[styles.paragraph,storyStyle]}>{item.text}</Text>}
      ListHeaderComponent={<View>
        <Text accessibilityRole="header" style={styles.skeletonTitle}>{model?.view?.location??'Location unavailable'}</Text>
        <Text style={styles.small}>{model?.view?.date??'Time unavailable'} · {model?.view?.ownStatus?.display_name??profile?.name??status.name??'—'}</Text>
        {activeEncounter?<><Text style={styles.small}>{status.clean??'—'} CR · {status.dirty??'—'} DCR</Text><CombatContext view={model?.view} {...encounterFlags}/></>:<><Text style={styles.small}>HP {status.health??'—'} · {status.clean??'—'} CR · {status.dirty??'—'} DCR</Text><AssetSlot label={'Location artwork — quarantined: '+(model?.view?.location??'Location unavailable')} style={{minHeight:Math.max(48,sceneHeight)}}/></>}
        <Text style={styles.storySectionTitle}>Latest outcome</Text>
        {!latest&&openingText!==null&&<Text style={[styles.paragraph,storyStyle]}>{openingText}</Text>}
      </View>}
      ListFooterComponent={<View style={styles.storyActions}>
        {guide&&<View style={{paddingVertical:8}}>
          {!!guide.objective&&<Text style={styles.small}>Suggested objective: {guide.objective}</Text>}
          {!!guide.action&&<Text style={styles.note}>Available movement: {guide.action}</Text>}
          <Text style={styles.note}>{guide.instructions}</Text>
          <Control label="Skip tutorial" compact disabled={storyOverlay} onPress={skipGuide}/>
        </View>}
        {!!guideError&&<Text accessibilityRole="alert" style={styles.note}>{guideError}</Text>}
        <Text style={styles.storySectionTitle}>Input / Available actions</Text>
        {shortcuts.map(c=><View key={c.id}><Control label={(model?.selected===c.id?'Selected: ':'')+c.label} story selected={model?.selected===c.id} disabled={storyOverlay||!!locked} onPress={()=>select(c.id)}/><Text style={styles.note}>{actionTimeLabel(c)}</Text></View>)}
        {!!availableActions.length&&<Control label="Other actions" story disabled={storyOverlay||!!locked} onPress={()=>setShellOverlay('catalog')}/>}
        {!model?.pending&&selectedAction&&<Text style={styles.note}>Selected action: {selectedAction.label} · {actionTimeLabel(selectedAction)}{selectedAction.consequence?' — '+selectedAction.consequence:''}</Text>}
        {!model?.pending&&!availableActions.length&&<Text style={styles.note}>No available actions.</Text>}
        {model?.pending||model?.recoveryRequired||actionRecoveryRequired||!model?.view?<Control label={model?.pending||model?.recoveryRequired||actionRecoveryRequired?'Recover session':'Refresh'} story primary disabled={storyOverlay||busy} onPress={()=>act('refresh')}/>:<Control label="Continue" story primary disabled={storyOverlay||!!locked||!selectedAction} onPress={()=>act('continue')}/>}
        {!!(model?.notice||error)&&<Text accessibilityRole="alert" style={styles.note}>{model?.notice||error}</Text>}
        {busy&&<ActivityIndicator color={C.amber}/>}
        <Text style={styles.note}>V4 CLOCK REVIEW · LOCAL SAVE</Text>
      </View>}/>
      <View style={styles.characterDock}><Control label="Character" story disabled={storyOverlay} onPress={()=>dispatchPhone('direct-status')}/></View>
    </View>
    {panelOpen&&<Modal visible animationType="none" transparent={false} statusBarTranslucent navigationBarTranslucent onRequestClose={()=>dispatchPhone('back')}><SafeAreaProvider><SafeAreaView style={styles.safe} edges={['top','bottom','left','right']}><PhonePanel statusMemory={statusUiMemory.current} route={phoneScreen} dispatch={dispatchPhone} view={model?.view} profile={profile} journal={model?.journal} map={model?.map} contacts={model?.contacts} whisper={model?.whisper} busy={busy||model?.busy} pending={model?.pending} recoveryRequired={!!(model?.recoveryRequired||actionRecoveryRequired)} actionBlocked={!!locked} notice={model?.notice||error} onChooseObjective={chooseObjective} onChooseContact={chooseContact} onSend={id=>act('send',id)} onRecover={()=>act('refresh')} onCompleteProfile={null} onMenu={null}/></SafeAreaView></SafeAreaProvider></Modal>}
  </View>}
  {(shellOverlay!==null||historyOpen)&&!panelOpen&&<Modal visible transparent animationType="none" onRequestClose={()=>{if(historyOpen)setHistoryOpen(false);else setShellOverlay(shellOverlay==='confirm-title'?'drawer':null);}}>
    <SafeAreaProvider><SafeAreaView style={styles.shellBackdrop} edges={['top','bottom','left','right']}>
      {shellOverlay==='drawer'||shellOverlay==='confirm-title'?<View style={styles.drawer} accessibilityViewIsModal>
        <ScrollView contentContainerStyle={styles.drawerContent}>
          <Text accessibilityRole="header" style={styles.heading}>{shellOverlay==='confirm-title'?'Return to title?':'Menu'}</Text>
          {shellOverlay==='confirm-title'?<>
            <Text style={styles.paragraph}>The current session must close safely. A pending action must be recovered first. No saved world is erased.</Text>
            <Control label="Cancel" onPress={()=>setShellOverlay('drawer')}/>
            <Control label="Confirm return to title" disabled={!titleReturnAllowed({locked,localLock:lock.current,recovery:actionRecovery.current,blocked:reviewRef.current.state()==='blocked'})} onPress={()=>{if(titleReturnAllowed({locked,localLock:lock.current,recovery:actionRecovery.current,blocked:reviewRef.current.state()==='blocked'}))showMenu();}}/>
            {!!error&&<Text accessibilityRole="alert" style={styles.note}>{error}</Text>}
          </>:<>
            <Control label="Resume game" onPress={()=>setShellOverlay(null)}/>
            <Control label="Journal" disabled={!isGame} onPress={()=>{setShellOverlay(null);dispatchPhone('journal');}}/>
            <Control label="Action history" disabled={!isGame} onPress={()=>{setShellOverlay(null);setHistoryOpen(true);}}/>
            <Control label="Settings" onPress={()=>setShellOverlay('settings')}/>
            <Control label="Return to title" disabled={!!locked} onPress={()=>setShellOverlay('confirm-title')}/>
          </>}
        </ScrollView>
      </View>:<View style={styles.shellPage} accessibilityViewIsModal>
        {historyOpen?<FlatList style={styles.list} contentContainerStyle={styles.drawerContent} data={passages} keyExtractor={item=>item.key} renderItem={({item})=><Text style={[styles.paragraph,storyStyle]}>{item.text}</Text>} ListHeaderComponent={<View><Text accessibilityRole="header" style={styles.heading}>Action history</Text>{openingText!==null&&<Text style={[styles.paragraph,storyStyle]}>{openingText}</Text>}{!passages.length&&<Text style={styles.note}>No committed actions yet.</Text>}</View>}/>:shellOverlay==='catalog'?<ActionCatalogPanel Control={Control} view={model?.view} selected={model?.selected} onChoose={id=>select(id,true)} onBack={()=>setShellOverlay(null)} disabled={!!locked} notice={model?.notice||error}/>:<SettingsPanel prefs={prefs} onChange={updatePrefs} onBack={()=>setShellOverlay(null)} disabled={busy} error={prefsError}/>}
        {historyOpen&&<Control label="Return to game" onPress={()=>{setHistoryOpen(false);setShellOverlay(null);}}/>}
      </View>}
    </SafeAreaView></SafeAreaProvider>
  </Modal>}
 </SafeAreaView>;
}
function Root(){return <SafeAreaProvider><App/></SafeAreaProvider>;}
const styles=StyleSheet.create({
 characterDock:{paddingHorizontal:12,borderTopWidth:1,borderColor:C.line},shellBackdrop:{flex:1,backgroundColor:'#00000088',alignItems:'flex-end'},drawer:{width:'85%',maxWidth:360,flex:1,backgroundColor:C.bg,borderLeftWidth:1,borderColor:C.line},drawerContent:{padding:16,gap:8},shellPage:{flex:1,width:'100%',backgroundColor:C.bg},
 bookSafe:{flex:1,backgroundColor:'#f2efe7'},bookFront:{flexGrow:1,paddingHorizontal:24,paddingVertical:28,justifyContent:'center'},bookWordmark:{color:'#171717',fontFamily:'serif',fontSize:42,fontWeight:'700',letterSpacing:1,textAlign:'center',marginBottom:28},bookMenu:{width:'100%',maxWidth:360,alignSelf:'center'},bookOption:{minHeight:48,paddingVertical:10,paddingHorizontal:12,flexDirection:'row',alignItems:'center',gap:12},bookNumber:{fontFamily:'serif',fontSize:19,color:'#343434',minWidth:26},bookLabel:{fontFamily:'serif',fontSize:21,color:'#171717',flex:1},bookPressed:{backgroundColor:'#e2ded3'},bookDisabled:{opacity:.48},bookNote:{color:'#343434',fontSize:12,textAlign:'center',padding:6},
 assetSlot:{width:'100%',maxWidth:540,alignSelf:'center',borderWidth:1,borderStyle:'dashed',borderColor:'#777',justifyContent:'center',alignItems:'center',padding:8,marginVertical:8},skeletonFront:{flexGrow:1,padding:16,justifyContent:'center',gap:8},skeletonTitle:{color:C.ink,textAlign:'center',fontSize:22,fontWeight:'700',padding:4},
 storyWordmark:{width:'100%',height:32},storyHeader:{marginHorizontal:8,borderWidth:1,borderColor:'#848484',borderRadius:6,backgroundColor:'#1b1b1b',padding:9},storyHeaderCenter:{alignItems:'center',borderLeftWidth:StyleSheet.hairlineWidth,borderRightWidth:StyleSheet.hairlineWidth,borderColor:'#5c5c5c',paddingHorizontal:6},storyMeta:{fontSize:10,letterSpacing:.4,color:'#bbbbbb'},storyValue:{fontSize:14,color:C.ink},storyToolbar:{paddingHorizontal:12,gap:6,paddingVertical:4},storyControl:{borderWidth:1,borderBottomWidth:1,borderColor:'#7e7e7e',borderRadius:4,backgroundColor:'#1e1e1e',minHeight:52,overflow:'hidden'},storyControlText:{fontSize:17},storyPrimary:{backgroundColor:'#a8a8a8',borderColor:'#d6d6d6',borderBottomWidth:1,minHeight:56,marginTop:12},sceneFrame:{marginTop:6,overflow:'hidden',borderWidth:1,borderColor:'#9d9d9d',borderRadius:8,backgroundColor:'#1b1b1b',justifyContent:'center',alignItems:'center'},sceneArt:{width:'100%',height:'100%'},sceneUnavailable:{fontFamily:'serif',fontSize:14,color:C.muted,textAlign:'center',padding:8},storySectionTitle:{color:'#c6c6c6',fontFamily:'serif',fontSize:19,marginTop:12,paddingBottom:7,borderBottomWidth:1,borderColor:'#5c5c5c'},storyActions:{paddingTop:6,paddingBottom:8},
 safe:{flex:1,backgroundColor:C.bg},frontShell:{flex:1,backgroundColor:C.title,overflow:'hidden'},frontSafe:{flex:1},frontContent:{flexGrow:1,paddingBottom:18},titleScreen:{alignItems:'center',marginTop:8,paddingHorizontal:16,paddingBottom:20},menu:{gap:8,alignSelf:'center',width:'84%',maxWidth:360,marginTop:8,paddingBottom:12},menuItems:{gap:8},enterWrap:{width:'86%',maxWidth:340,borderColor:'#bbbbbb',backgroundColor:'#2c2c2c'},menuOption:{position:'relative',minHeight:56,justifyContent:'center',alignItems:'center',paddingHorizontal:14,paddingVertical:12,backgroundColor:'#1e1e1e',borderWidth:1,borderColor:'#7e7e7e',borderRadius:4,overflow:'hidden'},menuPrimary:{borderColor:'#bbbbbb',backgroundColor:'#2c2c2c'},menuPressed:{backgroundColor:'#454545',borderColor:'#d7d7d7'},menuPressedText:{color:'#f2f2f2'},menuText:{color:'#eaeaea',fontFamily:'serif',fontSize:18,letterSpacing:.5,textAlign:'center'},menuNew:{color:'#e0e0e0',fontWeight:'700'},menuContinue:{color:'#eaeaea'},menuReturn:{fontSize:16},
 brand:{alignItems:'center'},wordmark:{fontSize:46,fontWeight:'900',letterSpacing:-2,color:C.ink},underline:{height:2,width:'88%',backgroundColor:C.violet},control:{minHeight:48,padding:12,justifyContent:'center',alignItems:'center',borderBottomWidth:StyleSheet.hairlineWidth,borderColor:C.line,marginVertical:3},compact:{paddingHorizontal:8,paddingVertical:4},primary:{backgroundColor:C.amber,borderRadius:3,borderBottomWidth:0},selected:{backgroundColor:'#2a2a2a',borderColor:C.violet,borderWidth:1,borderRadius:4},pressed:{opacity:.75},disabled:{opacity:.38},controlText:{color:C.ink,fontSize:16,fontWeight:'600',textAlign:'center'},primaryText:{color:'#121212',fontWeight:'800'},note:{color:C.muted,fontSize:12,textAlign:'center',padding:6},heading:{color:C.ink,fontWeight:'700',fontSize:20},preview:{flex:1,padding:24,justifyContent:'center',gap:15},game:{flex:1},header:{flexDirection:'row',gap:8,padding:12,borderBottomWidth:1,borderColor:C.line},headerCol:{flex:1},small:{fontSize:12,color:C.muted},toolbar:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:12},bubble:{width:48,height:48,borderWidth:1,borderColor:C.line,borderRadius:24,alignItems:'center',justifyContent:'center'},status:{padding:16,borderBottomWidth:1,borderColor:C.line},list:{flex:1},paragraph:{fontFamily:'serif',fontSize:18,lineHeight:29,textAlign:'justify',color:C.ink,marginVertical:14}
});
registerRootComponent(Root);
