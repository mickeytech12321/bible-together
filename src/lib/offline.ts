import Dexie,{type Table} from 'dexie';
import {rpc,client,books} from './data';
import {publicBible} from './publicBible';
export type Operation={id:string;userId:string;journeyId:string;chapterId:string;createdAt:number;status:'pending'|'failed';error?:string};
export type LibOpKind='bookmark-add'|'bookmark-remove'|'highlight-set'|'highlight-remove'|'note-add'|'note-update'|'note-delete';
export type LibOp={id:string;userId:string;kind:LibOpKind;payload:Record<string,unknown>;createdAt:number};
export type DownloadMeta={translationId:string;chapters:number;verses:number;complete:boolean;updated:number};
class OfflineDB extends Dexie {
 queue!:Table<Operation,string>; cache!:Table<{key:string;value:unknown;updated:number},string>; libqueue!:Table<LibOp,string>;
 constructor(){super('bible-together-v2');this.version(1).stores({queue:'id,userId,journeyId,status',cache:'key'});this.version(2).stores({queue:'id,userId,journeyId,status',cache:'key',libqueue:'id,userId,kind,createdAt'})}
}
export const db=new OfflineDB();
export async function cached<T>(key:string,fetcher:()=>Promise<T>):Promise<T>{try{if(!navigator.onLine){const entry=await db.cache.get(key);if(entry)return entry.value as T}const value=await fetcher();await db.cache.put({key,value,updated:Date.now()}).catch(()=>{});return value}catch(e){if(!navigator.onLine||e instanceof TypeError||(e instanceof Error&&/fetch|network/i.test(e.message))){const entry=await db.cache.get(key);if(entry)return entry.value as T}throw e}}
export async function enqueue(userId:string,journeyId:string,chapterId:string){const old=await db.queue.where('userId').equals(userId).filter(x=>x.journeyId===journeyId&&x.chapterId===chapterId).first();if(old)return old;const op:Operation={id:crypto.randomUUID(),userId,journeyId,chapterId,createdAt:Date.now(),status:'pending'};await db.queue.add(op);return op}
let running=false;
export async function flush(userId:string){if(running||!navigator.onLine)return;running=true;try{for(const op of await db.queue.where('userId').equals(userId).toArray()){try{const {data}=await client().auth.getSession();if(data.session?.user.id!==userId)return;await rpc('sync_chapter',{p_journey:op.journeyId,p_chapter:op.chapterId,p_operation:op.id,p_expected_user:userId});await db.queue.delete(op.id)}catch(e){await db.queue.update(op.id,{status:'failed',error:e instanceof Error?e.message:String(e)})}}}finally{running=false}}
/* ---- V1.3.0: offline Bible downloads ---- */
export type OfflineVerse={id:string;translation_id:string;chapter_id:string;verse_label:string;verse_order:number;body:string};
export function groupVersesByChapter(rows:OfflineVerse[]):Map<string,OfflineVerse[]>{const map=new Map<string,OfflineVerse[]>();for(const row of rows){const list=map.get(row.chapter_id)||[];list.push(row);map.set(row.chapter_id,list)}for(const list of map.values())list.sort((a,b)=>a.verse_order-b.verse_order);return map}
export function mergeChapterVerses(existing:OfflineVerse[],incoming:OfflineVerse[],translationId:string):OfflineVerse[]{return [...existing.filter(v=>v.translation_id!==translationId),...incoming].sort((a,b)=>a.verse_order-b.verse_order)}
export function chapterCacheKey(chapterId:string){return 'chapter-verses-v2:'+chapterId}
async function putChapterVerses(chapterId:string,verses:OfflineVerse[]){await db.cache.put({key:chapterCacheKey(chapterId),value:verses,updated:Date.now()})}
async function getChapterVerses(chapterId:string):Promise<OfflineVerse[]>{const entry=await db.cache.get(chapterCacheKey(chapterId));return (entry?.value as OfflineVerse[]|undefined)||[]}
export async function getDownloadMeta(translationId:string):Promise<DownloadMeta|null>{const entry=await db.cache.get('download:'+translationId);return (entry?.value as DownloadMeta|undefined)||null}
export async function downloadTranslation(translationId:string,onProgress?:(done:number,total:number)=>void):Promise<DownloadMeta>{
 await cached('editions',()=>publicBible('bible_translations',{select:'*',order:'name.asc'}));
 const catalog=await cached('catalog',books);
 const totalChapters=catalog.reduce((sum,b)=>sum+b.chapter_count,0);
 const pageSize=1000;let offset=0;let verses=0;const chaptersDone=new Set<string>();
 for(;;){
  const rows=await publicBible<OfflineVerse[]>('bible_verses',{select:'id,translation_id,chapter_id,verse_label,verse_order,body',translation_id:'eq.'+translationId,order:'chapter_id.asc,verse_order.asc',limit:String(pageSize),offset:String(offset)});
  if(!rows.length)break;
  verses+=rows.length;
  for(const [chapterId,group] of groupVersesByChapter(rows)){
   const existing=await getChapterVerses(chapterId);
   await putChapterVerses(chapterId,mergeChapterVerses(existing,group,translationId));
   chaptersDone.add(chapterId);
  }
  onProgress?.(chaptersDone.size,totalChapters);
  if(rows.length<pageSize)break;
  offset+=pageSize;
 }
 const meta:DownloadMeta={translationId,chapters:chaptersDone.size,verses,complete:true,updated:Date.now()};
 await db.cache.put({key:'download:'+translationId,value:meta,updated:Date.now()});
 return meta;
}
export async function deleteDownload(translationId:string):Promise<void>{
 const entries=await db.cache.where('key').startsWith('chapter-verses-v2:').toArray();
 for(const entry of entries){
  const verses=(entry.value as OfflineVerse[]).filter(v=>v.translation_id!==translationId);
  if(verses.length)await db.cache.put({key:entry.key,value:verses,updated:Date.now()});else await db.cache.delete(entry.key);
 }
 await db.cache.delete('download:'+translationId);
}
export async function cachedChapterCount():Promise<number>{return db.cache.where('key').startsWith('chapter-verses-v2:').count()}
/* ---- V1.3.0: personal-library offline queue ---- */
export function isNetworkError(error:unknown):boolean{
 if(typeof navigator!=='undefined'&&!navigator.onLine)return true;
 if(error instanceof TypeError)return true;
 const message=(error instanceof Error?error.message:String(error??'')).toLowerCase();
 return message.includes('failed to fetch')||message.includes('network')||message.includes('load failed')||message.includes('fetch');
}
export async function enqueueLib(userId:string,kind:LibOpKind,payload:Record<string,unknown>):Promise<LibOp>{
 const op:LibOp={id:crypto.randomUUID(),userId,kind,payload,createdAt:Date.now()};
 await db.libqueue.add(op);return op;
}
export async function listLibOps(userId:string):Promise<LibOp[]>{return db.libqueue.where('userId').equals(userId).sortBy('createdAt')}
export async function dropLibOp(id:string){await db.libqueue.delete(id)}
export async function pendingLibCount(userId:string):Promise<number>{return db.libqueue.where('userId').equals(userId).count()}
