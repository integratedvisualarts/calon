import Link from 'next/link';
import { requireAdmin,businesses,supabase } from '@/lib/pilot/server';
import { CATEGORIES,CONFIDENCE,SIGNAL_FIELDS,isCurrentSignal,type Signal } from '@/lib/pilot/signals';
import { displayOrder } from '@/lib/pilot/config';
export default async function FounderSignals({searchParams}:{searchParams:Promise<{saved?:string;error?:string}>}){
 const {token}=await requireAdmin();
 const all=await businesses(token), q=await searchParams;
 const eligible=all.filter(b=>b.active&&displayOrder(b).includes('signals'));
 const records=await supabase<Signal[]>(`/rest/v1/calon_signals?select=${SIGNAL_FIELDS}&order=verified_at.desc&limit=100`,token);
 const today=new Date().toISOString().slice(0,10);
 return <><div className="pilot-top"><Link href="/pilot/admin">← Founder console</Link><Link href="/pilot">Customer view</Link></div>
 <section className="pilot-card pilot-hero"><small>UNIFIED SIGNAL REGISTRY</small><h1>Verified evidence.</h1><p>Record a real observation and explain why it matters to a specific business. Published records are immediately visible to that workspace&apos;s authorised owners while current. No sales data or personal customer information in this feed.</p></section>
 {q.saved&&<p role="status">Saved. Check the relevant customer dashboard.</p>}{q.error&&<p className="pilot-error" role="alert">Could not save. Check the evidence, dates, workspace and database migration.</p>}
 {eligible.length>0?<section className="pilot-card"><h2>Publish evidence</h2><form method="post" action="/api/pilot/signal-create">
 <label>Business<select name="business_id" required defaultValue=""><option value="" disabled>Select workspace</option>{eligible.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
 <label>Category<select name="category" required>{Object.entries(CATEGORIES).map(([key,label])=><option value={key} key={key}>{label}</option>)}</select></label>
 <label>Title<input name="title" required maxLength={120}/></label><label>Verified observation<textarea name="evidence" required maxLength={1200} rows={4}/></label>
 <label>Why it matters / suggested next move<textarea name="relevance" required maxLength={600} rows={3}/></label>
 <label>Source name<input name="source_name" required maxLength={120}/></label><label>Public source URL (optional)<input name="source_url" type="url" maxLength={500}/></label>
 <label>Evidence observed on (UTC date)<input name="observed_on" type="date" max={today} defaultValue={today} required/></label><label>Valid through (UTC date; no more than 90 days after observation)<input name="expires_on" type="date" min={today} required/></label>
 <label>Confidence in evidence (founder assessment)<select name="confidence" defaultValue="moderate">{CONFIDENCE.map(c=><option key={c}>{c}</option>)}</select></label><label>Limitations / uncertainty<textarea name="limitations" required maxLength={600} rows={3}/></label>
 <label className="pilot-check"><input name="verified" type="checkbox" required/>I checked the source, relevance and permission to share; no sales or personal customer data.</label><button>Publish evidence to workspace</button></form></section>:<p>No active workspace with Calon Signals enabled.</p>}
 <section className="pilot-card"><h2>Latest records (up to 100)</h2>{!records.length&&<p>No evidence recorded yet.</p>}{records.map(s=><article key={s.id} className="pilot-signal-admin"><h3>{s.title}</h3><p>{all.find(b=>b.id===s.business_id)?.name??'Workspace'} · {CATEGORIES[s.category]} · {s.withdrawn?'Withdrawn':isCurrentSignal(s)?'Current':'Expired'}</p><p>{s.evidence}</p><p className="pilot-muted">{s.source_name} · valid through {s.expires_on} UTC</p>{!s.withdrawn&&<form method="post" action="/api/pilot/signal-withdraw"><input type="hidden" name="signal_id" value={s.id}/><button className="pilot-secondary">Withdraw evidence</button></form>}</article>)}</section></>;
}
