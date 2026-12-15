import Link from "next/link";
import { House, Radar, LayoutGrid, Megaphone, MessageCircle, UserRound, Bell, LogOut, ChevronRight } from "lucide-react";
import { requireIdentity, adminStatus, businesses } from "@/lib/pilot/server";
import { displayOrder, MODULES, isUuid, type ModuleId } from "@/lib/pilot/config";

const moduleDetails: Record<ModuleId, { eyebrow: string; description: string; status: string; light?: boolean }> = {
  signals: { eyebrow: "Understand · Anticipate", description: "Bring verified business and local evidence together to identify your next opportunity.", status: "Evidence feed not connected", light: true },
  local: { eyebrow: "Your neighbourhood", description: "Plan around local events, cultural occasions and weather relevant to your business.", status: "Local sources not connected" },
  rivals: { eyebrow: "Keep watch", description: "Follow competitor activity and verified changes in your local market.", status: "No rival monitoring connected" },
  visibility: { eyebrow: "Being found", description: "Understand how customers discover your business through search and AI answers.", status: "Visibility checks not connected" },
  reputation: { eyebrow: "Listen and learn", description: "Understand customer feedback and prepare responses for your approval.", status: "Review sources not connected", light: true },
  campaigns: { eyebrow: "Create · Execute", description: "Turn a business objective or verified opportunity into a campaign draft.", status: "Creation tools not active", light: true },
  collabs: { eyebrow: "Create together", description: "Discover ways to work with local creators and collaborators.", status: "Collaboration requests not active" },
  team: { eyebrow: "Human expertise", description: "Request hands-on creative and marketing support from the Calon team.", status: "Service requests not active", light: true },
  ask: { eyebrow: "Your intelligence assistant", description: "Ask questions about your business using the information you choose to share.", status: "AI assistant not connected" },
  sales: { eyebrow: "Your trading picture", description: "Understand takings and product performance when appropriate sales records are available.", status: "No sales records connected", light: true },
};

const moduleIcons = {
  signals: LayoutGrid, local: Radar, rivals: Radar, visibility: Radar,
  reputation: MessageCircle, campaigns: Megaphone, collabs: UserRound,
  team: UserRound, ask: MessageCircle, sales: LayoutGrid,
};
const sectorLabels = { restaurant: "Restaurant", grocery: "Grocery", barber: "Barber", other: "Independent business" } as const;

export default async function PilotHome({ searchParams }: { searchParams: Promise<{ business?: string }> }) {
  const { token, user } = await requireIdentity();
  const admin = await adminStatus(token);
  const all = await businesses(token);
  const q = await searchParams;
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
  return <div className="pilot-workspace" id="workspace-top">
    <aside className="pilot-sidebar">
      <p className="pilot-eyebrow">Your workspace</p>
      <nav aria-label="Dashboard navigation">
        <a href="#workspace-top" className="pilot-nav-home"><House size={18} aria-hidden="true" /> Home</a>
        {order.map(id => {
          const Icon = moduleIcons[id];
          return <a key={id} href={`#module-${id}`}><Icon size={18} aria-hidden="true" /> <span>{MODULES[id]}</span></a>;
        })}
        <a href="#workspace-profile"><UserRound size={18} aria-hidden="true" /> Business profile</a>
      </nav>
      <div className="pilot-sidebar-note">Nothing posts until you approve it.</div>
    </aside>
    <div className="pilot-workspace-content">
      <div className="pilot-workspace-bar">
        <div className="pilot-workspace-identity"><span className="pilot-eyebrow">Founding pilot edition</span><strong>{b.name}</strong><span>{sectorLabels[b.sector]}{b.location ? ` · ${b.location}` : ""}</span></div>
        <div className="pilot-workspace-actions">
          {admin && <Link href="/pilot/admin" className="pilot-console-link">Founder console <ChevronRight size={16} aria-hidden="true" /></Link>}
          <form action="/api/pilot/logout" method="post"><button className="pilot-secondary" type="submit"><LogOut size={16} aria-hidden="true" /> Sign out</button></form>
        </div>
      </div>
      {available.length > 1 && <nav className="pilot-workspace-switch" aria-label="Workspaces">{available.map(x => <Link key={x.id} href={`/pilot?business=${x.id}`} aria-current={x.id === b.id ? "page" : undefined}>{x.name}</Link>)}</nav>}
      <section className="pilot-welcome">
        <p className="pilot-eyebrow">Your business. Your next move.</p>
        <h1>Welcome to Calon.</h1>
        <p>Your intelligence workspace for <strong>{b.name}</strong>.</p>
        <div className="pilot-readiness" role="note"><Bell size={18} aria-hidden="true" /><div><strong>Your workspace is set up.</strong><p>Intelligence and creation tools are being connected. No simulated results are displayed here.</p></div></div>
      </section>
      <nav className="pilot-mobile-nav" aria-label="Jump to dashboard module">{order.map(id => <a key={id} href={`#module-${id}`}>{MODULES[id]}</a>)}<a href="#workspace-profile">Business profile</a></nav>
      <div className="pilot-section-heading"><div><p className="pilot-eyebrow">Understand · Anticipate · Recommend · Execute</p><h2>Your dashboard</h2></div><span>{order.length} configured modules</span></div>
      <div className="pilot-dashboard-grid">
        {order.map((id, i) => {
          const info = moduleDetails[id];
          const Icon = moduleIcons[id];
          return <section id={`module-${id}`} className={`pilot-module${info.light ? " pilot-module-light" : ""}`} key={id} aria-labelledby={`heading-${id}`}>
            <div className="pilot-module-top"><span className="pilot-module-icon"><Icon size={22} aria-hidden="true" /></span><span className="pilot-module-index">{String(i + 1).padStart(2, "0")} / {info.eyebrow}</span></div>
            <h3 id={`heading-${id}`}>{MODULES[id]}</h3>
            <p>{info.description}</p>
            <div className="pilot-module-status"><span aria-hidden="true" />{info.status}</div>
          </section>;
        })}
      </div>
      {!b.sales_enabled && <p className="pilot-consent-note">Sales intelligence is disabled. No sales or product-performance data will be inferred.</p>}
      <section id="workspace-profile" className="pilot-profile" aria-labelledby="profile-title">
        <p className="pilot-eyebrow">Workspace configuration</p><h2 id="profile-title">Business profile</h2>
        <dl><div><dt>Business</dt><dd>{b.name}</dd></div><div><dt>Sector</dt><dd>{sectorLabels[b.sector]}</dd></div><div><dt>Location</dt><dd>{b.location || "Not provided"}</dd></div><div><dt>Website</dt><dd>{b.website || "Not provided"}</dd></div><div><dt>Sales access</dt><dd>{b.sales_enabled ? "Enabled by founder configuration" : "Not enabled"}</dd></div><div><dt>Signed in as</dt><dd>{user.email || "Authenticated user"}</dd></div></dl>
        <p>Contact the Calon team to update your business details.</p>
      </section>
    </div>
  </div>;
}
