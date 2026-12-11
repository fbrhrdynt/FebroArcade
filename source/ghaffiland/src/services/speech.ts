import {chooseVoice,currentProfile,kidVoiceOn,kidVoiceName} from './narrator';
import {isNative,serverUrl,cachedClip} from './native';
import {TextToSpeech} from '@capacitor-community/text-to-speech';
type ResultEvent={results:ArrayLike<ArrayLike<{transcript:string;confidence:number}>>};
export type Recognition={lang:string;continuous:boolean;interimResults:boolean;maxAlternatives:number;onresult:((e:ResultEvent)=>void)|null;onerror:((e:{error:string})=>void)|null;onend:(()=>void)|null;onstart:(()=>void)|null;start:()=>void;abort:()=>void};
type VoiceWindow=Window & {SpeechRecognition?:new()=>Recognition;webkitSpeechRecognition?:new()=>Recognition};
let recognition:Recognition|null=null;let timer:ReturnType<typeof setTimeout>|undefined;
export function capabilities(){const w=window as VoiceWindow;return {tts:isNative||'speechSynthesis' in window,mic:!!(w.SpeechRecognition||w.webkitSpeechRecognition)};}
export function stopMic(){clearTimeout(timer);if(recognition){const r=recognition;recognition=null;r.onresult=null;r.onerror=null;r.onend=null;r.onstart=null;try{r.abort();}catch{/* already stopped */}}}
/** Lets the animated Ghaffi move his mouth while the narrator speaks. */
export function talk(on:boolean){window.dispatchEvent(new CustomEvent('ghaffi:talk',{detail:on}));}
let kid:HTMLAudioElement|null=null;let kidTimer:ReturnType<typeof setTimeout>|undefined;
export function stopAudio(){if(isNative)TextToSpeech.stop().catch(()=>{});clearTimeout(kidTimer);if(kid){const a=kid;kid=null;a.onplaying=a.onended=a.onerror=null;a.pause();a.removeAttribute('src');a.load();}if('speechSynthesis' in window)window.speechSynthesis.cancel();talk(false);}
/** Ghaffi's child voice: /GhaffiLand/voice/ renders and caches the clip; falls back to the device voice when it is not reachable. */
/** Same clean-up as the voice server, so a sentence always maps to the same cached clip. */
export const voiceText=(t:string)=>[...t.normalize('NFC')].filter(ch=>/[\p{L}\p{N}\p{P}\p{Z}']/u.test(ch)).join('').replace(/[→←↻★✓•…]+/g,' ').replace(/\s+/g,' ').trim().slice(0,240);
export const kidVoiceUrl=(text:string,lang:string,voice:string=kidVoiceName())=>serverUrl('voice/')+`?v=${voice}&l=${lang.startsWith('en')?'en':'id'}&t=${encodeURIComponent(voiceText(text))}`;
let prefetching='';
/** Downloads every ready-made narrator clip in the background (3 at a time), so speech starts at once and works offline. */
export async function prefetchVoices(){
 const voice=kidVoiceName();if(!kidVoiceOn()||prefetching===voice||import.meta.env.DEV)return;
 if(!isNative&&!navigator.serviceWorker?.controller){  // on the web the service worker keeps the clips: wait until it controls the page
  navigator.serviceWorker?.addEventListener('controllerchange',()=>{prefetchVoices();},{once:true});return;
 }
 prefetching=voice;
 try{
  const r=await fetch(serverUrl('voice/manifest'),{cache:'no-store'});if(!r.ok)return;
  const {version,phrases}=await r.json() as {version:string;phrases:[string,string][]};
  const key=`ghaffiland.voicepack.${voice}`,stamp=`${version}:${phrases.length}`;
  if(localStorage.getItem(key)===stamp)return;
  const c=isNative?await caches.open('ghaffiland-voice-v1'):null;let i=0,failed=0;
  const wait=(ms:number)=>new Promise(r=>setTimeout(r,ms));
  // gentle pace (about 20 clips a second in total) with a retry, so the server's rate limit is never hit
  const get=async(url:string)=>{for(let k=0;k<3;k++){try{const res=await fetch(url);if(res.ok)return res;}catch{/* offline for a moment */}await wait(1500*(k+1));}return null;};
  const worker=async()=>{while(i<phrases.length&&prefetching===voice){const [l,t]=phrases[i++];const url=kidVoiceUrl(t,l,voice);
   if(c&&await c.match(url))continue;
   const res=await get(url);if(!res){failed++;continue;}
   if(c)await c.put(url,res);else await res.arrayBuffer();
   await wait(150);}};
  await Promise.all([worker(),worker(),worker()]);
  if(!failed&&prefetching===voice)localStorage.setItem(key,stamp);
 }catch{/* offline: try again next time */}finally{if(prefetching===voice)prefetching='';}
}
function speakKid(text:string,lang:string,onStatus:((s:string)=>void)|undefined,fallback:()=>void){
 const a=new Audio();kid=a;let done=false;const give=()=>{if(done||kid!==a)return;done=true;stopAudio();fallback();};
 a.volume=Math.min(1,currentProfile().volume+.15);a.playbackRate=Math.max(.8,Math.min(1.25,currentProfile().rate/1.1));
 a.onplaying=()=>{clearTimeout(kidTimer);talk(true);onStatus?.('Ghaffi sedang berbicara…');};
 a.onended=()=>{if(kid===a)kid=null;talk(false);onStatus?.('Narasi selesai.');};
 a.onerror=give;kidTimer=setTimeout(give,5000);
 const go=(src:string)=>{if(kid!==a)return;a.src=src;a.play().catch(err=>{if((err as Error)?.name==='NotAllowedError'){done=true;talk(false);}else give();});};
 const url=kidVoiceUrl(text,lang);
 if(isNative)cachedClip(url).then(go,give);else go(url);
}
export function stopAll(){stopMic();stopAudio();}
export function speak(text:string,enabled:boolean,lang='id-ID',onStatus?:(s:string)=>void){
  // test hook: the narration collector (tools) lists every sentence for the ready-made voice pack
 (globalThis as {__speechLog?:{text:string;lang:string}[]}).__speechLog?.push({text,lang});
 stopAll();if(!enabled)return;
 if(kidVoiceOn()&&text.trim()&&!import.meta.env.DEV){speakKid(text,lang,onStatus,()=>deviceSpeak(text,lang,onStatus));return;}
 deviceSpeak(text,lang,onStatus);
}
function deviceSpeak(text:string,lang:string,onStatus?:(s:string)=>void){
 if(isNative){const p=currentProfile();talk(true);onStatus?.('Sedang berbicara…');TextToSpeech.speak({text,lang,rate:p.rate*.9,pitch:1.35,volume:p.volume,category:'playback'}).then(()=>{talk(false);onStatus?.('Narasi selesai.');},()=>{talk(false);onStatus?.('Narasi tidak tersedia. Teks tetap tersedia.');});return;}
 if(!capabilities().tts){onStatus?.('Narasi tidak tersedia. Tetap bisa bermain lewat gambar.');return;}
 const synth=window.speechSynthesis;const voice=chooseVoice(synth.getVoices(),lang);
 if(!voice){onStatus?.(`Suara ${lang.startsWith('en')?'Inggris':'Indonesia'} tidak tersedia di browser ini. Gunakan pilihan sentuh, atau aktifkan voice di perangkat.`);return;}
 const msg=new SpeechSynthesisUtterance(text);msg.voice=voice;msg.lang=lang;const profile=currentProfile();msg.pitch=profile.pitch;msg.rate=profile.rate;msg.volume=profile.volume;msg.onstart=()=>{talk(true);onStatus?.('Sedang berbicara…');};msg.onend=()=>{talk(false);onStatus?.('Narasi selesai.');};msg.onerror=()=>{talk(false);onStatus?.('Narasi terhenti. Teks tetap tersedia.');};synth.speak(msg);
}
export function listen(result:(s:string)=>void,status:(s:string)=>void,done:()=>void){
 stopAll();const w=window as VoiceWindow;const Constructor=w.SpeechRecognition||w.webkitSpeechRecognition;
 if(!Constructor){status('Browser tidak mendukung mikrofon. Sentuh jawabannya, ya.');done();return;}
 const r=new Constructor();recognition=r;r.lang='id-ID';r.continuous=false;r.interimResults=false;r.maxAlternatives=1;
 const finish=()=>{stopMic();done();};
 r.onstart=()=>status('Mendengarkan…');
 r.onresult=e=>{const heard=e.results[0]?.[0];finish();if(heard&&(heard.confidence===0||heard.confidence>=.55)){status('Jawaban diterima.');result(heard.transcript);}else{status('Aku belum mendengar jelas. Sentuh jawaban atau coba lagi.');result('');}};
 r.onerror=e=>{finish();status(e.error==='not-allowed'?'Izin mikrofon ditolak. Sentuh jawabannya, ya.':e.error==='network'?'Layanan suara tidak terhubung. Gunakan pilihan gambar.':'Belum terdengar. Coba lagi atau sentuh jawaban.');};
 r.onend=()=>{if(recognition===r){finish();status('Mikrofon mati. Sentuh jawaban atau coba lagi.');}};
 timer=setTimeout(()=>{finish();status('Waktu mendengar selesai. Sentuh jawaban atau coba lagi.');},8000);
 try{r.start();}catch{finish();status('Mikrofon belum dapat digunakan. Pilihan sentuh tetap tersedia.');}
}
