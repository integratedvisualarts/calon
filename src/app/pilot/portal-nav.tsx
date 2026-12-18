'use client';
import {useEffect,useState,type ReactNode} from 'react';
import {House,Radar,PlusCircle,Folder,UserRound,ChevronRight,Sparkles} from 'lucide-react';
import {MODULES,type ModuleId} from '@/lib/pilot/config';

export function goTo(page:string){
 if(window.location.hash!==`#${page}`)window.location.hash=page;
 else window.scrollTo({top:0,behavior:'auto'});
}
export function ProfileShortcut(){
 return <button type="button" className="pilot-profile-shortcut pilot-secondary" onClick={()=>goTo('workspace-profile')} aria-label="Open business profile"><UserRound size={20} aria-hidden="true"/><span>Profile</span></button>;
}
const label:Partial<Record<ModuleId,string>>={signals:'Opportunities',local:'Local calendar',rivals:'Rival Watch',visibility:'Be discovered',reputation:'Customer reviews',sales:'Sales & Till',campaigns:'Create',team:'Calon Team',collabs:'Calon Collabs',ask:'Ask Calon'};
export function PortalNav({order,home,profile,products,localDetails,children}:{order:ModuleId[];home:ReactNode;profile:ReactNode;products:ReactNode;localDetails:Record<string,ReactNode>;children:ReactNode}){
 const [page,setPage]=useState('home');
 const [keyboard,setKeyboard]=useState(false);
 useEffect(()=>{
  const sync=()=>{
   const value=window.location.hash.slice(1);
   const raw=value.startsWith('module-local/')?'module-local':value;
   const next=raw==='module-signals'?'home':['home','intelligence','work','workspace-profile','op-products',...Object.keys(localDetails),...order.map(m=>`module-${m}`)].includes(raw)?raw:'home';
   setPage(next);window.scrollTo({top:0,behavior:'auto'});
  };
  sync();window.addEventListener('hashchange',sync);
  return()=>window.removeEventListener('hashchange',sync);
 },[order,localDetails]);
 useEffect(()=>{
  // A soft keyboard can shrink the visible viewport while the layout viewport
  // remains full size on iOS. Hide the fixed nav only while an editor is active.
  const vv=window.visualViewport;
  if(!vv)return;
  const measure=()=>{
   const el=document.activeElement;
   const editing=el instanceof HTMLElement&&el.matches('textarea, input:not([type=button]):not([type=submit]):not([type=checkbox]):not([type=radio]):not([type=file]), [contenteditable=true]');
   setKeyboard(Boolean(editing&&window.innerHeight-vv.height>100));
  };
  vv.addEventListener('resize',measure);window.addEventListener('resize',measure);
  document.addEventListener('focusin',measure);document.addEventListener('focusout',measure);
  measure();
  return()=>{vv.removeEventListener('resize',measure);window.removeEventListener('resize',measure);document.removeEventListener('focusin',measure);document.removeEventListener('focusout',measure);};
 },[]);
 const intelligence=order.filter(x=>['local','rivals','visibility','reputation','sales'].includes(x));
 const work=order.filter(x=>['team','collabs'].includes(x));
 const tabs=[
  {id:'home',name:'Home',Icon:House},
  {id:'intelligence',name:'Opportunities',Icon:Radar},
  ...(order.includes('ask')?[{id:'module-ask',name:'Ask Calon',Icon:Sparkles}]:[]),
  ...(order.includes('campaigns')?[{id:'module-campaigns',name:'Create',Icon:PlusCircle}]:[]),
  ...(work.length||order.includes('campaigns')?[{id:'work',name:'My work',Icon:Folder}]:[])
 ];
 const active=page.startsWith('op-')?'intelligence':page.startsWith('module-')?(intelligence.some(m=>`module-${m}`===page)?'intelligence':work.some(m=>`module-${m}`===page)?'work':page):page;
 return <div className="pilot-portal-shell" data-page={page} data-keyboard={keyboard?'open':undefined}>
  <nav className="pilot-portal-nav" aria-label="Main navigation">{tabs.map(({id,name,Icon})=><button key={id} type="button" className={id==='module-ask'?'pilot-nav-ask':undefined} aria-current={active===id?'page':undefined} onClick={()=>goTo(id)}><span className="pilot-nav-icon"><Icon size={21} aria-hidden="true"/></span><span className="pilot-nav-label">{name}</span></button>)}</nav>
  <div className="pilot-portal-body">
   <div className="pilot-portal-page" hidden={page!=='home'&&page!=='intelligence'}>{home}</div>
   <section className="pilot-portal-page" hidden={page!=='op-products'}>{products}</section>
   {Object.entries(localDetails).map(([id,content])=><section className="pilot-portal-page" hidden={page!==id} key={id}>{content}</section>)}
   <section className="pilot-portal-page" hidden={page!=='work'}><h1>My work</h1><div className="pilot-portal-list">{work.map(id=><button key={id} className="pilot-secondary" onClick={()=>goTo(`module-${id}`)}>{label[id]}<ChevronRight size={18}/></button>)}</div></section>
   <div className="pilot-portal-page" hidden={page!=='workspace-profile'}>{profile}</div>
   {/* Keep editors and chat mounted while switching tabs: drafts, active AI
       requests and the existing privacy/permission checks remain intact. */}
   <div className="pilot-portal-modules" data-page={page}>{children}</div>
  </div>
 </div>;
}
export function ModuleView({id,children}:{id:ModuleId;children:ReactNode}){return <section className="pilot-module pilot-dedicated" data-module={`module-${id}`} aria-label={MODULES[id]}>{children}</section>;}
