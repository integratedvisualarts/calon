'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {Mic,Square,X} from 'lucide-react';
import {appendDictation,audioFormat,ASK_MAX_CHARS,DICTATION_MAX_BYTES,DICTATION_MAX_MS} from '@/lib/pilot/dictation';
type Phase='idle'|'permission'|'recording'|'transcribing';
type Capture={stream?:MediaStream;recorder?:MediaRecorder;timer?:ReturnType<typeof setTimeout>;request?:AbortController;chunks:Blob[];bytes:number};

function release(s:Capture){
 if(s.timer)clearTimeout(s.timer);
 s.request?.abort();
 if(s.recorder){
  s.recorder.ondataavailable=null;s.recorder.onstop=null;s.recorder.onerror=null;
  if(s.recorder.state!=='inactive')try{s.recorder.stop();}catch{/* Already stopped. */}
 }
 s.stream?.getTracks().forEach(t=>t.stop());
 s.chunks=[];
}

export function DictationButton({business,value,onChange,onBusy,disabled=false}:{business:string;value:string;onChange:(text:string)=>void;onBusy:(busy:boolean)=>void;disabled?:boolean}){
 const [phase,setPhase]=useState<Phase>('idle'),[notice,setNotice]=useState('');
 const capture=useRef<Capture|null>(null);
 const draft=useRef(value);
 useEffect(()=>{draft.current=value;},[value]);
 const reset=useCallback((message='')=>{
  const s=capture.current;capture.current=null;if(s)release(s);
  setPhase('idle');onBusy(false);setNotice(message);
 },[onBusy]);
 useEffect(()=>{
  // Chat remains mounted when another module is selected. Stop the mic even
  // then, and never deliver a late transcript into a different workspace.
  const cancel=()=>{if(capture.current)reset('Dictation cancelled.');};
  const hidden=()=>{if(document.visibilityState==='hidden')cancel();};
  window.addEventListener('hashchange',cancel);window.addEventListener('pagehide',cancel);
  document.addEventListener('visibilitychange',hidden);
  return ()=>{
   window.removeEventListener('hashchange',cancel);window.removeEventListener('pagehide',cancel);
   document.removeEventListener('visibilitychange',hidden);
   const s=capture.current;capture.current=null;if(s)release(s);
  };
 },[business,reset]);
 function stop(){
  const s=capture.current;
  if(!s?.recorder||s.recorder.state==='inactive')return;
  if(s.timer)clearTimeout(s.timer);
  // Set state before onstop so a second click cannot restart recording.
  setPhase('transcribing');
  try{s.recorder.stop();}catch{reset('Recording could not be completed.');}
  s.stream?.getTracks().forEach(t=>t.stop());
 }
 async function start(){
  if(disabled||capture.current||draft.current.length>=ASK_MAX_CHARS)return;
  if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined'){
   setNotice('Microphone unavailable in this browser. Try your keyboard microphone or type.');return;
  }
  const s:Capture={chunks:[],bytes:0};capture.current=s;
  setPhase('permission');onBusy(true);setNotice('');
  try{
   const stream=await navigator.mediaDevices.getUserMedia({audio:true});
   if(capture.current!==s){stream.getTracks().forEach(t=>t.stop());return;}
   s.stream=stream;
   const type=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus','audio/webm'].find(t=>MediaRecorder.isTypeSupported(t));
   const recorder=new MediaRecorder(stream,{...(type?{mimeType:type}:{}),audioBitsPerSecond:64_000});
   s.recorder=recorder;
   recorder.ondataavailable=e=>{
    if(capture.current!==s||!e.data.size)return;
    s.bytes+=e.data.size;
    if(s.bytes>DICTATION_MAX_BYTES){reset('Recording too large. Try a shorter message.');return;}
    s.chunks.push(e.data);
   };
   recorder.onerror=()=>{if(capture.current===s)reset('Recording failed. Check your microphone.');};
   recorder.onstop=async()=>{
    if(capture.current!==s)return;
    if(s.timer)clearTimeout(s.timer);
    stream.getTracks().forEach(t=>t.stop());
    const format=audioFormat(recorder.mimeType||s.chunks[0]?.type||type||'');
    if(!format||!s.bytes){reset('No supported audio recorded. Try again or type.');return;}
    const audio=new Blob(s.chunks,{type:format.mime});s.chunks=[];
    setPhase('transcribing');
    const controller=new AbortController();s.request=controller;
    try{
     const r=await fetch('/api/pilot/transcribe?business_id='+encodeURIComponent(business),{
      method:'POST',headers:{'Content-Type':format.mime},body:audio,signal:controller.signal});
     const data=await r.json().catch(()=>({})) as {text?:string;error?:string};
     if(capture.current!==s)return;
     if(!r.ok||typeof data.text!=='string'||!data.text.trim())throw Error(data.error||'Dictation unavailable. Try again or type.');
     const next=appendDictation(draft.current,data.text);
     onChange(next.text);
     reset(next.truncated?'Text reached the message limit. Review the shortened text before sending.':'Text added. Review or edit, then Send.');
    }catch(e){if(capture.current===s)reset(e instanceof Error?e.message:'Dictation unavailable. You can still type.');}
   };
   recorder.start(250);
   setPhase('recording');
   s.timer=setTimeout(stop,DICTATION_MAX_MS);
  }catch(e){
   if(capture.current===s)reset(e instanceof Error&&['NotAllowedError','SecurityError'].includes(e.name)?'Microphone blocked. Allow access in your browser settings or type.':'Could not access the microphone. Try again or type.');
  }
 }
 const active=phase!=='idle';
 const label=phase==='recording'?'Stop recording':phase==='permission'||phase==='transcribing'?'Cancel dictation':'Dictate a message (audio sent to OpenAI)';
 const status=phase==='permission'?'Allow microphone access…':phase==='recording'?'Recording · tap stop (up to 60 seconds)':phase==='transcribing'?'Turning speech into text…':notice||'Voice typing · audio processed by OpenAI';
 return <>
  <button type="button" className={'pilot-dictation-mic'+(phase==='recording'?' recording':'')} aria-label={label} title={label}
   disabled={!active&&(disabled||value.length>=ASK_MAX_CHARS)} onClick={()=>{if(phase==='recording')stop();else if(active)reset('Dictation cancelled.');else void start();}}>
   {phase==='recording'?<Square size={17}/>:active?<X size={19}/>:<Mic size={21}/>}
  </button>
  {phase==='recording'&&<button type="button" className="pilot-dictation-cancel" aria-label="Discard recording" title="Discard recording" onClick={()=>reset('Recording discarded.')}><X size={17}/></button>}
  <span className="pilot-dictation-status" role="status" aria-live="polite">{status}</span>
 </>;
}
