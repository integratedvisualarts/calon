'use client';
import {useState} from 'react';
import {MODULES,type ModuleId} from '@/lib/pilot/config';
export function DashboardOrder({initial}:{initial:ModuleId[]}){
 const [order,setOrder]=useState<ModuleId[]>(initial);
 function move(id:ModuleId,delta:number){setOrder(old=>{const next=[...old],i=next.indexOf(id),j=i+delta;if(j>=0&&j<next.length)[next[i],next[j]]=[next[j],next[i]];return next;});}
 return <fieldset className="pilot-order"><legend>Feature access (not homepage order)</legend><input type="hidden" name="dashboard_order" value={order.join(',')}/>{order.map((id,i)=><div className="pilot-order-row" key={id}><span>{i+1}. {MODULES[id]}</span><button type="button" className="pilot-secondary" aria-label={`Move ${MODULES[id]} up`} disabled={i===0} onClick={()=>move(id,-1)}>↑</button><button type="button" className="pilot-secondary" aria-label={`Move ${MODULES[id]} down`} disabled={i===order.length-1} onClick={()=>move(id,1)}>↓</button><button type="button" className="pilot-secondary" disabled={order.length===1} onClick={()=>setOrder(old=>old.filter(x=>x!==id))}>Remove</button></div>)}{(Object.keys(MODULES) as ModuleId[]).filter(id=>!order.includes(id)).map(id=><button key={id} type="button" className="pilot-secondary" onClick={()=>setOrder(old=>[...old,id])}>+ {MODULES[id]}</button>)}<small>Sales is automatically removed at save time if access is disabled.</small></fieldset>;
}
