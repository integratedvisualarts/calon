import {logoWidth} from './logo-revision';
import {artworkWords,type ArtworkWords} from './creative';
import {artMode,artSize,logoCorner,type ArtMode,type ArtSize,type LogoCorner} from './creative-direction';
import {isUuid} from './config';
export type ArtVersionData={anchor:string;format:string;brief:string;words:ArtworkWords;mode:ArtMode;size:ArtSize;corner:LogoCorner;brandHash:string;direction:string;parent:string;originalLogo?:boolean;logoWidth?:number};
export type ArtVersion={id:string;data:ArtVersionData;preferred:boolean;created_at:string;image?:string;base_image?:string};
const str=(v:unknown,n:number)=>typeof v==='string'?v.trim().slice(0,n):'';
export function cleanVersion(v:unknown):ArtVersionData{
 const x=v&&typeof v==='object'?v as Record<string,unknown>:{};
 const anchor=str(x.anchor,36),parent=str(x.parent,36),brandHash=str(x.brandHash,64),format=str(x.format,80),brief=str(x.brief,1600);
 if(!isUuid(anchor)||parent&&!isUuid(parent)||!format||!brief||!(/^[a-f0-9]{64}$/.test(brandHash)))throw Error('Invalid artwork version');
 return {anchor,format,brief,words:artworkWords(x.words),mode:artMode(x.mode),size:artSize('',format,x.size),corner:logoCorner(x.corner),brandHash,direction:str(x.direction,400),parent,originalLogo:x.originalLogo===true,logoWidth:logoWidth(x.logoWidth)};
}
export function historyOrder(anchor:string,messages:{id?:string}[]){const index=messages.findIndex(m=>m.id===anchor);return index<0?0:(index+1)*2+1;}
export function preferredDirections(rows:Pick<ArtVersion,'preferred'|'data'>[]){return [...new Set(rows.filter(r=>r.preferred).map(r=>str(r.data.direction,400)).filter(Boolean))].slice(0,3).join(' / ');}
