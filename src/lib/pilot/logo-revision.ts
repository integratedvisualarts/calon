import type {LogoPosition} from './logo-layout';
export function logoOnlyRequest(value:string):boolean{
 const s=value.toLowerCase().replace(/[^a-z\s-]/g,' ').replace(/\s+/g,' ').trim();
 if(!/\blogos?\b/.test(s)||!(/\b(?:use|apply|change|replace|fix|correct|restore|reapply|swap|move|resize|make|put|add|adjust|update)\b/.test(s)||/\b(?:wrong|incorrect)\b/.test(s)))return false;
 const words=new Set('please can you could would i want is was be looks looks to the a an my our its this that it with for from on in at of and only just logo logos brand business company shop uploaded saved original correct right real actual existing proper old new wrong incorrect different exact one use apply change replace fix restore reapply swap move resize make put add adjust update bigger smaller larger size top bottom left right corner upper lower keep same everything else do not redesign again instead thanks thank you'.split(' '));
 return s.split(/[\s-]+/).every(w=>words.has(w));
}
export function requestedLogo(value:string,corner:LogoPosition,width:number){
 const s=value.toLowerCase();
 let position=corner;
 if(/\b(?:top|upper)\s*[- ]?\s*left\b/.test(s))position='top-left';
 else if(/\b(?:top|upper)\s*[- ]?\s*right\b/.test(s))position='top-right';
 else if(/\b(?:bottom|lower)\s*[- ]?\s*left\b/.test(s))position='bottom-left';
 else if(/\b(?:bottom|lower)\s*[- ]?\s*right\b/.test(s))position='bottom-right';
 return {position,width:/\b(?:bigger|larger|increase|enlarge)\b/.test(s)?.34:/\b(?:smaller|reduce|shrink)\b/.test(s)?.18:logoWidth(width)};
}
export function logoWidth(value:unknown){return typeof value==='number'&&[.18,.26,.34].includes(value)?value:.26;}
export function logoPlacement(w:number,h:number,markW:number,markH:number,corner:LogoPosition,width:number){
 const pad=Math.round(Math.min(w,h)*.035);
 const scale=Math.min(w*logoWidth(width)/markW,h*.21/markH);
 const lw=Math.max(1,Math.round(markW*scale)),lh=Math.max(1,Math.round(markH*scale));
 return {x:corner.endsWith('left')?pad:w-lw-pad,y:corner.startsWith('top')?pad:h-lh-pad,lw,lh};
}
