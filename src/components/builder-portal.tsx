"use client";

import { brand } from "@/data/brands";
import { business } from "@/data/demo-data";
import { builderChannels } from "@/data/builder-channels";
import type { Campaign } from "@/lib/channels";
import { useStore } from "@/lib/store";
import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/**
 * The campaign builder as its own space. Seven steps, three ways to make the words,
 * and one rule said plainly: nothing posts until the owner approves it.
 */

type Goal = "fill" | "news" | "delivery" | "reviews" | "event";
type Mode = "ai" | "self" | "team";

const goals: { id: Goal; label: string; hint: string }[] = [
  { id: "fill", label: "Fill quiet tables", hint: "A slow lunch or a quiet midweek night." },
  { id: "news", label: "Share some news", hint: "A new dish, a new menu, a new look." },
  { id: "delivery", label: "Push delivery", hint: "Turn a wet day into orders." },
  { id: "reviews", label: "Get more reviews", hint: "Ask the guests who already love you." },
  { id: "event", label: "Promote a night", hint: "Match day, a festival, a private room." },
];

const offers = [
  { id: "none", label: "No offer" },
  { id: "percent", label: "Money off" },
  { id: "free", label: "Something free" },
  { id: "set", label: "A set menu" },
] as const;
type OfferId = (typeof offers)[number]["id"];

const portalChannels = builderChannels.filter((item) => item.id !== "blog");

const whens = ["Today", "Friday 11:00", "This weekend", "Next Monday"];
const runs = ["1 day", "1 week", "2 weeks"];
const steps = ["Goal", "Offer", "Channels", "Audience", "When", "Content", "Review"];

const starts: { id: string; label: string; hint: string; goal: Goal; channels: string[] }[] = [
  { id: "quiet", label: "Fill a quiet slot", hint: "Start from your slowest sitting.", goal: "fill", channels: ["instagram", "google"] },
  { id: "festival", label: "A festival or a big night", hint: "Christmas, Diwali, match day.", goal: "event", channels: ["instagram", "facebook", "email"] },
  { id: "rival", label: "Answer a rival", hint: "Counter a move nearby.", goal: "news", channels: ["google", "instagram"] },
  { id: "blank", label: "Start from nothing", hint: "Pick everything yourself.", goal: "news", channels: ["instagram"] },
];

function offerLine(offer: OfferId, pct: string) {
  if (offer === "percent") return `${pct}% off, this once.`;
  if (offer === "free") return "Something on us with every table.";
  if (offer === "set") return "A set menu, priced fairly.";
  return "";
}

function wordings(goal: Goal, offer: OfferId, pct: string, when: string): string[] {
  const o = offerLine(offer, pct);
  const base = `${brand.nameAndPlace}. ${brand.signatureWords}.`;
  const tail = o ? ` ${o}` : "";
  const by: Record<Goal, string[]> = {
    fill: [`${when} is quiet, which makes it yours. ${base}${tail} Reply to book.`, `Room at the table ${when.toLowerCase()}. ${brand.signaturePair} are on.${tail}`, `${business.name}, ${when.toLowerCase()}.${tail} Reply to book.`],
    news: [`Something new at ${brand.nameAndPlace}. ${brand.signatureWords}.${tail} Come and see.`, `We’ve been busy in the kitchen. ${brand.signaturePair}, and a few surprises.${tail}`, `New at ${business.name}.${tail}`],
    delivery: [`Wet out? Dinner comes to you. ${base}${tail}`, `Stay in. ${brand.signaturePair}, hot to your door.${tail}`, `${business.name} delivery.${tail} Order today.`],
    reviews: [`If you’ve eaten with us, a few words on Google help a small kitchen more than you’d think. Thank you.`, `Enjoyed your meal at ${business.name}? Tell the next guest. It takes a minute.`, `Thank you for coming in. A Google review helps.`],
    event: [`Save the night. ${base}${tail} Reply to book.`, `Book early for ${when.toLowerCase()}. ${brand.signaturePair} are on.${tail}`, `${business.name}, ${when.toLowerCase()}.${tail} Tables are going.`],
  };
  return by[goal];
}

function titleFor(goal: Goal, offer: OfferId, pct: string) {
  const g = goals.find((item) => item.id === goal)?.label ?? "Campaign";
  return offer === "percent" ? `${g}, ${pct}% off` : g;
}

