import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT_ORDER,parseOrder,parseBusiness,displayOrder,isUuid,type Business} from '../src/lib/pilot/config';
test('default order is valid and excludes sales',()=>assert.deepEqual(parseOrder(DEFAULT_ORDER.join(','),false),DEFAULT_ORDER));
test('unknown and duplicate modules are rejected',()=>{assert.throws(()=>parseOrder('signals,unknown',true));assert.throws(()=>parseOrder('signals,signals',true));assert.throws(()=>parseOrder('__proto__',true));});
test('disabled sales cannot be displayed even if present in persisted order',()=>{const b={dashboard_order:['sales','rivals','rivals'],sales_enabled:false} as Business;assert.deepEqual(displayOrder(b),['rivals']);});
test('dashboard ordering persists while sales opt-out suppresses sales',()=>{assert.deepEqual(parseOrder('rivals,sales,local',false),['rivals','local']);assert.deepEqual(parseOrder('rivals,sales,local',true),['rivals','sales','local']);});
test('business input validated; no implicit consent',()=>{const f=new FormData();f.set('name','Test shop');f.set('sector','grocery');f.set('dashboard_order','signals,sales');const b=parseBusiness(f);assert.equal(b.sales_enabled,false);assert.deepEqual(b.dashboard_order,['signals']);f.set('website','javascript:alert(1)');assert.throws(()=>parseBusiness(f));});
test('UUID filters reject injected query strings',()=>{assert.equal(isUuid('00000000-0000-4000-8000-000000000000'),true);assert.equal(isUuid('x&select=*'),false);});
