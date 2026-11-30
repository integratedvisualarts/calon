"use client";

import { RIVAL_LIMIT, rivalsNote, watchedRivals, type WatchedRival } from "@/data/rivals";
import { Card, PageHeader } from "@/components/bits";
import { business } from "@/data/demo-data";
import { rivalMoveDraft } from "@/lib/rival-moves";
import { useStore } from "@/lib/store";
import { useState } from "react";

/** Dark green: Calon is watching. Cream: something to do. */
export function RivalsScreen() {
  const store = useStore();
  const [picked, setPicked] = useState<string | null>(watchedRivals[0]?.id ?? null);
  const current = watchedRivals.find((item) => item.id === picked) ?? watchedRivals[0];
  return (
    <div className="rise grid min-w-0 gap-4">
      <PageHeader
        kicker="Rivals"
        title="What your rivals changed"
        lede={`Up to ${RIVAL_LIMIT} places nearby. Calon tells you what changed and what to do about it. It does not score them.`}
      />
      <RivalMap picked={current?.id ?? null} onPick={setPicked} />
      {current ? <RivalCard rival={current} /> : null}
      <section className="grid gap-2" aria-label="Moves to make">
        <h2 className="font-serif text-2xl text-[#F4EEE1]">Moves to make</h2>
        <ul className="grid gap-2">
          {watchedRivals.map((rival) => (
            <li key={rival.id}>
              <Card className="grid gap-1 p-4 text-[#2B2B2B]">
                <p className="font-serif text-xl leading-tight">
                  {rival.name}: {rival.change.toLowerCase()}
                </p>
                <p className="text-[0.8rem] text-[#5C564C]">
                  Source: {rival.source} · {rival.seen}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const draft = rivalMoveDraft(rival);
                    store.openOrCreate(draft.id, () => draft);
                  }}
                  className="mt-1 h-11 rounded-full bg-saffron px-3 font-semibold text-saffron-ink motion-safe:transition motion-safe:active:scale-[0.98]"
                >
                  {rival.move}
                </button>
              </Card>
            </li>
          ))}
        </ul>
      </section>
      <p className="text-[0.8rem] text-faint">{rivalsNote}</p>
    </div>
  );
}

function RivalCard({ rival }: { rival: WatchedRival }) {
  return (
    <div key={rival.id} className="rise grid gap-2 rounded-card border border-[#2A5A44] bg-[#12301F] p-4 text-[#F4EEE1]">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-serif text-2xl leading-tight">{rival.name}</h2>
        <p className="shrink-0 text-[0.9rem]">
          {rival.rating}★ <span className="text-[#E7DCC8]">({rival.reviews})</span>
        </p>
      </div>
      <p className="text-[0.95rem]">
        <span className="mr-2 rounded-full bg-[#C4A15A]/25 px-2 py-0.5 text-[0.68rem] font-medium tracking-wide uppercase">Change</span>
        {rival.change}
      </p>
      <p className="text-[0.8rem] text-[#E7DCC8]">
        {rival.miles} miles away · {rival.seen} · Source: {rival.source}
      </p>
      <div className="grid grid-cols-2 gap-2 text-[0.8rem]">
        <p className="rounded-xl bg-[#0B2219] p-2">
          <span className="block text-[0.68rem] tracking-wide text-[#C4A15A] uppercase">Guests praise</span>
          {rival.praise}
        </p>
        <p className="rounded-xl bg-[#0B2219] p-2">
          <span className="block text-[0.68rem] tracking-wide text-[#C4A15A] uppercase">Guests complain</span>
          {rival.complaint}
        </p>
      </div>
    </div>
  );
}

/** Your place in the middle, rivals around it at their distance. Pins are tappable. */
function RivalMap({ picked, onPick }: { picked: string | null; onPick: (id: string) => void }) {
  const max = Math.max(1, ...watchedRivals.map((item) => item.miles));
  const total = Math.max(1, watchedRivals.length);
  return (
    <div className="relative overflow-hidden rounded-card border border-[#2A5A44] bg-[#0B2219]">
      <svg viewBox="0 0 320 200" className="block h-auto w-full" role="img" aria-label={`Map: ${business.name} and nearby rivals`}>
        <defs>
          <pattern id="rv-grid" width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M32 0H0V32" fill="none" stroke="#1F4D3A" strokeWidth="0.6" />
          </pattern>
        </defs>
        <rect width="320" height="200" fill="url(#rv-grid)" />
        <circle cx="160" cy="100" r="46" fill="none" stroke="#2A5A44" strokeDasharray="3 5" />
        <circle cx="160" cy="100" r="86" fill="none" stroke="#2A5A44" strokeDasharray="3 5" />
        {watchedRivals.map((rival, index) => {
          const angle = (index / total) * Math.PI * 2 - Math.PI / 2 + 0.5;
          const radius = 34 + (rival.miles / max) * 52;
          const x = 160 + Math.cos(angle) * radius * 1.7;
          const y = 100 + Math.sin(angle) * radius * 0.95;
          const on = rival.id === picked;
          return (
            <g key={rival.id} onClick={() => onPick(rival.id)} className="cursor-pointer">
              <circle cx={x} cy={y} r={on ? 11 : 8} fill={on ? "#C4A15A" : "#F4EEE1"} className="motion-safe:transition-all" />
              <circle cx={x} cy={y} r={on ? 16 : 0} fill="none" stroke="#C4A15A" strokeOpacity="0.5" />
              <text x={x} y={y + 22} textAnchor="middle" fontSize="9" fill="#F4EEE1">
                {rival.name.length > 16 ? `${rival.name.slice(0, 15)}…` : rival.name}
              </text>
              <rect x={x - 18} y={y - 18} width="36" height="36" fill="transparent" />
            </g>
          );
        })}
        <circle cx="160" cy="100" r="9" fill="#1F4D3A" stroke="#C4A15A" strokeWidth="2.5" />
        <text x="160" y="124" textAnchor="middle" fontSize="9" fill="#C4A15A">
          You
        </text>
      </svg>
      <p className="absolute top-2 left-3 rounded-full bg-[#0B2219]/80 px-2 py-0.5 text-[0.65rem] tracking-wide text-[#E7DCC8] uppercase">Sample map</p>
    </div>
  );
}
