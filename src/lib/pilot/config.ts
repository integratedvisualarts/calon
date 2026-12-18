import {identityFromForm,type DigitalIdentity} from './source-policy';
export const MODULES = {
  signals: 'Calon Signals', local: 'Local Intelligence', rivals: 'Rival Watch',
  visibility: 'Visibility Intelligence', reputation: 'Reputation Intelligence',
  campaigns: 'Campaign Builder', collabs: 'Calon Collabs', team: 'Calon Team',
  ask: 'Ask Calon', sales: 'Sales, Till & Product Intelligence',
} as const;
export type ModuleId = keyof typeof MODULES;
export const DEFAULT_ORDER: ModuleId[] = ['signals','local','rivals','visibility','reputation','campaigns','collabs','team','ask'];
export const SECTORS = ['restaurant','grocery','barber','clothing','other'] as const;
export type Business = {google_place_id?:string|null;id:string; name:string; sector:typeof SECTORS[number]; location:string; website:string; sales_enabled:boolean; active:boolean; dashboard_order:ModuleId[];home_order?:unknown;digital_identity?:DigitalIdentity};
export const isUuid = (s:string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
export function parseOrder(value:string, sales:boolean):ModuleId[] {
  const ids = value.split(',').map(x=>x.trim()).filter(Boolean);
  if (!ids.length || ids.length>10 || new Set(ids).size!==ids.length || ids.some(x=>!Object.hasOwn(MODULES,x))) throw Error('Choose unique, recognised dashboard modules.');
  return ids.filter(x=>sales||x!=='sales') as ModuleId[];
}
export function displayOrder(b:Business):ModuleId[] {
  return [...new Set(b.dashboard_order)].filter(x=>Object.hasOwn(MODULES,x)&&(x!=='sales'||b.sales_enabled));
}
export function parseBusiness(f:FormData) {
  const name=String(f.get('name')??'').trim(), sector=String(f.get('sector')??''), location=String(f.get('location')??'').trim(), website=String(f.get('website')??'').trim();
  if(!name||name.length>120||!SECTORS.some(x=>x===sector)||location.length>200||website.length>500) throw Error('Check the business details.');
  if(website){const u=new URL(website); if(!['https:','http:'].includes(u.protocol)||u.username||u.password) throw Error('Use a public HTTP or HTTPS website URL.');}
  const sales_enabled=f.get('sales_enabled')==='on';
  const dashboard_order=parseOrder(String(f.get('dashboard_order')??DEFAULT_ORDER.join(',')),sales_enabled);
  if(!dashboard_order.length) throw Error('Select at least one module.');
  return {name,sector,location,website,digital_identity:identityFromForm(f),sales_enabled,active:f.get('active')==='on',dashboard_order};
}
