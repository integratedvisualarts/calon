import test from 'node:test';
import assert from 'node:assert/strict';
import {logoOnlyRequest,requestedLogo,logoPlacement,logoWidth} from '../src/lib/pilot/logo-revision';
test('explicit logo repairs are routed without regenerating imagery',()=>{
 for(const s of ['Change the logo','Replace the logo with my uploaded logo','The logo is wrong','Move the logo to top-left','Make the logo bigger','Use my original saved logo','Please fix the logo and keep everything else the same'])assert.equal(logoOnlyRequest(s),true,s);
 for(const s of ['Change the logo and the price','Create a new artwork with the logo','What is the logo?','Change background to blue','Replace logo and adjust headline'])assert.equal(logoOnlyRequest(s),false,s);
});
test('logo placement and scaling keep marks within the canvas',()=>{
 assert.deepEqual(requestedLogo('Move logo to bottom-left and make it bigger','top-right',.26),{position:'bottom-left',width:.34});
 assert.deepEqual(requestedLogo('Make the logo smaller','top-left',.34),{position:'top-left',width:.18});
 for(const corner of ['top-right','top-left','bottom-left','bottom-right'] as const){
 const r=logoPlacement(390,520,1200,800,corner,.34);
 assert.ok(r.x>=0&&r.y>=0&&r.x+r.lw<=390&&r.y+r.lh<=520);
 assert.ok(Math.abs(r.lw/r.lh-1.5)<.04);
 }
 assert.equal(logoWidth(10),.26);
});
