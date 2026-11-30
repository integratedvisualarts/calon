import { brand } from "@/data/brands";

/**
 * Rivals the owner watches (up to five). Calon reports what changed and what to do about it.
 * It does not score them. Everything here is SAMPLE until the Google listing and the rivals'
 * public pages are connected, and the screens say so.
 */
export const RIVAL_LIMIT = 5;

export type WatchedRival = {
  id: string;
  name: string;
  rating: string;
  reviews: number;
  /** What changed. One line. */
  change: string;
  /** Where Calon saw it. */
  source: string;
  /** When, in plain words. */
  seen: string;
  praise: string;
  complaint: string;
  /** The move Calon suggests, in plain words. */
  move: string;
  /** Campaign seed for the move. */
  topic: "lunch" | "delivery" | "vegan" | "social" | "reviews";
  /** Searches they are strong on, for the map backdrop. */
  miles: number;
};

const samples: Omit<WatchedRival, "id" | "name" | "rating" | "reviews" | "miles">[] = [
  { change: "Started a lunch deal", source: "their website", seen: "seen Monday", praise: "Fast delivery", complaint: "Portions smaller lately", move: "Counter it with a lunch offer", topic: "lunch" },
  { change: "Guests report late delivery", source: "Google reviews", seen: "2 in 3 days", praise: "Large menu", complaint: "Late delivery", move: "Post your delivery promise", topic: "delivery" },
  { change: "Added a vegan range", source: "their website menu", seen: "this week", praise: "Tandoor dishes", complaint: "Noisy at weekends", move: "Show off your vegetarian dishes", topic: "vegan" },
  { change: "Posting daily, up from once a week", source: "Instagram", seen: "last 14 days", praise: "Friendly staff", complaint: "Friday waits", move: "Post something real this week", topic: "social" },
  { change: "Three new 5-star reviews", source: "Google reviews", seen: "this week", praise: "Fresh food", complaint: "Parking", move: "Ask your regulars for a review", topic: "reviews" },
];

export const watchedRivals: WatchedRival[] = brand.rivals.slice(0, RIVAL_LIMIT).map((rival, index) => {
  const sample = samples[index % samples.length];
  return {
    id: rival.id,
    name: rival.name.replace(/\s*\(sample\)\s*$/i, ""),
    rating: rival.rating,
    reviews: rival.reviews,
    miles: Number.parseFloat(rival.miles) || 1,
    ...sample,
  };
});

export const rivalsNote = "Sample rivals and sample changes. Calon will name the real ones once your Google listing is connected.";
