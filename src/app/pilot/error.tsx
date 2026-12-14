'use client';
import Link from "next/link";
export default function PilotError({reset}:{error:Error;reset:()=>void}){return <section className="pilot-card"><h1>Calon is temporarily unavailable.</h1><p>Check the pilot database configuration or contact the Calon team.</p><button onClick={()=>reset()}>Try again</button><p><Link href="/pilot/login">Return to sign-in</Link></p></section>;}
