"use client";

import { business, sales, visibility } from "@/data/demo-data";
import { salesOpportunities, salesSnapshot } from "@/data/sales-opportunities";
import { watchedRivals } from "@/data/rivals";
import { rivalMoveDraft } from "@/lib/rival-moves";
import { actionLabel, homeOpportunities, seeAllLabel, typeSlug, type Opportunity } from "@/data/opportunities";
import { visibilityCopy, visibilityIndex } from "@/data/visibility-tracks";
import { activeProfile } from "@/data/restaurant";
import { Card, CardSkeleton, EmptyState, PageHeader, usePause } from "@/components/bits";
import { useStore } from "@/lib/store";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export function HomeScreen() {
  const store = useStore();
  const pause = usePause("home");
  const [text, setText] = useState("");
  if (!store.sources.google) {
    return (
      <EmptyState
        title="Your day is empty"
        body="Connect Google Business Profile to see today."
        action={
          <button type="button" className="min-h-11 justify-self-start font-semibold text-saffron" onClick={() => store.go("profile")}>
            Open profile
          </button>
        }
      />
    );
  }
  const score = visibility.ai;
  const slides = homeOpportunities(activeProfile);
  const top = slides[0];
  const rival = watchedRivals[0];
  function launch(item: Opportunity) {
    const seed = item.campaign;
    store.openOrCreate(seed.id, () => ({
      id: seed.id,
      title: seed.title,
      actionLabel: actionLabel(item),
      status: "draft",
      audience: seed.audience,
      timing: seed.timing,
      variants: seed.variants.map((variant) => ({ ...variant })),
    }));
  }
  const cues: Cue[] = [
    {
      id: "cue-visibility",
      chip: "Visibility · Being found",
      line: "Show up when people ask AI and Google",
      metric: `${visibilityIndex.total}/100`,
      why: visibilityCopy.topAeo || "Fixes that make you easier to find.",
      fit: "Data from: AI engines, your website and Search Console.",
      action: "See the fixes",
      seeAll: "See all visibility",
      onClick: () => store.openSection("visibility", null),
      onSeeAll: () => store.openSection("visibility", null),
    },
    ...(salesOpportunities[0]
      ? [
          {
            id: "cue-sales",
            chip: "Sales · Quiet slot",
            line: salesOpportunities[0].title,
            metric: salesOpportunities[0].metric,
            why: salesOpportunities[0].insight,
            fit: salesSnapshot.source,
            action: salesOpportunities[0].actionLabel,
            seeAll: "See all sales",
            onClick: () => {
              const seed = salesOpportunities[0];
              store.openOrCreate(`sales-${seed.id}`, () => ({
                id: `sales-${seed.id}`,
                title: seed.title,
                actionLabel: seed.actionLabel,
                status: "draft",
                audience: seed.audience,
                timing: seed.timing,
                variants: seed.variants.map((variant) => ({ ...variant })),
              }));
            },
            onSeeAll: () => store.go("sales"),
          } satisfies Cue,
        ]
      : []),
    ...slides.map((item) => ({
      id: item.id,
      chip: `${item.type} · ${item.subtype}`,
      line: item.title,
      metric: item.metric,
      why: item.insight,
      fit: item.fitReason,
      action: actionLabel(item),
      seeAll: seeAllLabel(item.type),
      lead: item.type === "Festival",
      onClick: () => launch(item),
      onSeeAll: () => store.openSection("insights", typeSlug(item.type)),
    })),
    ...(rival
      ? [
          {
            id: "cue-rivals",
            chip: "Rivals · Sample",
            line: `${rival.name}: ${rival.change.toLowerCase()}`,
            metric: rival.seen,
            why: `Source: ${rival.source}.`,
            fit: "Sample until your listing is connected.",
            action: rival.move,
            seeAll: "See all rivals",
            onClick: () => {
              const draft = rivalMoveDraft(rival);
              store.openOrCreate(draft.id, () => draft);
            },
            onSeeAll: () => store.go("rivals"),
          } satisfies Cue,
        ]
      : []),
  ];
  return (
    <div className="rise grid w-full min-w-0 grid-cols-1 gap-4">
      <PageHeader kicker={business.freshness} title={business.greeting} lede={business.lede} />
      {pause ? <CardSkeleton /> : null}
      {pause ? null : (
      <>
      {/* Watching: dark green. Visibility first. */}
      <section className="grid min-w-0 gap-3 overflow-hidden rounded-card border border-[#2A5A44] bg-[#12301F] p-4 text-[#F4EEE1]" aria-label="Visibility">
        <div className="flex items-center gap-3">
          <GoldScore score={score.score} />
          <div className="min-w-0">
            <p className="text-[0.75rem] font-medium tracking-wide text-[#C4A15A] uppercase">Found by AI and Google</p>
            <p className="font-serif text-2xl leading-tight">{score.label}</p>
            <p className="text-[0.9rem] text-[#E7DCC8]">{score.deltaText}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => store.openSection("visibility", "aeo")} className="grid gap-0.5 rounded-xl bg-[#0B2219] px-3 py-2 text-left motion-safe:transition motion-safe:active:scale-[0.98]">
            <span className="text-[0.68rem] font-medium tracking-wide text-[#C4A15A] uppercase">AI answers</span>
            <span className="font-serif text-3xl leading-none">{visibilityIndex.aeo}</span>
          </button>
          <button type="button" onClick={() => store.openSection("visibility", "seo")} className="grid gap-0.5 rounded-xl bg-[#0B2219] px-3 py-2 text-left motion-safe:transition motion-safe:active:scale-[0.98]">
            <span className="text-[0.68rem] font-medium tracking-wide text-[#C4A15A] uppercase">Google search</span>
            <span className="font-serif text-3xl leading-none">{visibilityIndex.seo}</span>
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => store.openSection("visibility", null)} className="h-11 rounded-full bg-saffron px-2 text-[0.9rem] font-semibold text-saffron-ink">
            See the fixes
          </button>
          <button type="button" onClick={() => store.openSection("visibility", "keywords")} className="h-11 rounded-full border border-[#C4A15A] px-2 text-[0.9rem] font-semibold text-[#F4EEE1]">
            Keywords
          </button>
        </div>
      </section>
      {/* Doing: cream. Takings, then one thing to do. */}
      <button type="button" onClick={() => store.go("sales")} className="text-left">
        <Card className="grid gap-2 p-5 transition hover:border-saffron">
          <p className="text-[0.8rem] font-medium tracking-wide text-saffron uppercase">Takings</p>
          <p className="font-serif text-4xl leading-none">{sales.yesterday}</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {business.kpis.map((kpi) => (
              <div key={kpi.id} className="rounded-xl bg-navy-2 px-3 py-2">
                <p className="text-[0.75rem] text-faint">{kpi.label}</p>
                <p className="font-serif text-2xl">{kpi.value}</p>
                <p className={`text-[0.75rem] ${kpi.tone === "up" ? "text-teal" : "text-mist"}`}>{kpi.hint}</p>
              </div>
            ))}
          </div>
          <p className="text-[0.8rem] text-faint">{business.pulse.sync}</p>
        </Card>
      </button>
      {top ? (
        <Card className="grid gap-1 border-[#C4A15A] p-4 text-[#2B2B2B]">
          <p className="text-[0.75rem] font-medium tracking-wide text-[#7A5E28] uppercase">One thing to do</p>
          <p className="font-serif text-xl leading-tight">{top.title}</p>
          <p className="text-[0.85rem] text-[#5C564C]">{top.metric}</p>
          <button
            type="button"
            onClick={() => launch(top)}
            className="mt-1 h-11 rounded-full bg-saffron font-semibold text-saffron-ink motion-safe:transition motion-safe:active:scale-[0.98]"
          >
            {actionLabel(top)}
          </button>
        </Card>
      ) : null}
      {/* Watching: dark green. One rival change. */}
      {rival ? (
        <button type="button" onClick={() => store.go("rivals")} className="text-left">
          <section className="grid gap-1 rounded-card border border-[#2A5A44] bg-[#12301F] p-4 text-[#F4EEE1] transition hover:border-[#C4A15A]" aria-label="Rivals">
            <p className="text-[0.75rem] font-medium tracking-wide text-[#C4A15A] uppercase">Rivals · Sample</p>
            <p className="font-serif text-xl leading-tight">
              {rival.name}: {rival.change.toLowerCase()}
            </p>
            <p className="text-[0.8rem] text-[#E7DCC8]">
              {rival.source} · {rival.seen}
            </p>
            <p className="mt-1 text-[0.9rem] font-semibold text-[#C4A15A]">See your rivals →</p>
          </section>
        </button>
      ) : null}
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-serif text-2xl text-[#F4EEE1]">Places to act</h2>
        <button type="button" onClick={() => store.go("opportunities")} className="min-h-11 font-semibold text-[#C4A15A]">
          See all →
        </button>
      </div>
      <InsightCarousel cards={cues} />
      <form
        className="flex h-12 items-center gap-2 rounded-full border border-line bg-navy-2 pr-1 pl-4"
        onSubmit={(event) => {
          event.preventDefault();
          const next = text.trim();
          setText("");
          store.setChat(true);
          if (next) store.sendChat(next);
        }}
      >
        <label className="min-w-0 flex-1">
          <span className="sr-only">Ask Calon</span>
          <input
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Ask Calon"
            className="h-10 w-full bg-transparent text-base text-[#F4EEE1] outline-none placeholder:text-[#E7DCC8]"
          />
        </label>
        <button type="submit" className="h-10 shrink-0 rounded-full bg-saffron px-4 font-semibold text-saffron-ink">
          Ask
        </button>
      </form>
      </>
      )}
    </div>
  );
}

