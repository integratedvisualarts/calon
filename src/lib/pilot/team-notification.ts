import 'server-only';
import type {PilotRequest} from './pilot-tools';
// All destination and sender settings are server-side, never taken from a pilot's input.
// Provider acceptance is not a guarantee of delivery. No automatic retry after ambiguous failure.
export async function notifyFounder(request:PilotRequest,businessName:string):Promise<'accepted'|'unconfirmed'>{
 const key=process.env.RESEND_API_KEY,from=process.env.CALON_TEAM_FROM_EMAIL,to=process.env.CALON_FOUNDER_EMAIL;
 if(!key||!from||!to)return 'unconfirmed';
 try{
  const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json','Idempotency-Key':`calon-team-${request.id}`},body:JSON.stringify({from,to:[to],subject:'New Calon Team campaign request',text:`Business: ${businessName}\nRequest: ${request.id}\nSubmitted: ${request.created_at}\n\n${request.brief}\n\nOpen the founder console → Service requests to acknowledge and confirm scope. Expected turnaround: 2–3 working days from scope and asset confirmation.`}),cache:'no-store',signal:AbortSignal.timeout(10000)});
  if(!response.ok){console.error('Calon Team email provider rejected request',response.status);return 'unconfirmed';}
  const result=await response.json() as {id?:unknown};return typeof result.id==='string'&&result.id.length>0?'accepted':'unconfirmed';
 }catch{console.error('Calon Team email acceptance unconfirmed');return 'unconfirmed';}
}
