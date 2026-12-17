import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { supabase, identity, adminStatus, PILOT_COOKIE } from '@/lib/pilot/server';
import { isUuid, parseBusiness } from '@/lib/pilot/config';
import {parseHomeOrder} from '@/lib/pilot/dashboard';
import { parseSignal } from '@/lib/pilot/signals';
export const dynamic='force-dynamic';
function go(request:Request,path:string){return NextResponse.redirect(new URL(path,request.url),303);}
export async function POST(request:Request,{params}:{params:Promise<{action:string}>}){
 if(process.env.CALON_PILOT_MODE!=='1')return new NextResponse('Pilot mode disabled',{status:404});
 // No cross-origin form actions, even for signed-in users.
 if(request.headers.get('origin')!==new URL(request.url).origin)return new NextResponse('Invalid origin',{status:403});
 const {action}=await params;
 if(!['login','logout','create','update','assign','revoke','signal-create','signal-withdraw','forgot','reset','password'].includes(action))return new NextResponse('Not found',{status:404});
 try{
  const f=await request.formData();
  if(action==='forgot'){
   const email=String(f.get('email')??'').trim();
   const redirectTo=new URL('/pilot/reset',request.url).href;
   if(email&&email.length<=254)try{await supabase('/auth/v1/recover?redirect_to='+encodeURIComponent(redirectTo),undefined,{method:'POST',body:JSON.stringify({email})});}catch{/* generic response avoids account enumeration */}
   return go(request,'/pilot/forgot?sent=1');
  }
  if(action==='reset'||action==='password'){
   const password=String(f.get('password')??''),confirm=String(f.get('confirm')??'');
   if(password!==confirm||password.length<12||password.length>256)return go(request,action==='reset'?'/pilot/reset?error=1':'/pilot/password?error=1');
   let a:{access_token:string};
   if(action==='reset'){
    const hash=String(f.get('token_hash')??'');if(!/^[A-Za-z0-9_-]{16,256}$/.test(hash))return go(request,'/pilot/reset?error=1');
    a=await supabase('/auth/v1/verify',undefined,{method:'POST',body:JSON.stringify({type:'recovery',token_hash:hash})});
   }else{
    const v=await identity();if(!v?.user.email)return go(request,'/pilot/login');
    const current=String(f.get('current')??'');if(!current||current.length>256)return go(request,'/pilot/password?error=1');
    a=await supabase('/auth/v1/token?grant_type=password',undefined,{method:'POST',body:JSON.stringify({email:v.user.email,password:current})});
   }
   if(!a.access_token)throw Error('Invalid recovery session');
   await supabase('/auth/v1/user',a.access_token,{method:'PUT',body:JSON.stringify({password})});
   try{await supabase('/auth/v1/logout?scope=global',a.access_token,{method:'POST'});}catch{/* clear local session regardless */}
   const res=go(request,'/pilot/login');res.cookies.set(PILOT_COOKIE,'',{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:0});return res;
  }
  if(action==='login'){
   const email=String(f.get('email')??'').trim(),password=String(f.get('password')??'');
   if(!email||email.length>254||!password||password.length>256)return go(request,'/pilot/login?error=1');
   const a=await supabase<{access_token:string;expires_in:number}>('/auth/v1/token?grant_type=password',undefined,{method:'POST',body:JSON.stringify({email,password})});
   if(!a.access_token||!Number.isFinite(a.expires_in)||a.expires_in<=0)throw Error('Invalid login response');
   const res=go(request,'/pilot');res.cookies.set(PILOT_COOKIE,a.access_token,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:Math.min(a.expires_in,3600)});return res;
  }
  if(action==='logout'){
   const token=(await cookies()).get(PILOT_COOKIE)?.value;
   if(token)try{await supabase('/auth/v1/logout?scope=local',token,{method:'POST'});}catch{/* still clear local session */}
   const r=go(request,'/pilot/login');r.cookies.set(PILOT_COOKIE,'',{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:0});return r;
  }
  const v=await identity();if(!v)return go(request,'/pilot/login');
  if(!await adminStatus(v.token))return new NextResponse('Forbidden',{status:403});
  if(action==='signal-create'){
   const signal=parseSignal(f);
   await supabase('/rest/v1/calon_signals',v.token,{method:'POST',body:JSON.stringify(signal)});
   return go(request,'/pilot/admin/signals?saved=1');
  }
  if(action==='signal-withdraw'){
   const signalId=String(f.get('signal_id')??'');if(!isUuid(signalId))throw Error('Invalid signal');
   const rows=await supabase<{id:string}[]>(`/rest/v1/calon_signals?id=eq.${signalId}&select=id`,v.token,{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify({withdrawn:true})});
   if(rows.length!==1)throw Error('No record withdrawn');
   return go(request,'/pilot/admin/signals?saved=1');
  }
  const id=String(f.get('business_id')??'');
  if(action==='create'||action==='update'){
   const b=parseBusiness(f);
   const home_order=parseHomeOrder(JSON.parse(String(f.get('home_order')??'[]')));
   const config={...b,home_order};
   if(action==='create')await supabase('/rest/v1/calon_businesses',v.token,{method:'POST',body:JSON.stringify(config)});
   else {if(!isUuid(id))throw Error('Invalid business');await supabase(`/rest/v1/calon_businesses?id=eq.${id}`,v.token,{method:'PATCH',body:JSON.stringify(config)});}
  }else{
   const user=String(f.get('user_id')??'').trim();if(!isUuid(id)||!isUuid(user))throw Error('Invalid ID');
   if(action==='assign')await supabase('/rest/v1/calon_memberships',v.token,{method:'POST',body:JSON.stringify({business_id:id,user_id:user})});
   else await supabase(`/rest/v1/calon_memberships?business_id=eq.${id}&user_id=eq.${user}`,v.token,{method:'DELETE'});
  }
  return go(request,action!=='create'&&isUuid(id)?`/pilot/admin?business=${id}&saved=1`:'/pilot/admin?saved=1');
 }catch{return go(request,action==='forgot'?'/pilot/forgot?sent=1':action==='reset'?'/pilot/reset?error=1':action==='password'?'/pilot/password?error=1':action==='login'?'/pilot/login?error=1':action.startsWith('signal-')?'/pilot/admin/signals?error=1':'/pilot/admin?error=1');}
}
