import Link from 'next/link';
import {requireAdmin,businesses,supabase} from '@/lib/pilot/server';
import {REQUEST_FIELDS,type PilotRequest} from '@/lib/pilot/pilot-tools';
import {RequestStatus} from './request-status';
export default async function Requests(){
 const {token}=await requireAdmin();const all=await businesses(token);
 const rows=await supabase<PilotRequest[]>(`/rest/v1/calon_pilot_requests?select=${REQUEST_FIELDS}&order=created_at.desc&limit=100`,token);
 return <><div className="pilot-top"><Link href="/pilot/admin">← Founder console</Link></div><section className="pilot-card pilot-hero"><small>FOUNDER CONSOLE</small><h1>Service requests</h1><p>Review pilot campaign briefs. Acknowledge and contact the owner to confirm scope, price and assets. Expected turnaround is 2–3 working days after confirmation. No automatic booking or payment. The inbox is the source of truth even if email fails.</p></section>{!rows.length&&<p>No requests yet.</p>}{rows.map(r=><section className="pilot-card" key={r.id}><small>{r.kind==='team'?'Calon Team':'Calon Collabs'} · {r.created_at.slice(0,10)}</small><h2>{all.find(b=>b.id===r.business_id)?.name??'Workspace'}</h2><p className="pilot-output">{r.brief}</p><RequestStatus id={r.id} initial={r.status}/></section>)}</>;
}
