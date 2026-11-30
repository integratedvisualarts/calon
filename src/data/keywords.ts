import { brand } from "@/data/brands";
import { business } from "@/data/demo-data";

/**
 * Keywords the owner would want to be found for. SAMPLE figures until Google Search Console is
 * connected (recommended first). Google Keyword Planner is linked later through Google Ads.
 */
export type Keyword = {
  term: string;
  searches: string;
  position: string;
  winner: string;
  fix: string;
  kind: "local" | "dish" | "near";
};

const place = String(business.town || "").trim() || "nearby";
const dish = brand.signatureWords.split(",")[0].trim();

export const keywords: Keyword[] = [
  { term: brand.focusTerm, searches: "90", position: "7", winner: brand.rivals[0]?.name.replace(/\s*\(sample\)\s*$/i, "") ?? "A nearby restaurant", fix: "Put it in your Google profile first line", kind: "local" },
  { term: `${brand.category.toLowerCase()} ${place.toLowerCase()}`, searches: "70", position: "12", winner: brand.rivals[1]?.name.replace(/\s*\(sample\)\s*$/i, "") ?? "A nearby restaurant", fix: "Add it to the home page title", kind: "local" },
  { term: `${dish} near me`, searches: "1,300", position: "18", winner: "Several chains", fix: "Give the dish its own menu page", kind: "dish" },
  { term: `best ${brand.category.toLowerCase()} near me`, searches: "2,400", position: "Not ranking", winner: "Chains and listings", fix: "Ask guests to name dishes in reviews", kind: "near" },
  { term: "curry near me open now", searches: "880", position: "Not ranking", winner: "Takeaway kitchens", fix: "Match your hours everywhere online", kind: "near" },
];

export const keywordsNote =
  "Sample figures. Connect Google Search Console for your real ones. Google Keyword Planner comes after that.";
