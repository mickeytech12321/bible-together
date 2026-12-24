import {useEffect,useState} from 'react';
import type {Bookmark,Highlight,HighlightColor,VerseNote} from './library';

/* Guest-first library: bookmarks, highlights and notes kept only in
   localStorage on this device. Nothing here talks to Supabase, so guests
   can save verses without an account. Signed-in users keep using
   lib/library.ts exactly as before. */

export type GuestBookmark=Bookmark&{body:string;reference:string};
export type GuestHighlight=Highlight&{body:string;reference:string};
export type GuestNote=VerseNote&{verse_body:string;reference:string};
export type GuestLibrary={bookmarks:GuestBookmark[];highlights:GuestHighlight[];notes:GuestNote[]};
export type GuestVerseInput={chapterId:string;verseLabel:string;verseOrder:number;body:string;reference:string};

const KEY='bt-guest-library-v1';
const EVENT='bt-guest-library-changed';
const empty=():GuestLibrary=>({bookmarks:[],highlights:[],notes:[]});

export function readGuestLibrary():GuestLibrary{
 try{
  const raw=localStorage.getItem(KEY);
  if(!raw)return empty();
  const parsed=JSON.parse(raw) as Partial<GuestLibrary>;
  return {
   bookmarks:Array.isArray(parsed.bookmarks)?parsed.bookmarks:[],
   highlights:Array.isArray(parsed.highlights)?parsed.highlights:[],
   notes:Array.isArray(parsed.notes)?parsed.notes:[],
  };
 }catch{return empty()}
}

function saveGuestLibrary(lib:GuestLibrary){
 localStorage.setItem(KEY,JSON.stringify(lib));
 window.dispatchEvent(new Event(EVENT));
}

function guestId(){return 'guest:'+Date.now().toString(36)+Math.random().toString(36).slice(2,10)}

export function addGuestBookmark(v:GuestVerseInput){
 const lib=readGuestLibrary();
 if(lib.bookmarks.some(b=>b.chapter_id===v.chapterId&&b.verse_label===v.verseLabel))return;
 lib.bookmarks.push({id:guestId(),chapter_id:v.chapterId,verse_label:v.verseLabel,verse_order:v.verseOrder,created_at:new Date().toISOString(),body:v.body,reference:v.reference});
 saveGuestLibrary(lib);
}

export function setGuestHighlight(v:GuestVerseInput,color:HighlightColor){
 const lib=readGuestLibrary();
 const existing=lib.highlights.find(h=>h.chapter_id===v.chapterId&&h.verse_label===v.verseLabel);
 if(existing){existing.color=color;existing.body=v.body;existing.reference=v.reference}
 else lib.highlights.push({id:guestId(),chapter_id:v.chapterId,verse_label:v.verseLabel,verse_order:v.verseOrder,color,created_at:new Date().toISOString(),body:v.body,reference:v.reference});
 saveGuestLibrary(lib);
}

export function addGuestNote(v:GuestVerseInput,body:string){
 const lib=readGuestLibrary();
 const now=new Date().toISOString();
 lib.notes.push({id:guestId(),chapter_id:v.chapterId,verse_label:v.verseLabel,verse_order:v.verseOrder,body,created_at:now,updated_at:now,verse_body:v.body,reference:v.reference});
 saveGuestLibrary(lib);
}

export function removeGuestBookmark(id:string){const lib=readGuestLibrary();lib.bookmarks=lib.bookmarks.filter(b=>b.id!==id);saveGuestLibrary(lib)}
export function removeGuestHighlight(id:string){const lib=readGuestLibrary();lib.highlights=lib.highlights.filter(h=>h.id!==id);saveGuestLibrary(lib)}
export function removeGuestNote(id:string){const lib=readGuestLibrary();lib.notes=lib.notes.filter(n=>n.id!==id);saveGuestLibrary(lib)}
export function removeGuestItems(ids:{bookmarks:string[];highlights:string[];notes:string[]}){
 const lib=readGuestLibrary();
 lib.bookmarks=lib.bookmarks.filter(b=>!ids.bookmarks.includes(b.id));
 lib.highlights=lib.highlights.filter(h=>!ids.highlights.includes(h.id));
 lib.notes=lib.notes.filter(n=>!ids.notes.includes(n.id));
 saveGuestLibrary(lib);
}
export function clearGuestLibrary(){try{localStorage.removeItem(KEY)}catch{/* private mode */}window.dispatchEvent(new Event(EVENT))}

/* React hook. With a chapterId, returns only that chapter's items (reader
   markers); without one, returns everything (library section). Re-reads on
   same-tab saves and on cross-tab storage changes. */
export function useGuestLibrary(chapterId?:string){
 const [lib,setLib]=useState<GuestLibrary>(()=>readGuestLibrary());
 useEffect(()=>{
  const refresh=()=>setLib(readGuestLibrary());
  window.addEventListener(EVENT,refresh);
  window.addEventListener('storage',refresh);
  return ()=>{window.removeEventListener(EVENT,refresh);window.removeEventListener('storage',refresh)};
 },[]);
 if(!chapterId)return lib;
 return {
  bookmarks:lib.bookmarks.filter(b=>b.chapter_id===chapterId),
  highlights:lib.highlights.filter(h=>h.chapter_id===chapterId),
  notes:lib.notes.filter(n=>n.chapter_id===chapterId),
 };
}

/* ---- Share / copy a verse ---- */

export type ShareVerse={verseLabel:string;body:string};

export function buildVerseShareText(reference:string,verses:ShareVerse[],url:string):string{
 const lines=verses.map(v=>v.verseLabel+' '+v.body.trim());
 return lines.join('\n')+'\n— '+reference+'\n'+url;
}

export async function copyText(text:string):Promise<boolean>{
 try{
  if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(text);return true}
 }catch{/* fall through to the textarea path */}
 try{
  const area=document.createElement('textarea');
  area.value=text;area.style.position='fixed';area.style.opacity='0';
  document.body.appendChild(area);area.select();
  const ok=document.execCommand('copy');
  document.body.removeChild(area);
  return ok;
 }catch{return false}
}

export type ShareResult='shared'|'copied'|'cancelled'|'failed';

/* Web Share API first (mobile share sheet), clipboard as the fallback. */
export async function shareVerseText(title:string,text:string,url:string):Promise<ShareResult>{
 if('share' in navigator){
  const data:ShareData={title,text,url};
  try{
   if(!navigator.canShare||navigator.canShare(data)){await navigator.share(data);return 'shared'}
  }catch(e){
   if(e instanceof Error&&e.name==='AbortError')return 'cancelled';
   /* any other share failure falls back to copying */
  }
 }
 return (await copyText(text))?'copied':'failed';
}
