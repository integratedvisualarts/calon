import {FeedbackView} from './customer-experience';
import {approvedFeedback} from '@/lib/pilot/feedback-server';
import {PlacesPanel} from './places-panel';
import Link from "next/link";
import {requireIdentity,adminStatus,businesses,supabase} from "@/lib/pilot/server";
import {displayOrder,MODULES,isUuid} from "@/lib/pilot/config";
import {SIGNAL_FIELDS,isCurrentSignal,type Signal} from "@/lib/pilot/signals";
import {PilotToolProvider,LocalCards,ToolPanel,CampaignEntry,PortalHome,AskPage} from "./pilot-tools";
import {WorkspaceSuite,ResearchPanel,RivalSetup,SalesPanel,BrandKit} from "./workspace-suite";
import {opportunityName} from '@/lib/pilot/dashboard';
import {VisibilityBenchmark} from './visibility-benchmark';
import {ProductPanel} from './product-panel';
import {eventsFor} from '@/lib/pilot/community-calendar';
import {CommunityPreview,CommunityCalendar} from './community-calendar';
import {PortalNav,ModuleView,ProfileShortcut} from "./portal-nav";

const sectorLabels = { restaurant: "Restaurant", grocery: "Grocery", barber: "Barber", clothing: "Clothing store", other: "Independent business" } as const;