function GoldScore({ score }: { score: number }) {
  const radius = 28;
  const circ = 2 * Math.PI * radius;
  const offset = circ * (1 - Math.max(0, Math.min(100, score)) / 100);
  return (
    <div className="relative grid size-[4.75rem] shrink-0 place-items-center" role="img" aria-label={`Visibility ${score} out of 100`}>
      <svg viewBox="0 0 72 72" className="absolute inset-0 -rotate-90">
        <circle cx="36" cy="36" r={radius} stroke="#E7DFD0" strokeWidth="5" fill="none" />
        <circle
          cx="36"
          cy="36"
          r={radius}
          className="score-ring"
          stroke="#C4A15A"
          strokeWidth="5"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          style={{ ["--ring-circ" as string]: String(circ) }}
        />
      </svg>
      <span className="grid justify-items-center leading-none">
        <span className="font-serif text-3xl text-[#7A5E28]">{score}</span>
        <span className="text-[0.62rem] text-[#5C564C]">/100</span>
      </span>
    </div>
  );
}

type Cue = {
  id: string;
  chip: string;
  line: string;
  metric: string;
  why: string;
  fit: string;
  action: string;
  seeAll: string;
  lead?: boolean;
  onClick: () => void;
  onSeeAll: () => void;
};

function InsightCarousel({ cards }: { cards: Cue[] }) {
  const scroller = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(() => {
    if (typeof window === "undefined") return 0;
    const saved = Number(sessionStorage.getItem("calon-home-slide") || 0);
    return Number.isFinite(saved) ? saved : 0;
  });

  function width() {
    const el = scroller.current;
    const card = el?.firstElementChild as HTMLElement | undefined;
    if (!el || !card) return 1;
    const gap = Number.parseFloat(getComputedStyle(el).columnGap || "0") || 0;
    return card.offsetWidth + gap;
  }

  function sync() {
    const el = scroller.current;
    if (!el) return;
    const next = Math.min(cards.length - 1, Math.max(0, Math.round(el.scrollLeft / width())));
    sessionStorage.setItem("calon-home-slide", String(next));
    setIndex(next);
  }

  useEffect(() => {
    const saved = Number(sessionStorage.getItem("calon-home-slide") || 0);
    const el = scroller.current;
    const card = el?.children[saved] as HTMLElement | undefined;
    if (!el || !card || !saved) return;
    el.scrollTo({ left: card.offsetLeft, behavior: "auto" });
  }, []);

  function go(next: number) {
    const el = scroller.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: next * width(), behavior: reduced ? "auto" : "smooth" });
  }

  return (
    <div className="grid w-full min-w-0 max-w-sm gap-2 overflow-x-hidden">
      <div className="relative min-w-0 overflow-x-hidden [container-type:inline-size]">
        <div
          ref={scroller}
          onScroll={sync}
          className="flex w-full min-w-0 snap-x snap-mandatory overflow-x-auto scroll-smooth overscroll-x-contain motion-reduce:scroll-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          aria-label="Insights"
        >
          {cards.map((card) => (
            <article
              key={card.id}
              onClick={card.onSeeAll}
              className={`box-border flex aspect-square w-[calc(100cqw-28px)] max-w-[calc(100cqw-28px)] min-w-0 shrink-0 basis-[calc(100cqw-28px)] snap-start flex-col justify-between rounded-card bg-surface p-3 text-[#2B2B2B] shadow-[var(--shadow-lift)] ${
                card.lead ? "border-2 border-[#C4A15A]" : "border border-line"
              }`}
            >
              <span
                className={`inline-flex w-fit max-w-full rounded-full px-2 py-0.5 text-[0.62rem] leading-4 font-medium tracking-wide uppercase ${
                  card.lead ? "bg-[#C4A15A]/20 text-[#7A5E28]" : "bg-[#E7DFD0] text-[#5C564C]"
                }`}
              >
                {card.chip}
              </span>
              <h2 className="line-clamp-2 font-serif text-xl leading-tight break-words">{card.line}</h2>
              <p className="font-serif text-lg leading-tight text-[#7A5E28]">{card.metric}</p>
              <p className="line-clamp-2 min-w-0 break-words text-[0.75rem] leading-snug text-[#5C564C]">{card.why}</p>
              <p className="text-[0.68rem] leading-4 text-[#7A5E28]">{card.fit}</p>
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    card.onClick();
                  }}
                  className="box-border h-11 rounded-full bg-saffron px-1 text-center text-[0.68rem] leading-tight font-semibold text-saffron-ink"
                >
                  {card.action}
                </button>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    card.onSeeAll();
                  }}
                  className="box-border h-11 rounded-full border border-[#1F4D3A] px-1 text-center text-[0.68rem] leading-tight font-semibold text-[#1F4D3A]"
                >
                  {card.seeAll}
                </button>
              </div>
            </article>
          ))}
        </div>
        <button
          type="button"
          className="absolute top-1/2 left-1 hidden size-9 -translate-y-1/2 place-items-center rounded-full bg-[#0E2A20]/80 text-[#F4EEE1] md:grid"
          aria-label="Previous insight"
          onClick={() => go(Math.max(0, index - 1))}
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          className="absolute top-1/2 right-1 hidden size-9 -translate-y-1/2 place-items-center rounded-full bg-[#0E2A20]/80 text-[#F4EEE1] md:grid"
          aria-label="Next insight"
          onClick={() => go(Math.min(cards.length - 1, index + 1))}
        >
          <ChevronRight className="size-4" aria-hidden="true" />
        </button>
      </div>
      <div className="flex justify-center gap-1" role="tablist" aria-label="Insight cards">
        {cards.map((card, i) => (
          <button
            key={card.id}
            type="button"
            role="tab"
            aria-selected={i === index}
            aria-label={card.chip}
            onClick={() => go(i)}
            className="grid size-6 place-items-center"
          >
            <span className={`block h-1.5 rounded-full ${i === index ? "w-4 bg-[#C4A15A]" : "w-1.5 bg-[#5C564C]/50"}`} />
          </button>
        ))}
      </div>
    </div>
  );
}
