import { brand } from "@/data/brands";
import { hhmm } from "@/engine/dates";
import { workspace } from "@/data/live";
import type { WatchedRival } from "@/data/rivals";

/** The campaign a rival move opens. A draft only: nothing posts until the owner approves it. */
export function rivalMoveDraft(rival: WatchedRival) {
  const id = `opp-rival-${rival.id}`;
  const lines: Record<WatchedRival["topic"], [string, string, string]> = {
    lunch: [
      `Lunch at ${brand.nameAndPlace}. ${brand.signatureWords}, ready fast. Reply to book.`,
      `Looking for a good lunch near ${brand.place}? ${brand.signaturePair} are on. Reply and we’ll hold a table.`,
      `Lunch at ${workspace.name}. Reply to book.`,
    ],
    delivery: [
      `${brand.nameAndPlace}. Hot when it arrives, or we’ll make it right. Order today.`,
      `Our delivery promise: on time and still hot. ${brand.signaturePair}, to your door.`,
      `${workspace.name} delivery. On time, still hot.`,
    ],
    vegan: [
      `Vegetarian and plant-based at ${brand.nameAndPlace}. ${brand.signatureWords}. Reply to book.`,
      `Plenty for vegetarians at ${workspace.name}. Come and see what’s on.`,
      `Vegetarian dishes, made properly. ${workspace.name}.`,
    ],
    social: [
      `This week in the kitchen at ${workspace.name}. ${brand.signatureWords}. Come and see.`,
      `Behind the pass at ${workspace.name} this week. Dinner until ${hhmm(workspace.hours.dinner.close)}.`,
      `${workspace.name}. Fresh this week.`,
    ],
    reviews: [
      `If you’ve eaten at ${workspace.name}, a few words on Google help a small kitchen more than you’d think. Thank you.`,
      `Enjoyed your meal? Tell the next guest. A review on Google takes a minute.`,
      `Thank you for coming to ${workspace.name}. A Google review helps.`,
    ],
  };
  const [a, b, c] = lines[rival.topic];
  return {
    id,
    title: rival.move,
    actionLabel: rival.move,
    status: "draft" as const,
    audience: "People searching nearby",
    timing: "Thursday 11:00",
    sourceWhy: `${rival.name}: ${rival.change.toLowerCase()} (${rival.source}, ${rival.seen}). Sample until your listing is connected.`,
    variants: [
      { id: "a", label: "Straight", body: a },
      { id: "b", label: "Warmer", body: b },
      { id: "c", label: "Shorter", body: c },
    ],
  };
}
