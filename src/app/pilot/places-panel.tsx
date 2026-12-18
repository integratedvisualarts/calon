'use client';
import {useState,type ReactNode} from 'react';
import {useRouter} from 'next/navigation';
import type {Business} from '@/lib/pilot/config';
import type {Place} from '@/lib/pilot/places';
import {rivalsFrom} from '@/lib/pilot/workspace-docs';
import {loadDocs} from './workspace-suite';

function Source({url,children}:{url?:string;children:ReactNode}){
 return url?.startsWith('https://')?<a href={url} target="_blank" rel="noopener noreferrer">{children}</a>:<>{children}</>;
}
function ReviewSummary({s}:{s:Place['reviewSummary']}){
 if(!s?.text?.text||!s.disclosureText?.text||!s.reviewsUri?.startsWith('https://')||!s.flagContentUri?.startsWith('https://'))return null;
 return <div className="cx-google" translate="no"><strong>Review summary</strong><p>{s.text.text}</p>
 <div>{s.disclosureText.text}</div><Source url="https://support.google.com/local-listings/answer/9851099">About this summary</Source> · <Source url={s.reviewsUri}>See reviews</Source>
 <div>For a correction or removal under applicable law, use <Source url={s.flagContentUri}>Report summary</Source>.</div></div>;
}
export function PlacesPanel({business:b,mode}:{business:Business;mode:'founder'|'rivals'|'reviews'}){
 const router=useRouter();
 const [miles,setMiles]=useState(1);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState('');
 const [places,setPlaces]=useState<Place[]>([]);
 const [names,setNames]=useState<string[]>([]);
 const [linked,setLinked]=useState(b.google_place_id);
 const founder=mode==='founder';
 async function request(action:string,extra:{id?:string;name?:string}={}){
  if(busy)return;
  setBusy(true);setMessage('');setPlaces([]);
  try{
   if(action==='list'){
    setNames([]);
    const rows=await loadDocs(b.id,'rivals','main');
    const list=rivalsFrom(rows[0]?.data.rivals??[]).map(r=>r.name).filter(Boolean);
    setNames(list);
    if(!list.length)setMessage('Save a rival below first.');
    return;
   }
   const response=await fetch('/api/pilot/places',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({business:b.id,action,miles,...extra})});
   const data=await response.json();
   if(!response.ok){setMessage(data.error||'Check your connection and try again.');return;}
   if(data.ok){
    setLinked(extra.id??null);setMessage(extra.id?'Listing linked.':'Listing disconnected.');router.refresh();return;
   }
   setPlaces(data.places);
   if(!data.places.length)setMessage('No matching listings found.');
  }catch{setMessage('Unable to load listings. Please try again.');}
  finally{setBusy(false);}
 }
 if(linked===undefined)return founder?<p>Google linking needs database update 009.</p>:null;
 return <div className="pilot-places">
  <h3>{founder?'Google listing':mode==='reviews'?'Reviews on Google Maps':'Nearby businesses'}</h3>
  {founder?<><p>{b.name} · {b.location} · {linked?'Linked':'Unlinked'}</p>
   <p>Save any changes to the business name or location before searching. Check the address before linking.</p>
   <button type="button" disabled={busy} onClick={()=>request('find')}>Find listing</button>
   {linked&&<button type="button" disabled={busy} onClick={()=>{if(window.confirm('Disconnect this Google listing?'))void request('unlink');}}>Disconnect</button>}</>:
   mode==='reviews'?linked?<><p>Google selects up to five reviews by relevance.</p>
    <button type="button" disabled={busy} onClick={()=>request('reviews')}>Check reviews</button></>:<p>Ask Calon to link your Google listing.</p>:
   <>{linked&&b.sector!=='other'?<>
    <label>Distance from {b.name}<select value={miles} disabled={busy} onChange={e=>{setMiles(Number(e.target.value));setPlaces([]);setMessage('');}}>
     {[1,3,5].map(n=><option key={n} value={n}>{n} mile{n===1?'':'s'}</option>)}</select></label>
    <button type="button" disabled={busy} onClick={()=>request('nearby')}>Find similar businesses</button></>:
    <p>{linked?'Nearby search is unavailable for this sector.':'Ask Calon to link your listing for nearby search.'}</p>}
    <button type="button" disabled={busy} onClick={()=>request('list')}>Load saved rivals</button>
    {names.length>0&&<><p>Choose a rival to search. Check the address of each match.</p>
     {names.map((name,i)=><button key={i} type="button" disabled={busy} onClick={()=>request('rival',{name})}>{name}</button>)}</>}</>}
  <div role="status">{busy?'Working…':message}</div>
  {places.length>0&&<div className="places-results">
   <span translate="no" className="places-credit">Google Maps</span>
   {places.map(p=><article key={p.id}>
    <strong><Source url={p.googleMapsUri}>{p.displayName?.text}</Source></strong>
    <p>{p.formattedAddress}</p>
    {founder?<button type="button" disabled={busy||linked===p.id||!p.formattedAddress} onClick={()=>{
     if(window.confirm('Link '+b.name+' to '+p.displayName?.text+' at '+p.formattedAddress+'?'))void request('link',{id:p.id});
    }}>{linked===p.id?'Linked':'Link this listing'}</button>:<p>{p.rating==null?'No rating available':p.rating+' / 5'}{p.userRatingCount!=null?' · '+p.userRatingCount+' ratings':''}</p>}
    {mode==='reviews'&&<ReviewSummary s={p.reviewSummary}/>}
    {mode==='reviews'&&!p.reviews?.length&&<p>No review sample available.</p>}
    {p.reviews?.slice(0,5).map((r,i)=><details key={i}><summary>
     {r.authorAttribution?.photoUri?.startsWith('https://')&&<img alt="" src={r.authorAttribution.photoUri} width={26} height={26} loading="lazy" referrerPolicy="no-referrer"/>} {r.authorAttribution?.displayName||'Reviewer'} · {r.rating} / 5 · {r.relativePublishTimeDescription}</summary>
     <Source url={r.authorAttribution?.uri}>{r.authorAttribution?.displayName}</Source>
     <p dir="auto">{r.originalText?.text}</p>{r.googleMapsUri&&<Source url={r.googleMapsUri}>View review</Source>}</details>)}
    {p.attributions?.map((a,i)=><div key={i}><Source url={a.providerUri}>{a.provider}</Source></div>)}
   </article>)}
  </div>}
  <small><Source url="https://maps.google.com/help/terms_maps/">Google Maps terms</Source> · <Source url="https://policies.google.com/privacy">Google privacy</Source></small>
 </div>;
}
