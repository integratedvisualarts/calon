export const CREATIVE_FORMATS=['Social media artwork','Email','SMS','Blog article','Poster / flyer','WhatsApp broadcast','Social media caption','Campaign plan'] as const;
export type CreativeFormat=typeof CREATIVE_FORMATS[number];
export type ArtworkWords={headline:string;offer:string;cta:string};
export type CreativePlan={kind:'create'|'edit_text'|'revise_art'|'revise_copy'|'team'|'collabs';format:CreativeFormat;brief:string;words:Partial<ArtworkWords>};
export type CreativeContext={format:string;brief:string;copy:string;artwork:boolean;words:ArtworkWords};
const bounded=(v:unknown,n:number)=>typeof v==='string'?v.trim().slice(0,n):'';
const obj=(v:unknown):Record<string,unknown>=>v&&typeof v==='object'&&!Array.isArray(v)?v as Record<string,unknown>:{};
export function artworkWords(v:unknown):ArtworkWords{const x=obj(v);return {headline:bounded(x.headline,80),offer:bounded(x.offer,80),cta:bounded(x.cta,48)};}
export function partialWords(v:unknown):Partial<ArtworkWords>{const x=obj(v),out:Partial<ArtworkWords>={};if(typeof x.headline==='string')out.headline=bounded(x.headline,80);if(typeof x.offer==='string')out.offer=bounded(x.offer,80);if(typeof x.cta==='string')out.cta=bounded(x.cta,48);return out;}
export function creativeContext(v:unknown):CreativeContext{const x=obj(v);return {format:CREATIVE_FORMATS.includes(x.format as CreativeFormat)?String(x.format):'',brief:bounded(x.brief,1500),copy:bounded(x.copy,1200),artwork:x.artwork===true,words:artworkWords(x.words)};}
export function readJson(text:string):unknown{try{return JSON.parse(text.trim().replace(/^```(?:json)?\s*|\s*```$/g,''));}catch{return null;}}
export function creativeReply(text:string):{answer:string;creation?:CreativePlan}{const x=obj(readJson(text));const answer=bounded(x.answer,3000);if(!answer)return {answer:readJson(text)?'Could not prepare a creation. Try asking again.':text.slice(0,3000)};const p=obj(x.creation);if(!['create','edit_text','revise_art','revise_copy','team','collabs'].includes(String(p.kind))||!CREATIVE_FORMATS.includes(p.format as CreativeFormat)||!bounded(p.brief,1500))return {answer};return {answer,creation:{kind:p.kind as CreativePlan['kind'],format:p.format as CreativeFormat,brief:bounded(p.brief,1500),words:partialWords(p.words)}};}

// Remove internal status stamps from generated copy, without changing legitimate phrases such as draft beer.
export function publicArtworkWords(v:unknown):ArtworkWords{const words=artworkWords(v);const clean=(s:string)=>s.replace(/^\s*(?:\[|\()?\s*(?:draft|sample|preview|ai[ -]generated|review before use)\s*(?:\]|\)|[:—–-])\s*/i,'').replace(/^\s*(?:draft|sample|preview|ai[ -]generated|review before use)\s*$/i,'').trim();return {headline:clean(words.headline),offer:clean(words.offer),cta:clean(words.cta)};}
