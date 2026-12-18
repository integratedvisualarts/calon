import {NextResponse} from 'next/server';
import {identity,adminStatus,supabase} from '@/lib/pilot/server';
import {isUuid} from '@/lib/pilot/config';

export const dynamic='force-dynamic';
function go(req:Request,path:string){return NextResponse.redirect(new URL(path,req.url),303);}

export async function POST(req:Request){
 if(process.env.CALON_PILOT_MODE!=='1')return new NextResponse('Pilot mode disabled',{status:404});
 if(req.headers.get('origin')!==new URL(req.url).origin)return new NextResponse('Invalid origin',{status:403});
 let id='';
 try{
  const session=await identity();
  if(!session)return go(req,'/pilot/login');
  if(!await adminStatus(session.token))return new NextResponse('Forbidden',{status:403});
  const form=await req.formData();
  id=String(form.get('business_id')??'');
  const confirmation=String(form.get('confirmation')??'');
  if(!isUuid(id))return go(req,'/pilot/admin?delete_error=1');
  const errorPath='/pilot/admin?business='+id+'&delete_error=1';
  if(!confirmation||confirmation.length>120||form.get('acknowledge')!=='yes')return go(req,errorPath);
  const removed=await supabase<boolean>('/rest/v1/rpc/calon_delete_business',session.token,{
   method:'POST',body:JSON.stringify({p_business:id,p_confirmation:confirmation})});
  if(removed!==true)return go(req,errorPath);
  return go(req,'/pilot/admin?deleted=1');
 }catch{
  return go(req,isUuid(id)?'/pilot/admin?business='+id+'&delete_error=1':'/pilot/admin?delete_error=1');
 }
}
