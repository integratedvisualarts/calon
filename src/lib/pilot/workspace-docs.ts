import {isUuid,type Business} from './config';
import {safePublicWebsite,type Citation} from './pilot-tools';
export const DOC_KINDS=['rivals','research','brand','campaign','chat','sales'] as const;
export type DocKind=typeof DOC_KINDS[number];
export type WorkspaceDoc={kind:DocKind;slot:string;data:Record<string,unknown>;image?:string;updated_at:string};
export type Rival={name:string;url:string};
export type SalesRow={date:string;pence:number;transactions:number|null};
export type ResearchFinding={title:string;text:string;citations:Citation[]};
export type ResearchSection={name:'LOCAL'|'RIVALS'|'VISIBILITY'|'REVIEWS';text:string;citations:Citation[];findings?:ResearchFinding[]};
export type ResearchReport={sections:ResearchSection[];checkedAt:string;notices?:string[];policyVersion?:number;identityKey?:string};
export const str=(v:unknown,max=1600)=>typeof v==='string'?v.trim().slice(0,max):'';
export function rivalsFrom(v:unknown):Rival[]{if(!Array.isArray(v)||v.length>5)throw Error('Enter up to five rivals.');return v.map(r=>{if(!r||typeof r!=='object')throw Error('Invalid rival');const name=str(r.name,120),url=str(r.url,500);if(!name||(url&&!safePublicWebsite(url)))throw Error('Use a rival name and optional public website.');return {name,url};});}
export function validDate(v:string){return /^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T00:00:00Z'))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;}
export function salesRow(v:unknown,today=new Date().toISOString().slice(0,10)):SalesRow{if(!v||typeof v!=='object')throw Error('Invalid sales row');const x=v as Record<string,unknown>;const date=str(x.date,10),pence=x.pence,transactions=x.transactions??null;if(!validDate(date)||date>today||typeof pence!=='number'||!Number.isSafeInteger(pence)||pence<0||pence>1000000000||!(transactions===null||typeof transactions==='number'&&Number.isSafeInteger(transactions)&&transactions>=0&&transactions<=1000000))throw Error('Check sales date, total and transaction count.');return {date,pence,transactions:transactions as number|null};}
export function poundsToPence(v:string){const x=v.trim().replace(/^£\s*/,'');if(!/^\d{1,8}(?:\.\d{1,2})?$/.test(x))throw Error('Use a numeric GBP total, e.g. 1234.50.');const [a,b='']=x.split('.');return Number(a)*100+Number(b.padEnd(2,'0'));}
// Daily summary CSV, not product or transaction-level exports. Quoted numeric cells supported.
export function parseDailyCSV(text:string):SalesRow[]{if(text.length>40000)throw Error('CSV too large');const lines=text.replace(/^\uFEFF/,'').trim().split(/\r?\n/).filter(Boolean);const cells=(s:string)=>s.split(',').map(x=>x.trim().replace(/^"([^"\r\n]*)"$/,'$1'));const head=cells(lines.shift()??'').map(x=>x.toLowerCase().replace(/\s+/g,'_'));const di=head.indexOf('date'),ti=head.findIndex(x=>['total','sales','total_sales','sales_gbp','total_gbp'].includes(x)),ci=head.indexOf('transactions');if(di<0||ti<0||lines.length<1||lines.length>31)throw Error('CSV must contain date,total (GBP), optional transactions; up to 31 days.');const seen=new Set<string>();return lines.map(line=>{const c=cells(line);if(c.length!==head.length)throw Error('Unexpected CSV columns.');const raw=c[di];const d=/^\d{2}\/\d{2}\/\d{4}$/.test(raw)?raw.split('/').reverse().join('-'):raw;const row=salesRow({date:d,pence:poundsToPence(c[ti]),transactions:ci<0||c[ci]===''?null:/^\d+$/.test(c[ci])?Number(c[ci]):NaN});if(seen.has(d))throw Error('Duplicate date. Upload one total per day.');seen.add(d);return row;});}
export function jpeg(v:unknown,max=2200000){if(typeof v!=='string'||v.length>max||!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/=]+$/.test(v))throw Error('Use a valid JPEG within the upload limit.');return v;}
export function brandImage(v:unknown){if(typeof v==='string'&&v.length<=2200000&&/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/=]+$/.test(v))return v;return jpeg(v);}
export function allowedDoc(b:Business,kind:DocKind){const m=b.dashboard_order;return b.active&&(kind==='sales'?b.sales_enabled&&m.includes('sales'):kind==='chat'?m.includes('ask'):kind==='brand'||kind==='campaign'?m.includes('campaigns'):kind==='rivals'?m.includes('rivals'):m.some(x=>['signals','local','rivals','visibility','reputation'].includes(x)));}
export function validSlot(kind:DocKind,slot:string,actor:string){return kind==='campaign'?isUuid(slot):kind==='chat'?slot===actor:kind==='sales'?validDate(slot):slot==='main';}
export function parseSections(text:string,citations:Citation[]):ResearchSection[]{
 const matches=[...text.matchAll(/^##[ \t]+(LOCAL|RIVALS|VISIBILITY|REVIEWS)[ \t]*$/gm)];
 return matches.map((m,i)=>{const start=m.index!+m[0].length,end=matches[i+1]?.index??text.length;const refs=citations.filter(c=>c.end>=start&&c.end<=end);const raw=text.slice(start,end);const headings=[...raw.matchAll(/^###[ \t]+([^\r\n]+)$/gm)];
 const findings=headings.map((h,j)=>{const a=start+h.index!+h[0].length,z=start+(headings[j+1]?.index??raw.length);return {title:h[1].trim().slice(0,140),text:text.slice(a,z).trim().slice(0,3000),citations:refs.filter(c=>c.end>=a&&c.end<=z).slice(0,8)};}).filter(f=>f.citations.length&&f.text);
 return {name:m[1] as ResearchSection['name'],text:refs.length?(headings.length&&!findings.length?'No separately cited findings returned.':raw.trim().slice(0,5000)):'No cited findings returned for this section. Check sources or try again later.',citations:refs.slice(0,15),findings};});
}

export function configuredRivalWebsite(value:unknown,requested:string){const rival=rivalsFrom(value).find(r=>r.url===requested);const url=rival?safePublicWebsite(rival.url):null;return rival&&url?{name:rival.name,url}:null;}
