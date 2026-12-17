import { isUuid, type Business } from './config';
import {creativeContext} from './creative';
export const ACTIONS={ask:'ask',campaign:'campaigns',artwork_copy:'campaigns',image:'campaigns',rival:'rivals',rival_scan:'rivals',visibility_scan:'visibility',review:'reputation',visibility:'visibility',visibility_advice:'visibility',team:'team',collabs:'collabs'} as const;
export type Action=keyof typeof ACTIONS;
export type LocalItem={id:string;kind:'holiday'|'event'|'weather';title:string;date:string;detail:string;source:string;url:string;recommendation:string};
export type LocalFeed={items:LocalItem[];notices:string[];checkedAt:string};
export type Citation={url:string;title:string;end:number};
export type PilotRequest={id:string;business_id:string;kind:'team'|'collabs';brief:string;created_at:string;status:'new'|'acknowledged'|'completed'};
export const REQUEST_FIELDS='id,business_id,kind,brief,created_at,status';
export function parseTool(input:unknown){
 if(!input||typeof input!=='object')throw Error('Invalid request');
 const x=input as Record<string,unknown>;
 if(typeof x.business_id!=='string'||!isUuid(x.business_id)||typeof x.action!=='string'||!Object.hasOwn(ACTIONS,x.action))throw Error('Invalid workspace or action');
 const action=x.action as Action;
 const prompt=typeof x.prompt==='string'?x.prompt.trim():'';
 if(prompt.length>1600||(!prompt&&action!=='visibility'))throw Error('Enter a brief of up to 1,600 characters.');
 const history=Array.isArray(x.history)&&action==='ask'?x.history.slice(-4).map(h=>{
  if(!h||typeof h!=='object'||!['user','assistant'].includes(h.role)||typeof h.content!=='string')throw Error('Invalid chat history');
  return {role:h.role as 'user'|'assistant',content:h.content.slice(0,1200)};
 }):[];
 return {business_id:x.business_id,action,prompt,history,creative:action==='ask'&&x.creative!=null?creativeContext(x.creative):null};
}
export function cityFor(location:string){
 const cities=['Pontyclun','Penarth','Barry','Newport','Bridgend','Caerphilly','Cardiff','Swansea','Bristol'];
 return cities.find(city=>new RegExp(`\\b${city}\\b`,'i').test(location))??(/^.*\bCF(?:1[0145]|2[034]|[135])\s*\d[A-Z]{2}\b/i.test(location)?'Cardiff':null);
}
export function recommend(sector:Business['sector'],kind:LocalItem['kind'],wet=false){
 if(kind==='weather'){
  if(wet)return sector==='restaurant'?'Consider a takeaway or warming meal promotion.':sector==='grocery'?'Consider featuring convenient meal ingredients and indoor shopping essentials.':sector==='barber'?'Send appointment reminders and offer flexible booking times.':sector==='clothing'?'Feature weather-appropriate clothing and convenient shopping options.':'Consider promoting convenient ordering or appointments.';
  return 'Check whether this forecast suits your planned campaign or staffing. No demand uplift is assumed.';
 }
 return sector==='restaurant'?'Consider a timed meal offer or takeaway campaign; confirm capacity and opening hours.':sector==='grocery'?'Consider a relevant product bundle and check stock and opening hours.':sector==='barber'?'Consider appointment reminders and promote available slots.':sector==='clothing'?'Showcase a relevant collection or seasonal offer; confirm stock and opening hours.':'Consider a relevant offer and communicate opening hours.';
}
export function safePublicWebsite(value:string){
 try{const u=new URL(value);if(!['https:','http:'].includes(u.protocol)||u.username||u.password||u.port||u.search||u.hash||!u.hostname.includes('.')||/^\d|^\[/.test(u.hostname)||/\.(local|internal|localhost|test|invalid|onion|example)$/i.test(u.hostname))return null;return u.href;}catch{return null;}
}