export function BuilderPortal({ onClose }: { onClose: () => void }) {
  const store = useStore();
  const [step, setStep] = useState(-1);
  const [goal, setGoal] = useState<Goal>("fill");
  const [offer, setOffer] = useState<OfferId>("none");
  const [pct, setPct] = useState("15");
  const [chosen, setChosen] = useState<string[]>(["instagram", "google"]);
  const [audience, setAudience] = useState(business.audiences[0] ?? "Past guests within 2 miles");
  const [when, setWhen] = useState(whens[1]);
  const [run, setRun] = useState(runs[1]);
  const [mode, setMode] = useState<Mode | null>(null);
  const [variant, setVariant] = useState(0);
  const [text, setText] = useState("");
  const [notes, setNotes] = useState("");
  const [preview, setPreview] = useState<string>("instagram");
  const [done, setDone] = useState<null | "approved" | "team">(null);
  const head = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    head.current?.focus();
  }, [step, done]);
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const options = wordings(goal, offer, pct, when);
  const body = mode === "self" ? text : mode === "ai" ? options[variant % options.length] : "";
  const canNext =
    step === 2 ? chosen.length > 0 : step === 5 ? mode !== null && (mode === "team" || body.trim().length > 0) : true;

  function toggle(id: string) {
    setChosen((list) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]));
  }

  function finish() {
    const id = `build-${Date.now()}`;
    // Same keys the older builder uses for campaigns started from scratch.
    const channels: NonNullable<Campaign["channels"]> = Object.fromEntries(
      builderChannels.map((channel) => [channel.id, { included: chosen.includes(channel.id), fields: {} }]),
    );
    const title = titleFor(goal, offer, pct);
    const campaign: Campaign = {
      id,
      title,
      status: "draft",
      audience,
      timing: `${when} · ${run}`,
      fromScratch: true,
      builderStep: 5,
      channels,
      variants: [{ id: "a", label: mode === "self" ? "Yours" : "Straight", body: body || "Calon Team will write this." }],
      selectedVariant: "a",
      creator: mode === "team" ? "team" : "ai",
    };
    store.addCampaign(campaign);
    if (mode === "team") {
      store.sendToTeam(id, { goal: goals.find((item) => item.id === goal)?.label ?? goal, budget: "To agree", deadline: when, notes });
      setDone("team");
    } else {
      store.approveCampaign(id);
      setDone("approved");
    }
  }

  const pctDone = done ? 100 : Math.round(((step + 1) / steps.length) * 100);

  return (
    <div
      className="portal-in fixed inset-0 z-[60] overflow-y-auto bg-[#0B2219] text-[#F4EEE1]"
      role="dialog"
      aria-modal="true"
      aria-label="Campaign builder"
    >
      <div className="mx-auto grid min-h-full w-full max-w-xl grid-rows-[auto_1fr_auto] gap-4 px-4 pt-4 pb-6">
        <header className="grid gap-3">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[0.75rem] font-medium tracking-wide text-[#C4A15A] uppercase">
              {done ? "All set" : step < 0 ? "New campaign" : `Step ${step + 1} of ${steps.length} · ${steps[step]}`}
            </p>
            <button type="button" onClick={onClose} aria-label="Close the builder" className="grid size-11 place-items-center rounded-full border border-[#2A5A44] hover:border-[#C4A15A]">
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-[#12301F]" aria-hidden="true">
            <div className="h-full rounded-full bg-[#C4A15A] transition-[width] duration-500" style={{ width: `${pctDone}%` }} />
          </div>
        </header>

        <section key={`${step}-${done ?? ""}`} className="step-in grid content-start gap-3">
          {done ? (
            <Done kind={done} onClose={onClose} onList={() => { onClose(); store.go("campaigns"); }} />
          ) : step < 0 ? (
            <>
              <h2 ref={head} tabIndex={-1} className="font-serif text-4xl leading-tight outline-none">
                What are we making?
              </h2>
              <p className="text-[#E7DCC8]">Nothing posts until you approve it.</p>
              <ul className="grid gap-2">
                {starts.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setGoal(item.goal);
                        setChosen(item.channels);
                        setStep(0);
                      }}
                      className="w-full rounded-card border border-[#2A5A44] bg-[#12301F] p-4 text-left transition hover:border-[#C4A15A] motion-safe:active:scale-[0.99]"
                    >
                      <span className="block font-serif text-2xl">{item.label}</span>
                      <span className="block text-[0.9rem] text-[#E7DCC8]">{item.hint}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <>
              <h2 ref={head} tabIndex={-1} className="font-serif text-4xl leading-tight outline-none">
                {["What is this for?", "Is there an offer?", "Where should it go?", "Who is it for?", "When?", "Who writes it?", "Have a look"][step]}
              </h2>
              {step === 0 ? <Choices items={goals.map((g) => ({ id: g.id, label: g.label, hint: g.hint }))} value={goal} onPick={(id) => setGoal(id as Goal)} /> : null}
              {step === 1 ? (
                <>
                  <Choices items={offers.map((o) => ({ id: o.id, label: o.label }))} value={offer} onPick={(id) => setOffer(id as OfferId)} />
                  {offer === "percent" ? (
                    <label className="grid gap-1 text-[0.9rem] text-[#E7DCC8]">
                      How much off
                      <select value={pct} onChange={(event) => setPct(event.target.value)} className="h-12 rounded-xl border border-[#2A5A44] bg-[#12301F] px-3 text-base text-[#F4EEE1]">
                        {["10", "15", "20", "25"].map((value) => (
                          <option key={value} value={value}>
                            {value}%
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : null}
                </>
              ) : null}
              {step === 2 ? (
                <ul className="grid gap-2">
                  {portalChannels.map((item) => {
                    const on = chosen.includes(item.id);
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          aria-pressed={on}
                          onClick={() => toggle(item.id)}
                          className={`flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border px-4 text-left transition ${on ? "border-[#C4A15A] bg-[#C4A15A]/15" : "border-[#2A5A44] bg-[#12301F]"}`}
                        >
                          <span>{item.label}</span>
                          <span aria-hidden="true">{on ? "✓" : ""}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
              {step === 3 ? <Choices items={business.audiences.map((a) => ({ id: a, label: a }))} value={audience} onPick={setAudience} /> : null}
              {step === 4 ? (
                <>
                  <Choices items={whens.map((w) => ({ id: w, label: w }))} value={when} onPick={setWhen} />
                  <p className="text-[0.85rem] text-[#E7DCC8]">How long should it run?</p>
                  <div className="flex flex-wrap gap-2">
                    {runs.map((r) => (
                      <button key={r} type="button" aria-pressed={run === r} onClick={() => setRun(r)} className={`min-h-11 rounded-full border px-4 ${run === r ? "border-[#C4A15A] bg-[#C4A15A] text-[#0B2219]" : "border-[#2A5A44]"}`}>
                        {r}
                      </button>
                    ))}
                  </div>
                </>
              ) : null}
              {step === 5 ? (
                <>
                  <Choices
                    items={[
                      { id: "ai", label: "Create with AI", hint: "Three wordings. Pick one." },
                      { id: "self", label: "Write it myself", hint: "Your words, your voice." },
                      { id: "team", label: "Send to Calon team", hint: "A person writes it. Reply in 1 working day." },
                    ]}
                    value={mode ?? ""}
                    onPick={(id) => setMode(id as Mode)}
                  />
                  {mode === "ai" ? (
                    <div className="grid gap-2">
                      {options.map((line, index) => (
                        <button key={line} type="button" aria-pressed={variant % options.length === index} onClick={() => setVariant(index)} className={`rounded-xl border p-3 text-left text-[0.95rem] ${variant % options.length === index ? "border-[#C4A15A] bg-[#C4A15A]/15" : "border-[#2A5A44] bg-[#12301F]"}`}>
                          {line}
                        </button>
                      ))}
                    </div>
                  ) : null}
                  {mode === "self" ? (
                    <label className="grid gap-1 text-[0.9rem] text-[#E7DCC8]">
                      Your words
                      <textarea value={text} onChange={(event) => setText(event.target.value)} rows={5} className="rounded-xl border border-[#2A5A44] bg-[#12301F] p-3 text-base text-[#F4EEE1] outline-none focus:border-[#C4A15A]" />
                    </label>
                  ) : null}
                  {mode === "team" ? (
                    <label className="grid gap-1 text-[0.9rem] text-[#E7DCC8]">
                      Anything we should know? (optional)
                      <textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={4} className="rounded-xl border border-[#2A5A44] bg-[#12301F] p-3 text-base text-[#F4EEE1] outline-none focus:border-[#C4A15A]" />
                    </label>
                  ) : null}
                </>
              ) : null}
              {step === 6 ? (
                <>
                  <div className="flex gap-2 overflow-x-auto" role="tablist" aria-label="Preview channel">
                    {chosen.map((id) => (
                      <button key={id} type="button" role="tab" aria-selected={preview === id} onClick={() => setPreview(id)} className={`min-h-10 shrink-0 rounded-full px-3 text-[0.85rem] ${preview === id ? "bg-[#F4EEE1] text-[#1F4D3A]" : "border border-[#2A5A44]"}`}>
                        {portalChannels.find((c) => c.id === id)?.label.split(" ")[0]}
                      </button>
                    ))}
                  </div>
                  <PostPreview name={business.name} body={mode === "team" ? "Calon Team will write this. You will see it here to approve." : body} />
                  <dl className="grid gap-1 rounded-xl bg-[#12301F] p-3 text-[0.85rem]">
                    <Row k="For" v={titleFor(goal, offer, pct)} />
                    <Row k="Audience" v={audience} />
                    <Row k="When" v={`${when} · ${run}`} />
                    <Row k="Channels" v={chosen.map((id) => portalChannels.find((c) => c.id === id)?.label.split(" ")[0]).join(", ")} />
                  </dl>
                  <p className="text-[0.85rem] text-[#C4A15A]">Nothing posts until you approve it.</p>
                </>
              ) : null}
            </>
          )}
        </section>

        {done || step < 0 ? (
          <span />
        ) : (
          <footer className="grid grid-cols-[auto_1fr] gap-2">
            <button type="button" onClick={() => setStep((value) => value - 1)} className="h-12 rounded-full border border-[#2A5A44] px-5 font-semibold">
              Back
            </button>
            {step < steps.length - 1 ? (
              <button type="button" disabled={!canNext} onClick={() => setStep((value) => value + 1)} className="h-12 rounded-full bg-saffron font-semibold text-saffron-ink disabled:opacity-40">
                Next
              </button>
            ) : (
              <button type="button" onClick={finish} className="h-12 rounded-full bg-saffron font-semibold text-saffron-ink motion-safe:transition motion-safe:active:scale-[0.98]">
                {mode === "team" ? "Send to Calon team" : "Approve"}
              </button>
            )}
          </footer>
        )}
      </div>
    </div>
  );
}

function Choices({ items, value, onPick }: { items: { id: string; label: string; hint?: string }[]; value: string; onPick: (id: string) => void }) {
  return (
    <ul className="grid gap-2">
      {items.map((item) => (
        <li key={item.id}>
          <button
            type="button"
            aria-pressed={value === item.id}
            onClick={() => onPick(item.id)}
            className={`w-full rounded-xl border px-4 py-3 text-left transition motion-safe:active:scale-[0.99] ${value === item.id ? "border-[#C4A15A] bg-[#C4A15A]/15" : "border-[#2A5A44] bg-[#12301F]"}`}
          >
            <span className="block font-medium">{item.label}</span>
            {item.hint ? <span className="block text-[0.85rem] text-[#E7DCC8]">{item.hint}</span> : null}
          </button>
        </li>
      ))}
    </ul>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-[#E7DCC8]">{k}</dt>
      <dd className="text-right">{v}</dd>
    </div>
  );
}

function PostPreview({ name, body }: { name: string; body: string }) {
  return (
    <div className="overflow-hidden rounded-card bg-[#F4EEE1] text-[#2B2B2B]" aria-label="Post preview">
      <div className="flex items-center gap-2 p-3">
        <span className="grid size-8 place-items-center rounded-full bg-[#1F4D3A] text-[0.7rem] font-semibold text-[#F4EEE1]">{brand.monogram}</span>
        <span className="text-[0.9rem] font-medium">{name}</span>
      </div>
      <div className="grid aspect-[4/3] place-items-center bg-[#1F4D3A] font-serif text-4xl text-[#C4A15A]">{brand.monogram}</div>
      <p className="p-3 text-[0.95rem] leading-snug">{body}</p>
    </div>
  );
}

function Done({ kind, onClose, onList }: { kind: "approved" | "team"; onClose: () => void; onList: () => void }) {
  const colours = ["#C4A15A", "#F4EEE1", "#1F4D3A", "#E3C987"];
  return (
    <div className="relative grid content-start gap-3 overflow-hidden pt-6 text-center">
      {kind === "approved" ? (
        <div className="confetti pointer-events-none absolute inset-x-0 top-0 h-64" aria-hidden="true">
          {Array.from({ length: 28 }, (_, index) => (
            <i key={index} style={{ left: `${(index * 37) % 100}%`, background: colours[index % colours.length], animationDelay: `${(index % 7) * 0.08}s` }} />
          ))}
        </div>
      ) : null}
      <h2 tabIndex={-1} className="font-serif text-4xl leading-tight outline-none">
        {kind === "approved" ? "Approved." : "Sent to the team."}
      </h2>
      <p className="text-[#E7DCC8]">
        {kind === "approved" ? "It’s scheduled. It has not been posted yet. You can change or stop it any time." : "Calon Team will reply within 1 working day. Nothing has been posted."}
      </p>
      <button type="button" onClick={onList} className="h-12 rounded-full bg-saffron font-semibold text-saffron-ink">
        See my campaigns
      </button>
      <button type="button" onClick={onClose} className="h-11 font-semibold text-[#C4A15A]">
        Done
      </button>
    </div>
  );
}
