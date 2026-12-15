import Link from "next/link";
import { CalonLockup } from "@/components/brand";
import type {ReactNode} from 'react';
import {notFound} from 'next/navigation';
import './pilot.css';
export const dynamic='force-dynamic';
export default function PilotLayout({children}:{children:ReactNode}){
 if(process.env.CALON_PILOT_MODE!=='1')notFound();
 return <main className="pilot"><header><Link className="pilot-logo" href="/pilot" aria-label="Calon home"><CalonLockup className="pilot-brand-art" /></Link><span>Growth with heart. Built in Wales.</span></header>{children}<footer>Calon Intelligence · Founding Pilot Edition · Development preview</footer></main>;
}
