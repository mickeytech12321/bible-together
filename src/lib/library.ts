import {client,result} from './data';
import {db,dropLibOp,enqueueLib,isNetworkError,listLibOps,type LibOp} from './offline';
export type HighlightColor='yellow'|'green'|'blue'|'pink'|'purple';
export const HIGHLIGHT_COLORS:HighlightColor[]=['yellow','green','blue','pink','purple'];
export type Bookmark={id:string;chapter_id:string;verse_label:string;verse_order:number;created_at:string;pending?:boolean};
export type Highlight={id:string;chapter_id:string;verse_label:string;verse_order:number;color:HighlightColor;created_at:string;pending?:boolean};
export type VerseNote={id:string;chapter_id:string;verse_label:string;verse_order:number;body:string;created_at:string;updated_at:string;pending?:boolean};
export function parseChapterId(chapterId:string):{code:string;number:number}|null{
 const match=/^([0-9A-Z]+)-(\d+)$/.exec(chapterId);
 if(!match)return null;
 return {code:match[1],number:Number(match[2])};
}
export function referenceLabel(chapterId:string,verseLabel:string,bookName?:string):string{
 const parsed=parseChapterId(chapterId);
 if(!parsed)return chapterId+':'+verseLabel;
 return (bookName||parsed.code)+' '+parsed.number+':'+verseLabel;
}
export function escapeIlike(query:string):string{
 return query.replace(/[%_\\]/g,'\\$&').trim();
}
export function isLibraryUnavailable(error:unknown):boolean{
 const message=(error instanceof Error?error.message:String(error??'')).toLowerCase();
 return message.includes('verse_bookmarks')||message.includes('verse_highlights')||message.includes('verse_notes')||message.includes('schema cache')||message.includes('pgrst205')||message.includes('does not exist');
}
/* ---- V1.3.0 offline queue: pure merge helpers (unit-tested) ---- */
export function mergePendingBookmarks(server:Bookmark[],ops:LibOp[]):Bookmark[]{
 const removed=new Set(ops.filter(o=>o.kind==='bookmark-remove').map(o=>String(o.payload.id)));
 const kept=server.filter(b=>!removed.has(b.id));
 const existing=new Set(kept.map(b=>b.chapter_id+':'+b.verse_label));
 const added=ops.filter(o=>o.kind==='bookmark-add'&&!existing.has(String(o.payload.chapterId)+':'+String(o.payload.verseLabel))).map(o=>({id:'local:'+o.id,chapter_id:String(o.payload.chapterId),verse_label:String(o.payload.verseLabel),verse_order:Number(o.payload.verseOrder),created_at:new Date(o.createdAt).toISOString(),pending:true}));
 return [...added,...kept];
}
export function mergePendingHighlights(server:Highlight[],ops:LibOp[]):Highlight[]{
 const removed=new Set(ops.filter(o=>o.kind==='highlight-remove').map(o=>String(o.payload.id)));
 const byKey=new Map(server.filter(h=>!removed.has(h.id)).map(h=>[h.chapter_id+':'+h.verse_label,h]));
 for(const op of ops.filter(o=>o.kind==='highlight-set')){
  const key=String(op.payload.chapterId)+':'+String(op.payload.verseLabel);
  const current=byKey.get(key);
  byKey.set(key,{id:current?.id||'local:'+op.id,chapter_id:String(op.payload.chapterId),verse_label:String(op.payload.verseLabel),verse_order:Number(op.payload.verseOrder),color:op.payload.color as HighlightColor,created_at:current?.created_at||new Date(op.createdAt).toISOString(),pending:true});
 }
 return [...byKey.values()];
}
export function mergePendingNotes(server:VerseNote[],ops:LibOp[]):VerseNote[]{
 const deleted=new Set(ops.filter(o=>o.kind==='note-delete').map(o=>String(o.payload.id)));
 const updates=new Map(ops.filter(o=>o.kind==='note-update').map(o=>[String(o.payload.id),String(o.payload.body)]));
 const kept=server.filter(n=>!deleted.has(n.id)).map(n=>updates.has(n.id)?{...n,body:updates.get(n.id)!,pending:true}:n);
 const added=ops.filter(o=>o.kind==='note-add'&&!deleted.has('local:'+o.id)).map(o=>({id:'local:'+o.id,chapter_id:String(o.payload.chapterId),verse_label:String(o.payload.verseLabel),verse_order:Number(o.payload.verseOrder),body:updates.get('local:'+o.id)||String(o.payload.body),created_at:new Date(o.createdAt).toISOString(),updated_at:new Date(o.createdAt).toISOString(),pending:true}));
 return [...added,...kept];
}
async function currentUserId():Promise<string|null>{try{const {data}=await client().auth.getSession();return data.session?.user.id||null}catch{return null}}
async function withQueue<T>(userId:string,kind:LibOp['kind'],payload:Record<string,unknown>,fn:()=>Promise<T>,optimistic:T):Promise<T>{
 if(typeof navigator!=='undefined'&&!navigator.onLine){await enqueueLib(userId,kind,payload);return optimistic}
 try{return await fn()}catch(e){if(isNetworkError(e)){await enqueueLib(userId,kind,payload);return optimistic}throw e}
}
async function fetchOrCached<T>(cacheKey:string,fetcher:()=>Promise<T[]>):Promise<T[]>{
 try{const value=await fetcher();await db.cache.put({key:cacheKey,value,updated:Date.now()}).catch(()=>{});return value}
 catch(e){if(isNetworkError(e)){const entry=await db.cache.get(cacheKey);if(entry)return entry.value as T[];return []}throw e}
}
export async function listBookmarks(chapterId?:string):Promise<Bookmark[]>{
 const userId=await currentUserId();
 const server=await fetchOrCached<Bookmark>('lib:bookmarks:'+(userId||'anon'),async()=>{
  const rows=result(await client().from('verse_bookmarks').select('id,chapter_id,verse_label,verse_order,created_at').order('created_at',{ascending:false})) as Bookmark[];
  return rows;
 });
 const merged=userId?mergePendingBookmarks(server,await listLibOps(userId)):server;
 return chapterId?merged.filter(b=>b.chapter_id===chapterId):merged;
}
export async function addBookmark(userId:string,chapterId:string,verseLabel:string,verseOrder:number){
 return withQueue(userId,'bookmark-add',{chapterId,verseLabel,verseOrder},async()=>result(await client().from('verse_bookmarks').insert({user_id:userId,chapter_id:chapterId,verse_label:verseLabel,verse_order:verseOrder}).select('id').single()),{id:'local:pending'});
}
export async function removeBookmark(id:string){
 if(id.startsWith('local:')){await dropLibOp(id.slice(6));return null}
 const userId=await currentUserId();
 if(userId)return withQueue(userId,'bookmark-remove',{id},async()=>result(await client().from('verse_bookmarks').delete().eq('id',id)),null);
 return result(await client().from('verse_bookmarks').delete().eq('id',id));
}
export async function listHighlights(chapterId?:string):Promise<Highlight[]>{
 const userId=await currentUserId();
 const server=await fetchOrCached<Highlight>('lib:highlights:'+(userId||'anon'),async()=>result(await client().from('verse_highlights').select('id,chapter_id,verse_label,verse_order,color,created_at').order('created_at',{ascending:false})) as Highlight[]);
 const merged=userId?mergePendingHighlights(server,await listLibOps(userId)):server;
 return chapterId?merged.filter(h=>h.chapter_id===chapterId):merged;
}
export async function setHighlight(userId:string,chapterId:string,verseLabel:string,verseOrder:number,color:HighlightColor){
 return withQueue(userId,'highlight-set',{chapterId,verseLabel,verseOrder,color},async()=>result(await client().from('verse_highlights').upsert({user_id:userId,chapter_id:chapterId,verse_label:verseLabel,verse_order:verseOrder,color},{onConflict:'user_id,chapter_id,verse_label'}).select('id').single()),{id:'local:pending'});
}
export async function removeHighlight(id:string){
 if(id.startsWith('local:')){await dropLibOp(id.slice(6));return null}
 const userId=await currentUserId();
 if(userId)return withQueue(userId,'highlight-remove',{id},async()=>result(await client().from('verse_highlights').delete().eq('id',id)),null);
 return result(await client().from('verse_highlights').delete().eq('id',id));
}
export async function listNotes(chapterId?:string):Promise<VerseNote[]>{
 const userId=await currentUserId();
 const server=await fetchOrCached<VerseNote>('lib:notes:'+(userId||'anon'),async()=>result(await client().from('verse_notes').select('id,chapter_id,verse_label,verse_order,body,created_at,updated_at').order('created_at',{ascending:false})) as VerseNote[]);
 const merged=userId?mergePendingNotes(server,await listLibOps(userId)):server;
 return chapterId?merged.filter(n=>n.chapter_id===chapterId):merged;
}
export async function addNote(userId:string,chapterId:string,verseLabel:string,verseOrder:number,body:string){
 return withQueue(userId,'note-add',{chapterId,verseLabel,verseOrder,body},async()=>result(await client().from('verse_notes').insert({user_id:userId,chapter_id:chapterId,verse_label:verseLabel,verse_order:verseOrder,body}).select('id').single()),{id:'local:pending'});
}
export async function updateNote(id:string,body:string){
 const userId=await currentUserId();
 if(userId)return withQueue(userId,'note-update',{id,body},async()=>result(await client().from('verse_notes').update({body}).eq('id',id)),null);
 return result(await client().from('verse_notes').update({body}).eq('id',id));
}
export async function deleteNote(id:string){
 if(id.startsWith('local:')){await dropLibOp(id.slice(6));return null}
 const userId=await currentUserId();
 if(userId)return withQueue(userId,'note-delete',{id},async()=>result(await client().from('verse_notes').delete().eq('id',id)),null);
 return result(await client().from('verse_notes').delete().eq('id',id));
}
/* ---- flush queued library operations when back online ---- */
let flushing=false;
export async function flushLibrary(userId:string):Promise<number>{
 if(flushing||(typeof navigator!=='undefined'&&!navigator.onLine))return 0;
 flushing=true;let done=0;
 try{
  const idMap=new Map<string,string>();
  for(const op of await listLibOps(userId)){
   const p={...op.payload};
   if(typeof p.id==='string'&&idMap.has(p.id))p.id=idMap.get(p.id);
   try{
    if(op.kind==='bookmark-add')await result(await client().from('verse_bookmarks').insert({user_id:userId,chapter_id:String(p.chapterId),verse_label:String(p.verseLabel),verse_order:Number(p.verseOrder)}).select('id').single());
    else if(op.kind==='bookmark-remove')await result(await client().from('verse_bookmarks').delete().eq('id',String(p.id)));
    else if(op.kind==='highlight-set')await result(await client().from('verse_highlights').upsert({user_id:userId,chapter_id:String(p.chapterId),verse_label:String(p.verseLabel),verse_order:Number(p.verseOrder),color:p.color as HighlightColor},{onConflict:'user_id,chapter_id,verse_label'}).select('id').single());
    else if(op.kind==='highlight-remove')await result(await client().from('verse_highlights').delete().eq('id',String(p.id)));
    else if(op.kind==='note-add'){const row=await result(await client().from('verse_notes').insert({user_id:userId,chapter_id:String(p.chapterId),verse_label:String(p.verseLabel),verse_order:Number(p.verseOrder),body:String(p.body)}).select('id').single()) as {id:string};idMap.set('local:'+op.id,row.id)}
    else if(op.kind==='note-update')await result(await client().from('verse_notes').update({body:String(p.body)}).eq('id',String(p.id)));
    else if(op.kind==='note-delete')await result(await client().from('verse_notes').delete().eq('id',String(p.id)));
    await dropLibOp(op.id);done++;
   }catch(e){
    if(isNetworkError(e))break;
    await dropLibOp(op.id);
   }
  }
 }finally{flushing=false}
 return done;
}

