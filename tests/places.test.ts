import test from 'node:test';
import assert from 'node:assert/strict';
import {validPlace,nearbyRequest,candidates,searchMask} from '../src/lib/pilot/places';
const center={latitude:51.48,longitude:-3.18};
test('only single place identifiers',()=>{
 assert.ok(validPlace('ChIJ_123-a'));
 for(const id of ['','../x','a?key=k',null,'x'.repeat(513)])assert.equal(validPlace(id),false);
});
test('nearby uses supported radii and business types',()=>{
 for(const n of [1,3,5])assert.equal(nearbyRequest('restaurant',center,n)?.locationRestriction.circle.radius,n*1609.344);
 assert.deepEqual(nearbyRequest('grocery',center,1)?.includedTypes,['grocery_store','supermarket']);
 for(const n of [0,2,'1',10])assert.equal(nearbyRequest('barber',center,n),null);
 for(const s of ['other','constructor'])assert.equal(nearbyRequest(s,center,1),null);
 assert.equal(nearbyRequest('restaurant',{...center,latitude:91},1),null);
});
test('exclude own listing, omit incomplete results, show five',()=>{
 const rows=Array.from({length:8},(_,i)=>({id:String(i),displayName:{text:'Shop'}}));
 assert.deepEqual(candidates([{id:'empty'},...rows],'0').map(r=>r.id),['1','2','3','4','5']);
});
test('onboarding requests no reviews or ratings',()=>{
 assert.doesNotMatch(searchMask(false),/rating|reviews/i);
 assert.match(searchMask(true),/places.rating/);
 assert.doesNotMatch(searchMask(true),/reviews/);
});
