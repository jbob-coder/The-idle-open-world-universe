import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';import {PHONE_APPS} from './phone_navigation.mjs';
const icons={
  "status": "c045cf2ba4273ea237dca001893bb07665f393cd",
  "maps": "235815002c4e9270343ac5511e542d72d63bc70e",
  "whisper": "414aa0ee782cf2109d6a1841a4a6e82fd7e585ae",
  "threadline": "9256599b0b1801ba642ec1a4a93e8eacb3b3bdbd",
  "streethop": "2de0042c97cff173451dd5f0e4e2610f0cc15eae",
  "dayframe": "eb30a57d5e3e697e51f156f5edcb6188556c34bb",
  "pulsewire": "58758485061b6ee868dc64cc8ec01c67cc2aaa30",
  "chronicle": "3e959bc20f5e6081967d534e458f2929e8bbc83d"
};
const src=readFileSync(new URL('./PhonePanel.js',import.meta.url),'utf8');
test('each existing app has one text tile',()=>{assert.deepEqual(Object.keys(icons),PHONE_APPS.map(x=>x.id));assert.ok(src.includes('PHONE_APPS.map(a=>'));assert.ok(src.includes('>Artwork</Text>'));assert.doesNotMatch(src,/<Image|require\([^)]*assets/);});

test('native app routing and accessibility kept',()=>{assert.ok(src.includes("onPress={()=>dispatch('app',a.id)}"));assert.ok(src.includes('accessibilityLabel={a.name+'));assert.ok(src.includes('phoneAvailabilityLabel(a.availability,a.id'));assert.ok(src.includes('accessible={false}'));assert.ok(src.includes('minHeight:126'));assert.ok(src.includes("symbol:{width:64,minHeight:48,maxWidth:'100%'"));assert.doesNotMatch(src,/<Image|source=\{icons/);});
