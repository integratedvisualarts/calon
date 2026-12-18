export type Place={
 id:string;displayName?:{text:string};formattedAddress?:string;googleMapsUri?:string;
 rating?:number;userRatingCount?:number;location?:{latitude:number;longitude:number};
 attributions?:{provider?:string;providerUri?:string}[];
 reviewSummary?:{text?:{text?:string};disclosureText?:{text?:string};flagContentUri?:string;reviewsUri?:string};
 reviews?:{authorAttribution?:{displayName?:string;uri?:string;photoUri?:string};rating?:number;originalText?:{text:string};relativePublishTimeDescription?:string;googleMapsUri?:string}[];
};
export function validPlace(id:unknown):id is string{
 return typeof id==='string'&&/^[A-Za-z0-9_-]{1,512}$/.test(id);
}
export function nearbyRequest(sector:string,center:Place['location'],miles:unknown){
 const types:Record<string,string[]>={restaurant:['restaurant'],grocery:['grocery_store','supermarket'],barber:['barber_shop'],clothing:['clothing_store']};
 if(!Object.hasOwn(types,sector)||!center||!Number.isFinite(center.latitude)||!Number.isFinite(center.longitude)||
 Math.abs(center.latitude)>90||Math.abs(center.longitude)>180||typeof miles!=='number'||![1,3,5].includes(miles))return null;
 return {includedTypes:types[sector],maxResultCount:6,rankPreference:'DISTANCE',
 locationRestriction:{circle:{center,radius:miles*1609.344}}};
}
export function candidates(input:Place[],own?:string|null){
 return input.filter(p=>validPlace(p.id)&&p.id!==own&&p.displayName?.text).slice(0,5);
}
export const fields='id,displayName,formattedAddress,googleMapsUri,attributions';
export const searchMask=(ratings:boolean)=>(fields+(ratings?',rating,userRatingCount':'')).split(',').map(f=>'places.'+f).join(',');
