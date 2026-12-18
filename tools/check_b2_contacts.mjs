import test from 'node:test';
import assert from 'node:assert/strict';
import {projectB2Contacts} from './b2_contacts.mjs';
const name={fact_id:'FIX-NAME-1',source_id:'LOBBY-PERSON',text:'My name is Mara.',certainty:'reported',as_of_ms:10};
const grant={fact_id:'FIX-CONTACT-2',source_id:'LOBBY-PERSON',text:'You can contact me through Whisper.',certainty:'reported',as_of_ms:20};
const view={world_id:'M1A-FIX',epoch_id:'E1',actor_id:'FIX-P',now_ms:20,visible_facts:[name,grant]};
test('active contact permission only, not name alone',()=>{
 assert.deepEqual(projectB2Contacts(view,{}),[{id:'LOBBY-PERSON',name:'Mara',status:'permission_granted'}]);
 assert.deepEqual(projectB2Contacts({...view,visible_facts:[name]},{}),[]);
 assert.equal(projectB2Contacts({...view,visible_facts:[grant]},{}),null);
});
test('foreign scope and inconsistent contact facts fail closed',()=>{
 for(const v of [{...view,actor_id:'OTHER'},{...view,epoch_id:'OTHER'},{...view,world_id:'OTHER'},{...view,now_ms:19},{...view,visible_facts:[name,{...grant,certainty:'unknown'}]},{...view,visible_facts:[name,grant,grant]},{...view,visible_facts:[name,{...grant,source_id:'OTHER'}]}])
  assert.equal(projectB2Contacts(v,{}),null);
 assert.equal(projectB2Contacts(view,null),null);
});
