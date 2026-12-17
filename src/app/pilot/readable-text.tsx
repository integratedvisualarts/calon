import {Fragment} from 'react';
// Render only text, bold, and validated HTTP(S) links. Never render model HTML.
export function ReadableText({text,inline=false}:{text:string;inline?:boolean}){
 const tokens=text.split(/(\*\*[^*\n]+\*\*|\[[^\]\n]+\]\(https?:\/\/[^\s)]+\)|https?:\/\/[^\s<>()]+)/g);
 const children=tokens.map((t,i)=>{if(t.startsWith('**')&&t.endsWith('**'))return <strong key={i}>{t.slice(2,-2)}</strong>;const m=t.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);const url=m?.[2]||(t.startsWith('https://')||t.startsWith('http://')?t:'');if(url){try{const u=new URL(url);if(['https:','http:'].includes(u.protocol)&&!u.username&&!u.password)return <a key={i} href={u.href} target="_blank" rel="noreferrer">{m?.[1]||url}</a>;}catch{}}return <Fragment key={i}>{t.replace(/^#{1,4}\s+/gm,'')}</Fragment>;});
 return inline?<>{children}</>:<div className="pilot-output">{children}</div>;
}
