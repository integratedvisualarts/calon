import Link from "next/link";
import { CalonLockup } from "@/components/brand";
import type {ReactNode} from 'react';
import type {Metadata,Viewport} from 'next';
import {notFound} from 'next/navigation';
import './pilot.css';
import './mobile-experience.css';
export const dynamic='force-dynamic';
export const metadata:Metadata={
 title:'Calon Intelligence',
 applicationName:'Calon',
 description:'Growth with heart. Built in Wales. Intelligence for independent businesses.',
 manifest:'/brand/calon-pilot.webmanifest',
 appleWebApp:{capable:true,title:'Calon',statusBarStyle:'black-translucent'},
 icons:{icon:'/brand/calon-mark-app-icon.png',apple:'/brand/calon-mark-app-icon.png'},
};
export const viewport:Viewport={width:'device-width',initialScale:1,viewportFit:'cover',themeColor:'#080c18'};
export default function PilotLayout({children}:{children:ReactNode}){
 if(process.env.CALON_PILOT_MODE!=='1')notFound();
 return <main className="pilot"><header><Link className="pilot-logo" href="/pilot" aria-label="Calon home"><CalonLockup className="pilot-brand-art" /></Link><span>Growth with heart. Built in Wales.</span></header>{children}<footer>Calon Intelligence · Founding Pilot Edition</footer></main>;
}
