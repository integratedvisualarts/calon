export const LOGO_POSITIONS=['top-left','top-right','bottom-left','bottom-right'] as const;
export type LogoPosition=typeof LOGO_POSITIONS[number];
export function logoPosition(v:unknown):LogoPosition{return LOGO_POSITIONS.includes(v as LogoPosition)?v as LogoPosition:'top-right';}
export function luminance(r:number,g:number,b:number){return .2126*r+.7152*g+.0722*b;}
export function placementScore(pixels:ArrayLike<number>,logoLight:number){let sum=0,sq=0,n=0;for(let i=0;i+2<pixels.length;i+=4){const l=luminance(pixels[i],pixels[i+1],pixels[i+2]);sum+=l;sq+=l*l;n++;}if(!n)return -Infinity;const mean=sum/n,texture=Math.sqrt(Math.max(0,sq/n-mean*mean));return Math.abs(mean-logoLight)-texture*2.5;}
export function logoPlan(direction:string):LogoPosition{return /diagonal|street.style|street.food/i.test(direction)?'bottom-right':/editorial|lookbook|premium/i.test(direction)?'top-left':/collage|layered/i.test(direction)?'bottom-left':'top-right';}
