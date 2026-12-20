import {client,result} from './data';
export type HighlightColor='yellow'|'green'|'blue'|'pink'|'purple';
export const HIGHLIGHT_COLORS:HighlightColor[]=['yellow','green','blue','pink','purple'];
export type Bookmark={id:string;chapter_id:string;verse_label:string;verse_order:number;created_at:string};
export type Highlight={id:string;chapter_id:string;verse_label:string;verse_order:number;color:HighlightColor;created_at:string};
export type VerseNote={id:string;chapter_id:string;verse_label:string;verse_order:number;body:string;created_at:string;updated_at:string};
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
export async function listBookmarks(chapterId?:string):Promise<Bookmark[]>{
 let q=client().from('verse_bookmarks').select('id,chapter_id,verse_label,verse_order,created_at').order('created_at',{ascending:false});
 if(chapterId)q=q.eq('chapter_id',chapterId);
 return result(await q) as Bookmark[];
}
export async function addBookmark(userId:string,chapterId:string,verseLabel:string,verseOrder:number){
 return result(await client().from('verse_bookmarks').insert({user_id:userId,chapter_id:chapterId,verse_label:verseLabel,verse_order:verseOrder}).select('id').single());
}
export async function removeBookmark(id:string){
 return result(await client().from('verse_bookmarks').delete().eq('id',id));
}
export async function listHighlights(chapterId?:string):Promise<Highlight[]>{
 let q=client().from('verse_highlights').select('id,chapter_id,verse_label,verse_order,color,created_at').order('created_at',{ascending:false});
 if(chapterId)q=q.eq('chapter_id',chapterId);
 return result(await q) as Highlight[];
}
export async function setHighlight(userId:string,chapterId:string,verseLabel:string,verseOrder:number,color:HighlightColor){
 return result(await client().from('verse_highlights').upsert({user_id:userId,chapter_id:chapterId,verse_label:verseLabel,verse_order:verseOrder,color},{onConflict:'user_id,chapter_id,verse_label'}).select('id').single());
}
export async function removeHighlight(id:string){
 return result(await client().from('verse_highlights').delete().eq('id',id));
}
export async function listNotes(chapterId?:string):Promise<VerseNote[]>{
 let q=client().from('verse_notes').select('id,chapter_id,verse_label,verse_order,body,created_at,updated_at').order('created_at',{ascending:false});
 if(chapterId)q=q.eq('chapter_id',chapterId);
 return result(await q) as VerseNote[];
}
export async function addNote(userId:string,chapterId:string,verseLabel:string,verseOrder:number,body:string){
 return result(await client().from('verse_notes').insert({user_id:userId,chapter_id:chapterId,verse_label:verseLabel,verse_order:verseOrder,body}).select('id').single());
}
export async function updateNote(id:string,body:string){
 return result(await client().from('verse_notes').update({body}).eq('id',id));
}
export async function deleteNote(id:string){
 return result(await client().from('verse_notes').delete().eq('id',id));
}
