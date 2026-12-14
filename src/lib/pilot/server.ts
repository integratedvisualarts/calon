import 'server-only';
import {cookies} from 'next/headers';
import {redirect} from 'next/navigation';
import type {Business} from './config';
export const PILOT_COOKIE='calon_pilot_access';
export function settings(){
  const url=process.env.SUPABASE_URL, key=process.env.SUPABASE_PUBLISHABLE_KEY;
  if(!url||!key) throw Error('Pilot database configuration missing');
  const u=new URL(url);
  if(u.protocol!=='https:'||!u.hostname.endsWith('.supabase.co')||u.pathname!=='/'||u.search||u.hash) throw Error('Use the hosted Supabase project URL');
  if(key.startsWith('sb_secret_')) throw Error('Use a publishable key, never a secret key');
  // Reject legacy privileged JWT keys too.
  if(key.split('.').length===3){const payload=JSON.parse(Buffer.from(key.split('.')[1],'base64url').toString());if(payload.role!=='anon')throw Error('Use the legacy anon key only');}
  return {url:u.origin,key};
}
export async function supabase<T>(path:string, token?:string, init:RequestInit={}):Promise<T>{
  const {url,key}=settings();
  const headers=new Headers(init.headers);headers.set('apikey',key);headers.set('Content-Type','application/json');
  if(token)headers.set('Authorization',`Bearer ${token}`);
  const r=await fetch(url+path,{...init,headers,cache:'no-store',signal:AbortSignal.timeout(12000)});
  if(!r.ok)throw new ApiError(r.status);
  if(r.status===204||r.headers.get('content-length')==='0')return undefined as T;
  const body=await r.text();return body?JSON.parse(body) as T:undefined as T;
}
export class ApiError extends Error{constructor(public status:number){super('Database request failed');}}
export async function identity(){
  const token=(await cookies()).get(PILOT_COOKIE)?.value;
  if(!token)return null;
  try{const user=await supabase<{id:string;email?:string}>('/auth/v1/user',token);return {token,user};}
  catch(e){if(e instanceof ApiError&&(e.status===401||e.status===403))return null;throw e;}
}
export async function requireIdentity(){const v=await identity();if(!v)redirect('/pilot/login');return v;}
export async function adminStatus(token:string){const a=await supabase<{user_id:string}[]>('/rest/v1/calon_admins?select=user_id',token);return a.length>0;}
export async function businesses(token:string){return supabase<Business[]>('/rest/v1/calon_businesses?select=*&order=created_at.asc',token);}
export async function requireAdmin(){const v=await requireIdentity();if(!await adminStatus(v.token))redirect('/pilot');return v;}
