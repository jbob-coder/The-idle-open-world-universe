import test from 'node:test';
import assert from 'node:assert/strict';
import {appendedPassageAnchor,createReadingAnchor} from './reading_anchor.mjs';
const rows=(...keys)=>keys.map(key=>({key,text:key}));
test('first and multiple appended passages anchor at first new item',()=>{
  assert.deepEqual(appendedPassageAnchor([],rows('a')),{key:'a',index:0});
  assert.deepEqual(appendedPassageAnchor(rows('a'),rows('a','b','c')),{key:'b',index:1});
});
test('refresh, replacement, truncation and duplicate keys do not scroll',()=>{
  for(const [a,b] of [[rows('a'),rows('a')],[rows('a'),rows('x','b')],[rows('a','b'),rows('a')],[rows('a'),rows('a','a')]])
    assert.equal(appendedPassageAnchor(a,b),null);
});
test('one append scrolls once to the passage start, not the end',()=>{
  const anchor=createReadingAnchor(),calls=[],list={scrollToIndex:x=>calls.push(x)};
  assert.equal(anchor.queue(anchor.token(),rows('a'),rows('a','b')),true);
  assert.equal(anchor.attempt(list,'a'),false);
  assert.equal(anchor.attempt(list,'b'),true);
  assert.equal(anchor.attempt(list),false);
  assert.deepEqual(calls,[{index:1,viewPosition:0,animated:false}]);
});
test('manual scroll or overlay cancels pending and in-flight append intent',()=>{
  const anchor=createReadingAnchor(),token=anchor.token();
  anchor.queue(token,[],rows('a'));anchor.cancel();
  assert.equal(anchor.queue(token,[],rows('a')),false);
  assert.equal(anchor.attempt({scrollToIndex:()=>assert.fail('unexpected scroll')}),false);
  assert.equal(anchor.queue(anchor.token(),[],rows('a')),true);
});
test('virtualized index failure approaches once and retries exact alignment',()=>{
  const anchor=createReadingAnchor(),calls=[];
  const list={scrollToIndex:x=>{calls.push(x);if(calls.length===1)anchor.failed({index:2,averageItemLength:30},list);},scrollToOffset:x=>calls.push(x)};
  anchor.queue(anchor.token(),rows('a','b'),rows('a','b','c'));
  anchor.attempt(list);anchor.attempt(list,'c');assert.equal(anchor.attempt(list),false);
  assert.deepEqual(calls,[{index:2,viewPosition:0,animated:false},{offset:60,animated:false},{index:2,viewPosition:0,animated:false}]);
});
test('persistent measurement failure is bounded and cannot loop',()=>{
  const anchor=createReadingAnchor();let attempts=0,offsets=0;
  const list={scrollToIndex:()=>{attempts++;anchor.failed({index:1,averageItemLength:40},list);},scrollToOffset:()=>offsets++};
  anchor.queue(anchor.token(),rows('a'),rows('a','b'));
  for(let i=0;i<10;i++)anchor.attempt(list);
  assert.equal(attempts,3);assert.equal(offsets,1);
});

test('changed text is not append and recovery includes opening header',()=>{assert.equal(appendedPassageAnchor(rows('a'),[{key:'a',text:'changed'},{key:'b',text:'b'}]),null);const a=createReadingAnchor(),offsets=[];a.setHeaderHeight(120);a.queue(a.token(),rows('a'),rows('a','b'));const list={scrollToIndex:()=>a.failed({index:1,averageItemLength:30},list),scrollToOffset:x=>offsets.push(x.offset)};a.attempt(list);assert.deepEqual(offsets,[150]);});
