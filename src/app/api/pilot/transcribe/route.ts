import {NextResponse} from 'next/server';
import {identity,businesses,supabase} from '@/lib/pilot/server';
import {displayOrder,isUuid} from '@/lib/pilot/config';
import {audioFormat,DICTATION_MAX_BYTES} from '@/lib/pilot/dictation';
export const dynamic='force-dynamic';
export const maxDuration=90;
const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
const fail=(error:string,status=400)=>reply({error},status);
export async function POST(req:Request){
 const url=new URL(req.url);
 if(process.env.CALON_PILOT_MODE!=='1'||req.headers.get('origin')!==url.origin)return fail('Unavailable',403);
 const id=url.searchParams.get('business_id')??'';
 if(!isUuid(id))return fail('Choose a workspace.');
 const format=audioFormat(req.headers.get('content-type'));
 if(!format)return fail('Unsupported recording format. Try another browser or keyboard dictation.',415);
 const length=req.headers.get('content-length');
 if(length!==null&&(!/^\d+$/.test(length)||Number(length)>DICTATION_MAX_BYTES))return fail('Recording too large. Try a shorter message.',413);
 try{
  const session=await identity();
  if(!session)return fail('Sign in again.',401);
  const b=(await businesses(session.token)).find(x=>x.id===id&&x.active);
  if(!b||!displayOrder(b).includes('ask'))return fail('Workspace unavailable.',403);
  const key=process.env.OPENAI_API_KEY;
  if(!key)return fail('Dictation is not configured. You can still type.',503);
  if(!req.body)return fail('No audio recorded.');
  const reader=req.body.getReader();
  const chunks:ArrayBuffer[]=[];
  let size=0;
  try{
   while(true){
    const {done,value}=await reader.read();
    if(done)break;
    size+=value.byteLength;
    if(size>DICTATION_MAX_BYTES){await reader.cancel();return fail('Recording too large. Try a shorter message.',413);}
    // Copy only the bytes in this chunk, not the backing buffer of the stream.
    const copy=new Uint8Array(value.byteLength);copy.set(value);chunks.push(copy.buffer);
   }
  }finally{reader.releaseLock();}
  if(!size)return fail('No audio recorded.');
  // Reuse the founder-controlled text allowance and per-business burst guard.
  const allowed=await supabase<boolean>('/rest/v1/rpc/calon_reserve_pilot_call',session.token,{
   method:'POST',body:JSON.stringify({p_business:id,p_module:'ask',p_kind:'text'})});
  if(!allowed)return fail('AI allowance reached. Contact Calon or try later.',429);
  const body=new FormData();
  body.set('file',new Blob(chunks,{type:format.mime}),'dictation.'+format.extension);
  body.set('model',process.env.OPENAI_TRANSCRIPTION_MODEL||'gpt-transcribe');
  const r=await fetch('https://api.openai.com/v1/audio/transcriptions',{
   method:'POST',headers:{Authorization:'Bearer '+key},body,cache:'no-store',redirect:'error',
   signal:AbortSignal.any([AbortSignal.timeout(45_000),req.signal])});
  if(!r.ok){
   // Do not log audio, transcript, upstream response contents or credentials.
   console.warn('Calon dictation provider status',r.status);
   if(r.status===429)return fail('Dictation is busy or the AI limit was reached. Try later.',429);
   if(r.status===400||r.status===415||r.status===422)return fail('Could not read this recording. Try again or type instead.',422);
   return fail('Dictation provider unavailable. You can still type.',502);
  }
  const result=await r.json() as {text?:unknown};
  if(typeof result.text!=='string'||!result.text.trim())return fail('No speech recognised. Try again in a quieter place.',422);
  // The editor enforces its own 1,600-character limit and reports clipping.
  return reply({text:result.text.trim().slice(0,8192)});
 }catch(e){
  return fail(e instanceof Error&&['TimeoutError','AbortError'].includes(e.name)?'Dictation timed out. Try a shorter recording.':'Dictation unavailable. You can still type.',503);
 }
}
