'use client';
import {useEffect,useState,type ReactNode} from 'react';
import {House,Radar,PlusCircle,Folder,UserRound,ChevronRight} from 'lucide-react';
import {MODULES,type ModuleId} from '@/lib/pilot/config';
export function goTo(page:string){if(window.location.hash!==`#${page}`)window.location.hash=page;else window.scrollTo({top:0,behavior:'auto'});}
const label:Partial<Record<ModuleId,string>>={signals:'Opportunities',local:'Local calendar',rivals:'Rival Watch',visibility:'Be discovered',reputation:'Customer reviews',sales:'Sales & Till',campaigns:'Create',team:'Calon Team',collabs:'Calon Collabs',ask:'Ask Calon'};
export function PortalNav({order,home,profile,children}:{order:ModuleId[];home:ReactNode;profile:ReactNode;children:ReactNode}){
 const [page,setPage]=useState('home');
 useEffect(()=>{const sync=()=>{const raw=window.location.hash.slice(1);const next=raw==='module-signals'?'home':['home','intelligence','work','workspace-profile',...order.map(m=>`module-${m}`)].includes(raw)?raw:'home';setPage(next);window.scrollTo({top:0,behavior:'auto'});};sync();window.addEventListener('hashchange',sync);return()=>window.removeEventListener('hashchange',sync);},[order]);
 const intelligence=order.filter(x=>['local','rivals','visibility','reputation','sales'].includes(x));
 const work=order.filter(x=>['team','collabs'].includes(x));
 const tabs=[{id:'home',name:'Home',Icon:House},{id:'intelligence',name:'Intelligence',Icon:Radar},...(order.includes('campaigns')?[{id:'module-campaigns',name:'Create',Icon:PlusCircle}]:[]),...(work.length||order.includes('campaigns')?[{id:'work',name:'My work',Icon:Folder}]:[]),{id:'workspace-profile',name:'Profile',Icon:UserRound}];
 const active=page.startsWith('module-')?(intelligence.some(m=>`module-${m}`===page)?'intelligence':work.some(m=>`module-${m}`===page)?'work':page):page;
 return <div className="pilot-portal-shell"><nav className="pilot-portal-nav" aria-label="Main navigation">{tabs.map(({id,name,Icon})=><button key={id} type="button" aria-current={active===id?'page':undefined} onClick={()=>goTo(id)}><Icon size={21} aria-hidden="true"/><span>{name}</span></button>)}</nav><div className="pilot-portal-body"><div hidden={page!=='home'}>{home}</div><section hidden={page!=='intelligence'}><h1>Your intelligence</h1><div className="pilot-portal-list">{intelligence.map(id=><button key={id} className="pilot-secondary" onClick={()=>goTo(`module-${id}`)}>{label[id]||MODULES[id]}<ChevronRight size={18}/></button>)}</div></section><section hidden={page!=='work'}><h1>My work</h1><div className="pilot-portal-list">{work.filter(id=>id==='team').map(id=><button key={id} className="pilot-secondary" onClick={()=>goTo(`module-${id}`)}>{label[id]}<ChevronRight size={18}/></button>)}</div></section><div hidden={page!=='workspace-profile'}>{profile}</div><div className="pilot-portal-modules" data-page={page}>{children}</div></div></div>;
}
export function ModuleView({id,children}:{id:ModuleId;children:ReactNode}){return <section className="pilot-module pilot-dedicated" data-module={`module-${id}`} aria-label={MODULES[id]}>{children}</section>;}
