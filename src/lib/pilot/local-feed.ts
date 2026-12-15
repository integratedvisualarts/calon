import 'server-only';
import {unstable_cache} from 'next/cache';
import type {Business} from './config';
import {cityFor,recommend,type LocalFeed,type LocalItem} from './pilot-tools';
const todayUK=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const dayISO=(d:Date)=>d.toISOString().slice(0,10);
const clip=(s:unknown,n=180)=>typeof s==='string'?s.slice(0,n):'';
function urlOr(value:unknown,fallback:string){try{const u=new URL(String(value));return u.protocol==='https:'&&!u.username&&!u.password?u.href:fallback;}catch{return fallback;}}
async function publicJSON<T>(url:string,seconds:number,key:string):Promise<T>{
 // Only public provider responses are cached, never tenant records or AI output.
 // Time buckets prevent serving an old forecast from a previous cache period.
 const bucket=Math.floor(Date.now()/(seconds*1000));
 return unstable_cache(async()=>{const r=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error('Provider unavailable');return r.json() as Promise<T>;},['calon-public-v1',key,String(bucket)],{revalidate:seconds})();
}
export async function localFeed(b:Business):Promise<LocalFeed>{
 const today=todayUK(),end=dayISO(new Date(Date.parse(today+'T00:00:00Z')+30*86400000)),city=cityFor(b.location);
 const items:LocalItem[]=[],notices:string[]=[];
 const holidays=async()=>{try{
  const data=await publicJSON<Record<string,{events:{title:string;date:string}[]}>>('https://www.gov.uk/bank-holidays.json',3600,'uk-bank-holidays');
  // Pilot coverage is England/Wales only; avoid incorrect devolved holiday claims.
  if(!city){notices.push('England and Wales holiday feed: location not recognised; ask Calon to configure your town.');return;}
  for(const e of data['england-and-wales'].events.filter(e=>e.date>=today&&e.date<=end).slice(0,8))items.push({id:'holiday-'+e.date,kind:'holiday',title:clip(e.title),date:e.date,detail:'Official England and Wales bank holiday.',source:'GOV.UK',url:'https://www.gov.uk/bank-holidays',recommendation:recommend(b.sector,'holiday')});
 }catch{notices.push('GOV.UK holiday feed is temporarily unavailable.');}};
 const weather=async()=>{
  if(!process.env.WEATHERAPI_KEY){notices.push('Weather provider not configured.');return;}
  if(!city){notices.push('Weather needs a supported town in the business profile.');return;}
  try{
   const p=new URLSearchParams({key:process.env.WEATHERAPI_KEY,q:`${city},UK`,days:'3',aqi:'no',alerts:'no'});
   type Weather={location:{name:string;country:string};forecast:{forecastday:{date:string;day:{condition:{text:string};mintemp_c:number;maxtemp_c:number;daily_chance_of_rain:number}}[]}};
   const w=await publicJSON<Weather>('https://api.weatherapi.com/v1/forecast.json?'+p,900,'weather-'+city);
   if(w.location.country!=='United Kingdom'||![city.toLowerCase(),...(city==='Cardiff'?['caerdydd']:[])].includes(w.location.name.toLowerCase()))throw Error('Location mismatch');
   for(const d of w.forecast.forecastday.filter(x=>x.date>=today).slice(0,3)){
    if(![d.day.mintemp_c,d.day.maxtemp_c,d.day.daily_chance_of_rain].every(Number.isFinite))continue;
    items.push({id:'weather-'+d.date,kind:'weather',date:d.date,title:`${city} forecast`,detail:`${clip(d.day.condition.text)} · ${d.day.mintemp_c}–${d.day.maxtemp_c}°C · ${d.day.daily_chance_of_rain}% chance of rain`,source:'WeatherAPI.com',url:'https://www.weatherapi.com/',recommendation:recommend(b.sector,'weather',d.day.daily_chance_of_rain>=50)});
   }
  }catch{notices.push('Weather forecast unavailable; no forecast has been estimated.');}
 };
 const events=async()=>{
  if(!process.env.TICKETMASTER_API_KEY){notices.push('Ticketed events feed not configured; bank holidays and founder-verified events remain available.');return;}
  if(!city){notices.push('Local events need a supported town in your profile.');return;}
  try{
   const p=new URLSearchParams({apikey:process.env.TICKETMASTER_API_KEY,countryCode:'GB',city,startDateTime:today+'T00:00:00Z',endDateTime:end+'T23:59:59Z',size:'10',sort:'date,asc'});
   type Event={id:string;name:string;url:string;dates:{start:{localDate:string};status?:{code:string}};_embedded?:{venues?:{name:string}[]}};
   const data=await publicJSON<{_embedded?:{events?:Event[]}}>('https://app.ticketmaster.com/discovery/v2/events.json?'+p,1800,'events-'+city+'-'+today);
   for(const e of data._embedded?.events??[]){if(e.dates.status?.code==='cancelled'||e.dates.status?.code==='postponed'||!e.dates.start.localDate||e.dates.start.localDate<today||e.dates.start.localDate>end)continue;items.push({id:'event-'+e.id,kind:'event',title:clip(e.name),date:e.dates.start.localDate,detail:clip(e._embedded?.venues?.[0]?.name)||city,source:'Ticketmaster',url:urlOr(e.url,'https://www.ticketmaster.co.uk/'),recommendation:recommend(b.sector,'event')});}
   notices.push('Ticketmaster covers selected ticketed events, not every match, festival or community event.');
  }catch{notices.push('Ticketed events feed temporarily unavailable.');}
 };
 await Promise.all([holidays(),weather(),events()]);
 return {items:items.sort((a,b)=>a.date.localeCompare(b.date)||a.kind.localeCompare(b.kind)),notices,checkedAt:new Date().toISOString()};
}
