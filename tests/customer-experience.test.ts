import test from 'node:test';
import assert from 'node:assert/strict';
import {feedbackRows,parseFeedback} from '../src/lib/pilot/feedback';
const topic={title:'Tea',tone:'positive',rows:[1,1],action:'Try a pairing',campaign:true};
const report={total:2,period:'Winter survey',summary:'Tea is popular',topics:[topic]};
test('CSV accepts escaped quotes, BOM and multiline values and collapses repeats',()=>{
 const r=feedbackRows('\uFEFFfeedback\r\n"Nice, ""strong"" tea"\r\n"Fast\nservice"\r\nfast service',true);
 assert.deepEqual(r,{rows:['Nice, "strong" tea','Fast service'],count:3,duplicates:1});
});
test('reject extra columns and invalid quotes',()=>{
 for(const csv of ['name,feedback\na,b','feedback\n"bad','feedback\na,b','feedback\n"x"b'])assert.throws(()=>feedbackRows(csv,true));
});
test('anonymous feedback guard',()=>{
 for(const v of ['me@example.org','+44 7777 123456','https://example.com','  ','x'.repeat(801)])assert.throws(()=>feedbackRows(v));
});
test('row and character limits',()=>{
 assert.throws(()=>feedbackRows(Array.from({length:151},(_,i)=>'item '+i).join('\n')));
 assert.throws(()=>feedbackRows(Array.from({length:100},(_,i)=>'a'.repeat(400)+i).join('\n')));
});
test('topic counts use distinct evidence and drop unrecognised properties',()=>{
 const data=parseFeedback({...report,raw:'private'});
 assert.deepEqual(data.topics[0].rows,[1]);assert.ok(!('raw' in data));
});
test('campaign action only for strengths',()=>{
 for(const tone of ['mixed','concern','neutral'])assert.equal(parseFeedback({...report,topics:[{...topic,tone}]}).topics[0].campaign,false);
});
test('no unsupported or out of range evidence',()=>{
 for(const rows of [[],[0],[3],[1.2],['1']])assert.throws(()=>parseFeedback({...report,topics:[{...topic,rows}]}));
});
