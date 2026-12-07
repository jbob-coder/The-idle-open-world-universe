// Player-only view of active fictional contact permissions.
// The gateway is the authority; read only an already validated, scoped view.
export function projectB2Contacts(view,exploration,expectedEpoch='E1'){
 if(!exploration||view?.world_id!=='M1A-FIX'||(typeof expectedEpoch!=='string'||!/^[A-Za-z0-9_-]{1,40}$/.test(expectedEpoch)||view.epoch_id!==expectedEpoch)||view.actor_id!=='FIX-P'||!Array.isArray(view.visible_facts))return null;
 const named=view.visible_facts.filter(f=>/^FIX-NAME-\d+$/.test(f?.fact_id??''));
 const granted=view.visible_facts.filter(f=>/^FIX-CONTACT-\d+$/.test(f?.fact_id??''));
 if(!granted.length)return [];
 if(named.length!==1||granted.length!==1)return null;
 const [n]=named,[g]=granted;
 if(n.source_id!=='LOBBY-PERSON'||g.source_id!==n.source_id||n.certainty!=='reported'||g.certainty!=='reported'||
    n.text!=='My name is Mara.'||g.text!=='You can contact me through Whisper.'||
    !Number.isSafeInteger(n.as_of_ms)||!Number.isSafeInteger(g.as_of_ms)||n.as_of_ms>g.as_of_ms||g.as_of_ms>view.now_ms)return null;
 return [{id:'LOBBY-PERSON',name:'Mara',status:'permission_granted'}];
}
