// Shared limits for the browser recorder and the authenticated upload route.
export const DICTATION_MAX_BYTES=3_000_000;
export const DICTATION_MAX_MS=60_000;
export const ASK_MAX_CHARS=1600;
const formats:Record<string,string>={
 'audio/webm':'webm','audio/mp4':'mp4','audio/ogg':'ogg',
 'audio/mpeg':'mp3','audio/wav':'wav','audio/x-wav':'wav',
 'audio/m4a':'m4a','audio/x-m4a':'m4a',
};
export function audioFormat(value:string|null){
 const mime=(value??'').split(';',1)[0].trim().toLowerCase();
 return Object.prototype.hasOwnProperty.call(formats,mime)?{mime,extension:formats[mime]}:null;
}
export function appendDictation(draft:string,transcript:string){
 const spoken=transcript.trim();
 if(!spoken)return {text:draft,truncated:false};
 const separator=draft&&!/\s$/.test(draft)?' ':'';
 const joined=draft+separator+spoken;
 // Avoid splitting a UTF-16 surrogate pair when clipping.
 let text=joined.slice(0,ASK_MAX_CHARS);
 if(/[\uD800-\uDBFF]$/.test(text))text=text.slice(0,-1);
 return {text,truncated:joined.length>ASK_MAX_CHARS};
}
