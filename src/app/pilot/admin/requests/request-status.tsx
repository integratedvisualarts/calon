'use client';
import {useState} from 'react';
export function RequestStatus({id,initial}:{id:string;initial:string}){
 const [status,setStatus]=useState(initial),[busy,setBusy]=useState(false),[error,setError]=useState('');
 async function update(next:string){setBusy(true);setError('');try{const r=await fetch('/api/pilot/tools',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,status:next})});if(!r.ok)throw Error();setStatus(next);}catch{setError('Could not save status.');}finally{setBusy(false);}}
 return <div><p>Status: <strong>{status}</strong></p><div className="pilot-tool-buttons"><button disabled={busy||status==='acknowledged'||status==='completed'} onClick={()=>update('acknowledged')}>Acknowledge</button><button disabled={busy||status==='completed'} onClick={()=>update('completed')}>Complete</button></div>{error&&<p role="alert">{error}</p>}</div>;
}
