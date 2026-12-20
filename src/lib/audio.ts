import audioMap from './audioMap.json';

/* English chapter audio: World English Bible read by Winfred W. Henson,
   published by eBible.org for free download, copying and listening
   (the WEB text is public domain). Covers the 66-book canon, 1,189 chapters.
   Deuterocanonical chapters and Arabic use device text-to-speech instead. */
const MAP=audioMap as Record<string,string[]>;
export const ENGLISH_AUDIO_ATTRIBUTION='World English Bible audio by Winfred W. Henson (eBible.org)';
export const ARABIC_AUDIO_EXTERNAL_URL='https://DigitalBibleSociety.org/bibles/audio/ARBVDV_FCBH_OT_D';

export function chapterAudioUrl(bookId:string,chapter:number):string|undefined{
 const list=MAP[bookId];
 if(!list||chapter<1||chapter>list.length)return undefined;
 return list[chapter-1];
}
export function hasChapterAudio(bookId:string,chapter:number):boolean{return chapterAudioUrl(bookId,chapter)!==undefined}
export function audioChapterCount():number{return Object.values(MAP).reduce((n,l)=>n+l.length,0)}

export function formatTime(seconds:number):string{
 if(!Number.isFinite(seconds)||seconds<0)return '0:00';
 const m=Math.floor(seconds/60),s=Math.floor(seconds%60);
 return m+':'+String(s).padStart(2,'0');
}

export type SpeakVerse={id:string;body:string};
export function pickVoice(lang:'en'|'ar',voices:SpeechSynthesisVoice[]):SpeechSynthesisVoice|undefined{
 const prefix=lang==='ar'?'ar':'en';
 return voices.find(v=>v.lang.toLowerCase().startsWith(prefix)&&v.default)
  ||voices.find(v=>v.lang.toLowerCase().startsWith(prefix))
  ||undefined;
}
export function ttsSupported():boolean{return typeof window!=='undefined'&&'speechSynthesis' in window}

/* Speak verses one by one so the reader can highlight the current verse.
   Returns a stop function. onDone fires when the chapter finishes naturally. */
export function speakVerses(verses:SpeakVerse[],lang:'en'|'ar',rate:number,onVerse:(id:string|null)=>void,onDone:()=>void):()=>void{
 if(!ttsSupported()||verses.length===0){onDone();return ()=>{}}
 const synth=window.speechSynthesis;
 synth.cancel();
 let index=0,stopped=false;
 const speakNext=()=>{
  if(stopped)return;
  if(index>=verses.length){onVerse(null);onDone();return}
  const verse=verses[index++];
  onVerse(verse.id);
  const utterance=new SpeechSynthesisUtterance(verse.body);
  utterance.lang=lang==='ar'?'ar-EG':'en-US';
  utterance.rate=rate;
  const voice=pickVoice(lang,synth.getVoices());
  if(voice)utterance.voice=voice;
  utterance.onend=()=>{if(!stopped)speakNext()};
  utterance.onerror=()=>{if(!stopped)speakNext()};
  synth.speak(utterance);
 };
 speakNext();
 return ()=>{stopped=true;synth.cancel();onVerse(null)};
}
