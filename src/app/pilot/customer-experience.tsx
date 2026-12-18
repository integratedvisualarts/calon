'use client';
import {useEffect,useState} from 'react';
import {feedbackRows,type Feedback} from '@/lib/pilot/feedback';
import type {Business} from '@/lib/pilot/config';
import {goTo} from './portal-nav';
import {workspaceCall,SignalCampaign,useWorkspace} from './workspace-suite';

function ask(idea:string){
 goTo('module-ask');
 window.dispatchEvent(new CustomEvent('calon-ask-start',{detail:'Use this direct feedback theme to suggest a practical next step and a way to measure it. Consider relevant local dates and verified products. '+idea}));
}
export function FeedbackView({report,home=false,evidence}:{report:Feedback;home?:boolean;evidence?:string[]}){
 const {order}=useWorkspace();
 const source=report.period+' · '+report.total+' unique '+(report.total===1?'response':'responses');
 if(home)return <div className="cx-block"><small>Customer Experience · {source}</small><p>{report.summary}</p>
 <button type="button" className="pilot-secondary" onClick={()=>goTo('module-reputation')}>Explore feedback ideas →</button></div>;
 return <div className="cx-feedback">
 <article className="cx-block"><small>{evidence?'Founder review':'Direct feedback'} · {source}</small>
 <h3>{report.summary}</h3>
 {report.approvedAt&&<p>Approved {new Date(report.approvedAt).toLocaleDateString('en-GB')}</p>}
 <h3>What customers mentioned</h3>
 {report.topics.map((t,i)=><div key={i} className="cx-bar"><div><span>{t.title}</span><strong>{t.rows.length} of {report.total}</strong></div>
 <div aria-hidden="true"><i style={{width:(100*t.rows.length/report.total)+'%'}}/></div></div>)}
 <p>AI groups comments by topic. A response can mention several topics. Counts cover this import only.</p></article>
 <h3>Opportunities for you</h3>
 {report.topics.map((t,i)=>{
  const brief=t.title+'. '+t.action;
  return <article className="cx-block" key={i}><small>{({positive:'Strength',concern:'Needs attention',mixed:'Mixed feedback',neutral:'Observation'})[t.tone]} · {t.rows.length} {t.rows.length===1?'mention':'mentions'}</small>
   <h3>{t.title}</h3><p>{t.action}</p>
   {evidence?<details><summary>Check supporting comments</summary>{t.rows.map(n=><p key={n}>#{n} · {evidence[n-1]}</p>)}</details>:<>
   {order.includes('ask')&&<button type="button" className="pilot-secondary" onClick={()=>ask(brief)}>Ask Calon</button>}
   {t.campaign&&<SignalCampaign brief={'Propose a draft based on this direct feedback theme. Verify products and offers with the owner. '+brief}/>}</>}
  </article>;
 })}
 </div>;
}
const message=(e:unknown)=>e instanceof Error?e.message:'Please try again.';
export function FeedbackImport({business:b}:{business:Business}){
 const [raw,setRaw]=useState(''),[period,setPeriod]=useState(''),[ok,setOk]=useState(false);
 const [busy,setBusy]=useState(''),[status,setStatus]=useState('');
 const [saved,setSaved]=useState<Feedback|null>(null),[draft,setDraft]=useState<Feedback|null>(null);
 const [ready,setReady]=useState(false);
 useEffect(()=>{
  let live=true;
  workspaceCall(b.id,'feedback_read').then(d=>{if(live){setSaved(d.feedback);setReady(true)}}).catch(e=>{if(live)setStatus(message(e))});
  return ()=>{live=false};
 },[b.id]);
 let rows:string[]=[],count=0,duplicates=0,error='';
 if(raw.trim())try{({rows,count,duplicates}=feedbackRows(raw))}catch(e){error=message(e)}
 function change(text:string){setRaw(text);setDraft(null);setOk(false);setStatus('')}
 async function file(f:File){
  change('');setBusy('Reading file…');
  try{
   if(f.size>200000)throw Error('Choose a CSV under 200 KB.');
   const text=await f.text();
   const parsed=feedbackRows(text,true);
   change(parsed.rows.join('\n'));
   setStatus('Read '+parsed.count+' rows. Removed '+parsed.duplicates+' duplicates. Review the remaining comments below.');
  }catch(e){setStatus(message(e))}finally{setBusy('')}
 }
 async function submit(action:'analyse'|'approve'|'remove'){
  if(busy||!ready)return;
  if(action==='remove'&&!window.confirm('Remove the approved report for '+b.name+'?'))return;
  if(action==='approve'&&!window.confirm('Share this summary with '+b.name+' and replace any previously approved report?'))return;
  setStatus('');setBusy(action==='analyse'?'Analysing feedback…':'Saving…');
  try{
   const payload=action==='analyse'?{raw,period,confirmed:ok}:action==='approve'?{feedback:draft,confirmed:true}:{};
   const res=await workspaceCall(b.id,'feedback_'+action,payload);
   if(action==='analyse'){setDraft(res.feedback);setStatus('Review each theme and its supporting comments before sharing.')}
   else if(action==='approve'){setSaved(res.feedback);change('');setPeriod('');setStatus('Shared with the owner. Reload any open dashboard to see the update.')}
   else{setSaved(null);setStatus('Approved report removed.')}
  }catch(e){setStatus(message(e))}finally{setBusy('')}
 }
 return <details className="cx-import"><summary>Historical feedback · {saved?saved.total+' responses':'Import or paste'}</summary>
 {saved&&<div className="cx-block"><small>Shared with {b.name} · {saved.period}</small><p>{saved.summary}</p>
 <button type="button" disabled={!!busy} onClick={()=>submit('remove')}>Remove report</button></div>}
 <p>Use authorised, anonymous customer feedback only. Remove names, contact information, order references and sensitive details. Exclude Google Maps reviews.</p>
 <fieldset disabled={!!busy||!ready}>
 <label>Source and period<input value={period} maxLength={80} placeholder="In-store survey, November 2026" onChange={e=>{setPeriod(e.target.value);setDraft(null);setOk(false)}}/></label>
 <label>Import a single-column CSV headed feedback<input type="file" accept=".csv,text/csv" onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)void file(f)}}/></label>
 <label>Or paste one comment per line<textarea rows={6} value={raw} onChange={e=>change(e.target.value)} placeholder="Paste anonymous responses here"/></label>
 <p>{error||count+' rows · '+duplicates+' duplicates · '+rows.length+' to analyse'}</p>
 <small>Up to 150 unique comments and 30,000 characters. Each approved import replaces the last report. To combine periods, include them in one file.</small>
 <label className="pilot-check"><input type="checkbox" checked={ok} onChange={e=>setOk(e.target.checked)}/>I have checked these comments are anonymous and authorised for AI analysis by OpenAI.</label>
 <button type="button" disabled={!rows.length||!ok||!period.trim()||!!draft} onClick={()=>submit('analyse')}>Analyse feedback</button>
 </fieldset><p role="status">{busy||status}</p>
 {draft&&<><FeedbackView report={draft} evidence={rows}/><button type="button" disabled={!!busy||!ok} onClick={()=>submit('approve')}>Approve and share with owner</button>
 <button type="button" disabled={!!busy} onClick={()=>{setDraft(null);setStatus('Draft discarded.')}}>Discard draft</button></>}
 </details>;
}
