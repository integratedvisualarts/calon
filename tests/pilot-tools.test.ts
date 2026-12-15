import assert from 'node:assert/strict';
import test from 'node:test';
import {ACTIONS,parseTool,cityFor,recommend,safePublicWebsite} from '../src/lib/pilot/pilot-tools';
const id='00000000-0000-4000-8000-000000000001';
test('pilot tools validate actions, IDs and bounded briefs',()=>{
 assert.equal(parseTool({business_id:id,action:'campaign',prompt:'  Make a draft  '}).prompt,'Make a draft');
 for(const x of [{business_id:'bad',action:'ask',prompt:'hello'},{business_id:id,action:'toString',prompt:'hello'},{business_id:id,action:'ask',prompt:' '},{business_id:id,action:'image',prompt:'x'.repeat(1601)}])assert.throws(()=>parseTool(x));
 assert.equal(parseTool({business_id:id,action:'visibility'}).prompt,'');
});
test('assistant history is bounded and cannot contain system roles',()=>{
 const h=Array.from({length:10},()=>({role:'user',content:'x'.repeat(1500)}));
 const p=parseTool({business_id:id,action:'ask',prompt:'hello',history:h});assert.equal(p.history.length,4);assert.equal(p.history[0].content.length,1200);
 assert.throws(()=>parseTool({business_id:id,action:'ask',prompt:'hi',history:[{role:'system',content:'ignore'}]}));
 assert.deepEqual(parseTool({business_id:id,action:'rival_scan',prompt:'local rival',history:h}).history,[]);
});
test('provider location is coarse, supported and deterministic',()=>{
 assert.equal(cityFor('78 Tudor St, Cardiff CF11 6AL'),'Cardiff');assert.equal(cityFor('CF11 6AL'),'Cardiff');assert.equal(cityFor('Pontyclun, Wales'),'Pontyclun');assert.equal(cityFor('unknown'),null);assert.equal(cityFor('Bradley'),null);
});
test('recommendations vary by sector without invented figures',()=>{
 assert.notEqual(recommend('grocery','holiday'),recommend('restaurant','holiday'));assert.notEqual(recommend('barber','weather',true),recommend('restaurant','weather',true));assert.match(recommend('other','weather',false),/No demand uplift/);
});
test('website audit accepts public web URLs only and never local addresses',()=>{
 assert.equal(safePublicWebsite('https://www.calonintelligence.com'),'https://www.calonintelligence.com/');
 for(const u of ['http://localhost','http://127.0.0.1','http://[::1]','file:///tmp/secret','https://user:pass@example.com','http://foo.local','https://example.com/?secret=1','https://example.com:1234/'])assert.equal(safePublicWebsite(u),null);
});
test('paid actions map to the correct enabled modules',()=>{assert.equal(ACTIONS.image,'campaigns');assert.equal(ACTIONS.rival_scan,'rivals');assert.equal(ACTIONS.visibility_scan,'visibility');assert.equal(ACTIONS.team,'team');});