export default async function PilotHome({ searchParams }: { searchParams: Promise<{ business?: string }> }) {
  const { token, user } = await requireIdentity();
  const [admin, all, q] = await Promise.all([adminStatus(token), businesses(token), searchParams]);
  const b = q.business ? (isUuid(q.business) ? all.find(x => x.id === q.business) : undefined) : all.find(x => x.active);
  const available = all.filter(x => x.active);

  if (!b || !b.active) return <>
    <div className="pilot-top">
      <span>{user.email}</span>
      {admin && <Link href="/pilot/admin">Founder console →</Link>}
      <form action="/api/pilot/logout" method="post"><button className="pilot-secondary">Sign out</button></form>
    </div>
    <section className="pilot-card"><h1>Your workspace is not available yet.</h1><p>Contact the Calon team to complete onboarding.</p></section>
    {available.length > 0 && <Link href="/pilot">Return to your workspace</Link>}
  </>;

  const order = displayOrder(b);
  const today = new Date().toISOString().slice(0,10);
  const localToday=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const community=order.includes('local')?eventsFor(b.location,localToday):[];
  const [feedback, rawSignals] = await Promise.all([
    approvedFeedback(b,token).catch(()=>null),
    order.includes('signals') ? supabase<Signal[]>(`/rest/v1/calon_signals?select=${SIGNAL_FIELDS}&business_id=eq.${b.id}&withdrawn=eq.false&observed_on=lte.${today}&expires_on=gte.${today}&order=verified_at.desc&limit=10`,token) : Promise.resolve([] as Signal[]),
  ]);
  const signals=rawSignals.filter(s=>isCurrentSignal(s));

  const profile=<section className="pilot-profile"><h1>Business profile</h1><dl><div><dt>Business</dt><dd>{b.name}</dd></div><div><dt>Sector</dt><dd>{sectorLabels[b.sector]}</dd></div><div><dt>Location</dt><dd>{b.location||'Not provided'}</dd></div><div><dt>Website</dt><dd>{b.website||'Not provided'}</dd></div><div><dt>Sales sharing</dt><dd>{b.sales_enabled?'Enabled':'Not enabled'}</dd></div><div><dt>Signed in as</dt><dd>{user.email||'Authenticated user'}</dd></div></dl><p><Link href="/pilot/password">Change password</Link></p><form action="/api/pilot/logout" method="post"><button className="pilot-secondary" type="submit">Sign out</button></form>{order.includes('campaigns')&&<BrandKit/>}<details><summary>Data, privacy and permissions</summary><p>Contact the Calon team to update business details. Shared records are visible to authorised business users and the founder. Ask Calon history is private to your account. AI requests send relevant business context and selected uploads to OpenAI. Do not include personal customer information, payment details or credentials. Sales sharing requires owner agreement. Nothing is published automatically.</p></details></section>;
  return <WorkspaceSuite key={b.id} business={b} order={order}><PilotToolProvider business={b.id} order={order}><div className="pilot-workspace pilot-release"><div className="pilot-workspace-content"><div className="pilot-workspace-bar"><div className="pilot-workspace-identity"><strong>{b.name}</strong><span>{sectorLabels[b.sector]}{b.location?` · ${b.location}`:''}</span></div><div className="pilot-workspace-actions">{admin&&<Link href="/pilot/admin">Founder console</Link>}<ProfileShortcut/></div></div>
  {available.length>1&&<nav className="pilot-workspace-switch" aria-label="Workspaces">{available.map(x=><Link key={x.id} href={`/pilot?business=${x.id}`} aria-current={x.id===b.id?'page':undefined}>{x.name}</Link>)}</nav>}
  <PortalNav localDetails={order.includes('local')?{'op-weather':<><h1>Weather</h1><LocalCards kind="weather"/></>,'op-festivals':<><h1>Festivals</h1><CommunityPreview events={community.filter(e=>e.scope==='Global'||e.scope==='UK'||e.scope==='Wales')} heading="Upcoming celebrations"/><LocalCards kind="holiday"/><details><summary>Other local celebrations and public findings</summary><ResearchPanel sections={['LOCAL']} controls/></details></>,'op-events':<><h1>Local events</h1><CommunityPreview events={community.filter(e=>e.approach==='footfall'||!['Global','UK','Wales'].includes(e.scope))} heading="Upcoming regional events"/><LocalCards kind="event"/><ResearchPanel sections={['LOCAL']} controls/></>}:{} } products={b.sales_enabled&&order.includes('sales')?<ProductPanel/>:<p>Not linked. Ask the founder to enable sales data sharing.</p>} order={order} home={<PortalHome business={b} order={order} signals={signals} community={community} feedbackCard={feedback&&<FeedbackView report={feedback} home/>}/>} profile={profile}>
    {order.filter(id=>id!=='signals').map(id=><ModuleView id={id} key={id}>{id!=='ask'&&id!=='campaigns'&&<h1>{{local:'Local calendar',rivals:'Rival Watch',visibility:'Be discovered',reputation:opportunityName('service',b.sector),sales:opportunityName('sales',b.sector),team:'Calon Team',collabs:'Calon Collabs'}[id as 'local'|'rivals'|'visibility'|'reputation'|'sales'|'team'|'collabs']||MODULES[id]}</h1>}
      {id==='local'&&<CommunityCalendar events={community} business={b} order={order}><LocalCards/><ResearchPanel sections={['LOCAL']} controls/></CommunityCalendar>}
      {id==='ask'&&<AskPage/>}
      {id==='campaigns'&&<CampaignEntry signals={signals}/>}
      {id==='rivals'&&<><PlacesPanel key={b.id} mode="rivals" business={b}/><RivalSetup/></>}
      {id==='reputation'&&feedback&&<FeedbackView report={feedback}/>}
      {id==='reputation'&&<PlacesPanel key={b.id} mode="reviews" business={b}/>}
      {id==='visibility'&&<VisibilityBenchmark/>}
      {id==='reputation'&&<h3>Public research</h3>}
      {id==='reputation'&&<ResearchPanel sections={['REVIEWS']} controls/>}
      {(id==='reputation'||id==='team')&&<ToolPanel module={id} website={b.website}/>}
      {id==='collabs'&&<p>Coming soon. For human creative support, use Calon Team.</p>}
      {id==='sales'&&b.sales_enabled&&<SalesPanel/>}
    </ModuleView>)}
  </PortalNav></div></div></PilotToolProvider></WorkspaceSuite>;
}
