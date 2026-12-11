import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../mobile/DayframePanel.js',import.meta.url),'utf8');
test('text-only Dayframe source contract; no render claim',()=>{
 const line=source.split('\n').find(l=>l.startsWith('const duration='));
 assert.ok(line);
 const duration=new Function(line+'\nreturn duration;')();
 for(const [value,expected] of [[0,'0 s'],[60000,'60 s'],[1500,'1.5 s'],[undefined,'Unavailable'],[null,'Unavailable'],[-1,'Unavailable'],[NaN,'Unavailable'],[Infinity,'Unavailable'],['1000','Unavailable'],[1.2,'Unavailable']])assert.equal(duration(value),expected);
 for(const anchor of ["flexWrap:'wrap'","minHeight:48,minWidth:48","month.index===month.today","month.previous===null","month.next===null","accessibilityLabel={label}","accessibilityLiveRegion=\"polite\"","<ActivitySummary activity={view?.dailyActivity} date={current.date}/>"])assert.ok(source.includes(anchor),anchor);
 assert.doesNotMatch(source,/\bImage\b|require\(.*assets|ScrollView/);
});
