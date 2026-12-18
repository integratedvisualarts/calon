import {NextResponse} from 'next/server';
import {identity,adminStatus,businesses,supabase} from '@/lib/pilot/server';
import {isUuid,displayOrder} from '@/lib/pilot/config';
import {rivalsFrom} from '@/lib/pilot/workspace-docs';
import {validPlace,nearbyRequest,candidates,fields,searchMask,type Place} from '@/lib/pilot/places';
const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
const fail=(error:string,status=400)=>reply({error},status);
export const maxDuration=45;
export async function POST(req:Request){
 if(process.env.CALON_PILOT_MODE!=='1'||req.headers.get('origin')!==new URL(req.url).origin)return fail('Unavailable',403);
 let actionForLog='';
 try{
  const raw=await req.text();
  if(raw.length>2000)return fail('Invalid input');
  const x=JSON.parse(raw);
  if(!x||typeof x.business!=='string'||!isUuid(x.business))return fail('Choose a workspace.');
  const session=await identity();
  if(!session)return fail('Sign in again.',401);
  const {token}=session;
  const b=(await businesses(token)).find(v=>v.id===x.business&&v.active);
  if(!b)return fail('Workspace unavailable.',403);
  const action=x.action;actionForLog=action;
  if(!['link','unlink','find','reviews','nearby','rival'].includes(action))return fail('Unknown action.');
  const mod=action==='reviews'?'reputation':action==='nearby'||action==='rival'?'rivals':'founder';
  if(mod==='founder'?!await adminStatus(token):!displayOrder(b).includes(mod))return fail('Access denied.',403);
  if(b.google_place_id===undefined)return fail('Apply the Places database migration first.',503);
  if(action==='link'||action==='unlink'){
   if(action==='link'&&!validPlace(x.id))return fail('Select a valid place.');
   const updated=await supabase<{id:string}[]>('/rest/v1/calon_businesses?id=eq.'+b.id+'&select=id',token,{
    method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify({google_place_id:action==='link'?x.id:null})});
   return updated?.length===1?reply({ok:true}):fail('Could not confirm the update.',409);
  }
  const key=process.env.GOOGLE_PLACES_API_KEY;
  if(!key)return fail('Places is not configured on this deployment.',503);
  async function google(method:'details'|'nearby'|'text',path:string,mask:string,body?:unknown){
   const ok=await supabase<boolean>('/rest/v1/rpc/calon_places_reserve',token,{method:'POST',
    body:JSON.stringify({p_business:x.business,p_method:method,p_module:mod})});
   if(!ok)throw Error('quota');
   const r=await fetch('https://places.googleapis.com/v1/places'+path,{method:body?'POST':'GET',
    headers:{'X-Goog-Api-Key':key!,'X-Goog-FieldMask':mask,'Content-Type':'application/json'},
    body:body?JSON.stringify(body):undefined,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8500)});
   if(!r.ok)throw Error('places-'+r.status);
   return r.json();
  }
  const own=b.google_place_id;
  if(action==='find'||action==='rival'){
   if(!b.location.trim())return fail('Add a town or postcode to the workspace first.');
   let name=b.name;
   if(action==='rival'){
    const rows=await supabase<{data:{rivals:unknown}}[]>('/rest/v1/calon_workspace_docs?business_id=eq.'+b.id+'&kind=eq.rivals&slot=eq.main&select=data',token);
    const match=rivalsFrom(rows[0]?.data.rivals??[]).find(r=>r.name===x.name);
    if(!match)return fail('Save this rival first.');
    name=match.name;
   }
   const data=await google('text',':searchText',searchMask(action==='rival'),{textQuery:[name,b.location,'UK'].join(', '),regionCode:'GB',pageSize:5});
   return reply({places:candidates(data.places??[],action==='rival'?own:null)});
  }
  if(!validPlace(own))return fail('Ask the founder to link the business in Google Places first.');
  if(action==='reviews'){
   const result=await google('details','/'+own,fields+',rating,userRatingCount,reviews,reviewSummary');
   return reply({places:[result]});
  }
  if(![1,3,5].includes(x.miles)||b.sector==='other')return fail('Choose a supported sector and radius.');
  const center:Place=await google('details','/'+own,'id,location');
  const body=nearbyRequest(b.sector,center.location,x.miles);
  if(!body)return fail('Could not locate this business.');
  const data=await google('nearby',':searchNearby',searchMask(true),body);
  return reply({places:candidates(data.places??[],own)});
 }catch(e){
  const msg=e instanceof Error?e.message:'';
  if(msg==='quota'||msg==='places-429')return fail('Places request limit reached. Check founder usage and try later.',429);
  if(msg==='places-403')return fail('Google declined access. Check API restrictions and billing.',502);
  if(msg==='places-404')return fail('Listing unavailable. Ask the founder to check the link.',404);
  if(actionForLog==='link'||actionForLog==='unlink')return fail('Could not save the Google link. Check database constraints and founder permissions.',503);
  return fail('Lookup unavailable. Check the Places migration and provider settings.',503);
 }
}