/* Arabic-aware normalization, mirroring public.normalize_arabic in the
   database: strip diacritics/tatweel, unify alef forms, ta marbuta, and
   alef maksura / hamza carriers, lowercase Latin text. */
export function normalizeArabic(text:string):string{
 return text
  .replace(/[أإآٱ]/g,'ا')
  .replace(/ة/g,'ه')
  .replace(/ى/g,'ي')
  .replace(/ؤ/g,'و')
  .replace(/ئ/g,'ي')
  .replace(/[\u064B-\u0652\u0640]/g,'')
  .replace(/\s+/g,' ')
  .toLowerCase()
  .trim();
}

export type VerseSearchRow={id:string;chapter_id:string;verse_label:string;verse_order:number;body:string;translation_id:string};
export async function searchVerses(query:string,translationId:string,book:string):Promise<VerseSearchRow[]>{
 const{data,error}=await client().rpc('search_verses',{p_query:query,p_translation:translationId,p_book:book||null,p_limit:50});
 if(error)throw new Error(error.message);
 return (data||[]) as VerseSearchRow[];
}

/* Library export/import (V2.2.0): a portable JSON of the user's own
   bookmarks, highlights and notes. */
export type LibraryExport={
 app:'bible-together';
 version:1;
 exported_at:string;
 bookmarks:{chapter_id:string;verse_label:string;verse_order:number}[];
 highlights:{chapter_id:string;verse_label:string;verse_order:number;color:HighlightColor}[];
 notes:{chapter_id:string;verse_label:string;verse_order:number;body:string}[];
};
export function buildLibraryExport(bookmarks:Bookmark[],highlights:Highlight[],notes:VerseNote[],now=new Date()):LibraryExport{
 return {
  app:'bible-together',version:1,exported_at:now.toISOString(),
  bookmarks:bookmarks.map(b=>({chapter_id:b.chapter_id,verse_label:b.verse_label,verse_order:b.verse_order})),
  highlights:highlights.map(h=>({chapter_id:h.chapter_id,verse_label:h.verse_label,verse_order:h.verse_order,color:h.color})),
  notes:notes.map(n=>({chapter_id:n.chapter_id,verse_label:n.verse_label,verse_order:n.verse_order,body:n.body}))
 };
}
const CHAPTER_RE=/^[A-Z0-9]{3}-\d{1,3}$/;
function cleanRef(x:unknown):{chapter_id:string;verse_label:string;verse_order:number}|null{
 if(!x||typeof x!=='object')return null;
 const r=x as Record<string,unknown>;
 if(typeof r.chapter_id!=='string'||!CHAPTER_RE.test(r.chapter_id))return null;
 if(typeof r.verse_label!=='string'||!/^\d{1,3}$/.test(r.verse_label))return null;
 const order=Number(r.verse_order);
 if(!Number.isInteger(order)||order<1||order>300)return null;
 return{chapter_id:r.chapter_id,verse_label:r.verse_label,verse_order:order};
}
export function parseLibraryExport(text:string):LibraryExport|null{
 let raw:unknown;
 try{raw=JSON.parse(text)}catch{return null}
 if(!raw||typeof raw!=='object')return null;
 const r=raw as Record<string,unknown>;
 if(r.app!=='bible-together'||r.version!==1)return null;
 const bookmarks=(Array.isArray(r.bookmarks)?r.bookmarks:[]).map(cleanRef).filter((x):x is NonNullable<typeof x>=>x!==null);
 const highlights=(Array.isArray(r.highlights)?r.highlights:[]).map(x=>{
  const ref=cleanRef(x);if(!ref)return null;
  const color=(x as Record<string,unknown>).color;
  return HIGHLIGHT_COLORS.includes(color as HighlightColor)?{...ref,color:color as HighlightColor}:null;
 }).filter((x):x is NonNullable<typeof x>=>x!==null);
 const notes=(Array.isArray(r.notes)?r.notes:[]).map(x=>{
  const ref=cleanRef(x);if(!ref)return null;
  const body=(x as Record<string,unknown>).body;
  return typeof body==='string'&&body.trim().length>=1&&body.length<=5000?{...ref,body}:null;
 }).filter((x):x is NonNullable<typeof x>=>x!==null);
 return{app:'bible-together',version:1,exported_at:typeof r.exported_at==='string'?r.exported_at:'',bookmarks,highlights,notes};
}
