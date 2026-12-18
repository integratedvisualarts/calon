import test from 'node:test';
import assert from 'node:assert/strict';
import {createInFlightRequests} from '../src/lib/pilot/inflight';
test('simultaneous identical reads share a request; resolved data is not cached',async()=>{
 const calls=createInFlightRequests<number>();let count=0;
 const load=async()=>++count;
 const first=calls.get('business-a/brand',load),second=calls.get('business-a/brand',load);
 assert.equal(first,second);assert.deepEqual(await Promise.all([first,second]),[1,1]);
 assert.equal(await calls.get('business-a/brand',load),2);
});
test('different workspaces or document slots are never mixed',async()=>{
 const calls=createInFlightRequests<string>();
 assert.deepEqual(await Promise.all([calls.get('a/brand',async()=>'a'),calls.get('b/brand',async()=>'b'),calls.get('a/chat',async()=>'chat')]),['a','b','chat']);
});
test('failed reads can be retried',async()=>{
 const calls=createInFlightRequests<number>();
 await assert.rejects(calls.get('a',async()=>{throw Error('failed');}),/failed/);
 assert.equal(await calls.get('a',async()=>42),42);
});
test('writes invalidate pending reads without losing a newer request',async()=>{
 const calls=createInFlightRequests<number>();
 let finish!:(n:number)=>void;
 const old=calls.get('a',()=>new Promise<number>(resolve=>{finish=resolve;}));
 await Promise.resolve();
 calls.clear();let end!:(n:number)=>void;
 const fresh=calls.get('a',()=>new Promise<number>(resolve=>{end=resolve;}));
 await Promise.resolve();
 finish(1);assert.equal(await old,1);
 assert.equal(calls.get('a',async()=>99),fresh);
 end(2);assert.equal(await fresh,2);
});
