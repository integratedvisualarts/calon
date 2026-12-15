import { isUuid } from './config';
export const CATEGORIES = {local_event:'Local event',weather:'Weather',rival:'Rival activity',visibility:'Discoverability',reputation:'Reputation',business_observation:'Business observation'} as const;
export const CONFIDENCE = ['low','moderate','high'] as const;
export type SignalInput = {business_id:string;category:keyof typeof CATEGORIES;title:string;evidence:string;relevance:string;source_name:string;source_url:string;confidence:typeof CONFIDENCE[number];limitations:string;observed_on:string;expires_on:string};
export type Signal = SignalInput & {id:string;verified_at:string;withdrawn:boolean};
export const SIGNAL_FIELDS = 'id,business_id,category,title,evidence,relevance,source_name,source_url,confidence,limitations,observed_on,expires_on,verified_at,withdrawn';
function date(s:string){if(!/^\d{4}-\d{2}-\d{2}$/.test(s))throw Error('Invalid date');const d=new Date(s+'T00:00:00Z');if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==s)throw Error('Invalid date');return d.getTime();}
export function parseSignal(f:FormData, now=new Date()):SignalInput {
  const text=(key:string,max:number,optional=false)=>{const v=f.get(key);if(v===null&&optional)return '';if(typeof v!=='string')throw Error('Invalid field');const s=v.trim();if((!optional&&!s)||s.length>max)throw Error('Invalid field');return s;};
  const business_id=text('business_id',36),category=text('category',40),confidence=text('confidence',12);
  if(!isUuid(business_id)||!Object.hasOwn(CATEGORIES,category)||!CONFIDENCE.some(x=>x===confidence))throw Error('Invalid selection');
  const source_url=text('source_url',500,true);
  if(source_url){const u=new URL(source_url);if(!['http:','https:'].includes(u.protocol)||u.username||u.password||/\s/.test(source_url))throw Error('Invalid source URL');}
  const observed_on=text('observed_on',10),expires_on=text('expires_on',10), observed=date(observed_on), expires=date(expires_on),today=date(now.toISOString().slice(0,10));
  if(observed>today||expires<today||expires<observed||expires-observed>90*86400000)throw Error('Invalid evidence dates');
  if(f.get('verified')!=='on')throw Error('Founder verification required');
  return {business_id,category:category as SignalInput['category'],confidence:confidence as SignalInput['confidence'],title:text('title',120),evidence:text('evidence',1200),relevance:text('relevance',600),source_name:text('source_name',120),source_url,limitations:text('limitations',600),observed_on,expires_on};
}
export function isCurrentSignal(s:Signal,now=new Date()){const today=now.toISOString().slice(0,10);return !s.withdrawn&&s.observed_on<=today&&s.expires_on>=today;}
