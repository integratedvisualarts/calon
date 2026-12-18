/**
 * Share only simultaneous identical GET requests. No resolved private records
 * are retained, no browser storage is used, and failures are never cached.
 */
export function createInFlightRequests<T>(){
 const pending=new Map<string,Promise<T>>();
 return {
  get(key:string,load:()=>Promise<T>):Promise<T>{
   const current=pending.get(key);
   if(current)return current;
   const promise=Promise.resolve().then(load).finally(()=>{
    if(pending.get(key)===promise)pending.delete(key);
   });
   pending.set(key,promise);
   return promise;
  },
  // A write can invalidate an earlier read without cancelling its callers.
  clear(){pending.clear();}
 };
}
