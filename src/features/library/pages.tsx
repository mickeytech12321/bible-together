import {useMemo,useState} from 'react';
import {Link,useSearchParams} from 'react-router-dom';
import {useQuery,useQueryClient} from '@tanstack/react-query';
import {Bookmark,Download,Highlighter,NotebookPen,Search,Trash2,Upload} from 'lucide-react';
import {useAuth} from '../auth/context';
import {useBooks} from '../journeys/pages';
import {publicBible} from '../../lib/publicBible';
import {useText} from '../../lib/preferences';
import {ButtonLink,Card,Empty,ErrorNotice,Field,Form,Loading,Page} from '../../components/ui';
import {addBookmark,addNote,buildLibraryExport,isLibraryUnavailable,listBookmarks,listHighlights,listNotes,normalizeArabic,parseLibraryExport,referenceLabel,removeBookmark,removeHighlight,deleteNote,searchVerses,setHighlight,updateNote,type VerseNote} from '../../lib/library';
import type {Edition,Verse} from '../bible/editionSelection';

type VerseText=Verse&{chapter_id:string};
function useVerseTexts(chapterIds:string[],lang:'en'|'ar'){
 const key=chapterIds.slice().sort().join(',');
 return useQuery({queryKey:['library-verse-texts',key,lang],enabled:chapterIds.length>0,queryFn:async()=>{
  const editions=await publicBible<Edition[]>('bible_translations',{select:'*',order:'name.asc'});
  const edition=editions.find(e=>e.id===(lang==='en'?'eng-webbe':'arb-vd'))||editions.find(e=>e.language===lang);
  if(!edition)return new Map<string,string>();
  const rows=await publicBible<VerseText[]>('bible_verses',{select:'id,chapter_id,verse_label,verse_order,body,translation_id',translation_id:'eq.'+edition.id,chapter_id:'in.('+chapterIds.join(',')+')',order:'chapter_id.asc,verse_order.asc'});
  return new Map(rows.map(r=>[r.chapter_id+'|'+r.verse_label,r.body]));
 }});
}
function LibraryUnavailable(){const{t}=useText();return <Card><h2>{t('Your library is being set up','مكتبتك قيد الإعداد')}</h2><p>{t('Bookmarks, highlights and notes will appear here once the library update finishes rolling out.','ستظهر الإشارات والتمييزات والملاحظات هنا فور اكتمال تحديث المكتبة.')}</p></Card>}
export function PersonalLibraryPage(){
 const{t,lang}=useText(),{session}=useAuth(),books=useBooks(),qc=useQueryClient(),[tab,setTab]=useState<'bookmarks'|'highlights'|'notes'>('bookmarks'),[editing,setEditing]=useState<VerseNote|null>(null),[error,setError]=useState('');
 const bookmarks=useQuery({queryKey:['bookmarks',session?.user.id],enabled:!!session,queryFn:()=>listBookmarks()});
 const highlights=useQuery({queryKey:['highlights',session?.user.id],enabled:!!session,queryFn:()=>listHighlights()});
 const notes=useQuery({queryKey:['notes',session?.user.id],enabled:!!session,queryFn:()=>listNotes()});
 const chapterIds=useMemo(()=>[...new Set([...(bookmarks.data||[]),...(highlights.data||[]),...(notes.data||[])].map(x=>x.chapter_id))],[bookmarks.data,highlights.data,notes.data]);
 const texts=useVerseTexts(chapterIds,lang);
 const bookName=(chapterId:string)=>books.data?.find(b=>b.id===chapterId.split('-')[0])?.[lang];
 const verseText=(chapterId:string,label:string)=>texts.data?.get(chapterId+'|'+label)||'';
 async function run(fn:()=>Promise<unknown>):Promise<boolean>{setError('');try{await fn();await qc.invalidateQueries({queryKey:['bookmarks']});await qc.invalidateQueries({queryKey:['highlights']});await qc.invalidateQueries({queryKey:['notes']});return true}catch(e){setError(e instanceof Error?e.message:String(e));return false}}
 const[notice,setNotice]=useState('');
 function exportLibrary(){
   if(bookmarks.isPending||highlights.isPending||notes.isPending){setError(t('Your library is still loading. Try exporting again in a moment.','مكتبتك ما زالت تُحمَّل. حاول التصدير مرة أخرى بعد لحظة.'));return}
  const data=buildLibraryExport(bookmarks.data||[],highlights.data||[],notes.data||[]);
  const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');a.href=url;a.download='bible-together-library.json';a.click();
  URL.revokeObjectURL(url);
 }
 async function importLibrary(file:File){
  const parsed=parseLibraryExport(await file.text());
  if(!parsed){setError(t('That file is not a Bible Together library export.','هذا الملف ليس تصديرًا لمكتبة Bible Together.'));return}
  const haveB=new Set((bookmarks.data||[]).map(b=>b.chapter_id+'|'+b.verse_label));
  const haveH=new Set((highlights.data||[]).map(h=>h.chapter_id+'|'+h.verse_label));
  const haveN=new Set((notes.data||[]).map(n=>n.chapter_id+'|'+n.verse_label+'|'+n.body));
  let added=0;
  setNotice('');
  const ok=await run(async()=>{
   for(const b of parsed.bookmarks){if(!haveB.has(b.chapter_id+'|'+b.verse_label)){await addBookmark(session!.user.id,b.chapter_id,b.verse_label,b.verse_order);added++}}
   for(const h of parsed.highlights){if(!haveH.has(h.chapter_id+'|'+h.verse_label)){await setHighlight(session!.user.id,h.chapter_id,h.verse_label,h.verse_order,h.color);added++}}
   for(const n of parsed.notes){if(!haveN.has(n.chapter_id+'|'+n.verse_label+'|'+n.body)){await addNote(session!.user.id,n.chapter_id,n.verse_label,n.verse_order,n.body);added++}}
  });
  if(ok)setNotice(t('Imported '+added+' items.','تم استيراد '+added+' عنصرًا.'));
 }
 const loadError=bookmarks.error||highlights.error||notes.error;
 if(loadError&&isLibraryUnavailable(loadError))return <Page title={t('My library','مكتبتي')}><LibraryUnavailable/></Page>;
 const pending=bookmarks.isPending||highlights.isPending||notes.isPending;
 return <Page title={t('My library','مكتبتي')} description={t('Your bookmarks, highlights and private notes.','إشاراتك وتمييزاتك وملاحظاتك الخاصة.')} action={<><ButtonLink to="/search" secondary>{t('Search','البحث')}</ButtonLink><button className="outline-btn" disabled={pending} onClick={exportLibrary}><Download size={15}/> {t('Export','تصدير')}</button><label className="outline-btn" style={{cursor:'pointer'}}><Upload size={15}/> {t('Import','استيراد')}<input type="file" accept="application/json" hidden onChange={e=>{const f=e.target.files?.[0];if(f)void importLibrary(f);e.target.value=''}}/></label></>}>
 <div className="segmented" role="tablist">
  <button className={tab==='bookmarks'?'chosen':''} onClick={()=>setTab('bookmarks')}><Bookmark size={15}/> {t('Bookmarks','الإشارات')} ({bookmarks.data?.length??0})</button>
  <button className={tab==='highlights'?'chosen':''} onClick={()=>setTab('highlights')}><Highlighter size={15}/> {t('Highlights','التمييزات')} ({highlights.data?.length??0})</button>
  <button className={tab==='notes'?'chosen':''} onClick={()=>setTab('notes')}><NotebookPen size={15}/> {t('Notes','الملاحظات')} ({notes.data?.length??0})</button>
 </div>
 <ErrorNotice error={error||loadError}/>
 {notice&&<p className="notice">{notice}</p>}
 {pending?<Loading/>:tab==='bookmarks'?(bookmarks.data?.length?<div className="stack">{bookmarks.data.map(b=><Card key={b.id}><Link className="text-link" to={'/read/'+b.chapter_id}>{referenceLabel(b.chapter_id,b.verse_label,bookName(b.chapter_id))}</Link>{b.pending&&<span className="tag">{t('Waiting to sync','بانتظار المزامنة')}</span>}<p className="reflection-body">{verseText(b.chapter_id,b.verse_label)}</p><button className="danger" onClick={()=>void run(()=>removeBookmark(b.id))}><Trash2 size={15}/> {t('Remove','إزالة')}</button></Card>)}</div>:<Empty>{t('No bookmarks yet. Tap a verse in the reader to bookmark it.','لا توجد إشارات بعد. اضغط على آية في القارئ لإضافتها.')}</Empty>)
 :tab==='highlights'?(highlights.data?.length?<div className="stack">{highlights.data.map(h=><Card key={h.id}><Link className="text-link" to={'/read/'+h.chapter_id}>{referenceLabel(h.chapter_id,h.verse_label,bookName(h.chapter_id))}</Link>{h.pending&&<span className="tag">{t('Waiting to sync','بانتظار المزامنة')}</span>}<p className={'reflection-body hl-'+h.color}>{verseText(h.chapter_id,h.verse_label)}</p><button className="danger" onClick={()=>void run(()=>removeHighlight(h.id))}><Trash2 size={15}/> {t('Remove','إزالة')}</button></Card>)}</div>:<Empty>{t('No highlights yet. Select verses in the reader to highlight them.','لا توجد تمييزات بعد. حدّد آيات في القارئ لتمييزها.')}</Empty>)
 :(notes.data?.length?<div className="stack">{notes.data.map(n=><Card key={n.id}><Link className="text-link" to={'/read/'+n.chapter_id+'?verse='+encodeURIComponent(n.verse_label)}>{referenceLabel(n.chapter_id,n.verse_label,bookName(n.chapter_id))}</Link>{n.pending&&<span className="tag">{t('Waiting to sync','بانتظار المزامنة')}</span>}<p className="reflection-body">{verseText(n.chapter_id,n.verse_label)}</p>{editing?.id===n.id?<Form label={t('Save note','حفظ الملاحظة')} onSubmit={async f=>{await run(()=>updateNote(n.id,String(f.get('body'))));setEditing(null)}}><Field label={t('Your note','ملاحظتك')}><textarea name="body" required maxLength={5000} rows={4} defaultValue={n.body}/></Field></Form>:<><p>{n.body}</p><div className="actions"><button className="outline-btn" onClick={()=>setEditing(n)}>{t('Edit','تعديل')}</button><button className="danger" onClick={()=>void run(()=>deleteNote(n.id))}><Trash2 size={15}/> {t('Delete','حذف')}</button></div></>}</Card>)}</div>:<Empty>{t('No notes yet. Select a verse in the reader to write one.','لا توجد ملاحظات بعد. حدّد آية في القارئ لكتابة ملاحظة.')}</Empty>)}
 </Page>;
}
function wordMatch(body:string,query:string){
 const q=normalizeArabic(query).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 if(q.length<2)return true;
 return new RegExp('(?<![\\p{L}\\p{N}])'+q+'(?![\\p{L}\\p{N}])','iu').test(normalizeArabic(body));
}
function HighlightedBody({body,query}:{body:string;query:string}){
 const q=query.trim().replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 if(q.length<2)return <>{body}</>;
 const parts=body.split(new RegExp('('+q+')','gi'));
 return <>{parts.map((part,i)=>i%2?<mark key={i}>{part}</mark>:part)}</>;
}
export function SearchPage(){
 const{t,lang}=useText(),{session}=useAuth(),books=useBooks(),[params,setParams]=useSearchParams(),[query,setQuery]=useState(params.get('q')||''),[book,setBook]=useState(params.get('book')||''),[editionId,setEditionId]=useState('');
 const editions=useQuery({queryKey:['editions'],queryFn:()=>publicBible<Edition[]>('bible_translations',{select:'*',order:'name.asc'})});
 const edition=editions.data?.find(e=>e.id===editionId)||editions.data?.find(e=>e.id===(lang==='en'?'eng-webbe':'arb-vd'))||editions.data?.find(e=>e.language===lang);
 const submitted=(params.get('q')||'').trim();
 const results=useQuery({queryKey:['verse-search',submitted,book,edition?.id],enabled:submitted.length>=2&&!!edition,queryFn:async()=>{
  try{const rows=(await searchVerses(submitted,edition!.id,book)).filter(v=>wordMatch(v.body,submitted));if(rows.length)return rows;throw new Error('empty')}
  catch{
   const filters:Record<string,string>={select:'id,chapter_id,verse_label,verse_order,body,translation_id',translation_id:'eq.'+edition!.id,body_norm:'ilike.*'+normalizeArabic(submitted).replace(/[%_\\]/g,'\\$&')+'*',order:'chapter_id.asc,verse_order.asc',limit:'200'};
   if(book)filters.chapter_id='like.'+book+'-*';
   return (await publicBible<VerseText[]>('bible_verses',filters)).filter(v=>wordMatch(v.body,submitted)).slice(0,50);
  }
 }});
 const notes=useQuery({queryKey:['notes',session?.user.id],enabled:!!session&&submitted.length>=2,queryFn:()=>listNotes()});
 const personalNotes=(notes.data||[]).filter(n=>normalizeArabic(n.body).includes(normalizeArabic(submitted)));
 const bookName=(chapterId:string)=>books.data?.find(b=>b.id===chapterId.split('-')[0])?.[lang];
 return <Page title={t('Search','البحث')} description={t('Search the Bible text and your own notes.','ابحث في نص الكتاب المقدس وملاحظاتك الخاصة.')}>
 <form className="stack form" onSubmit={e=>{e.preventDefault();setParams(book?{q:query.trim(),book}:{q:query.trim()})}}>
  <div className="filter-bar"><div className="search"><Search size={18}/><input placeholder={t('Search words or phrases','ابحث عن كلمات أو عبارات')} value={query} onChange={e=>setQuery(e.target.value)} aria-label={t('Search the Bible','البحث في الكتاب المقدس')}/></div>
  <select value={book} onChange={e=>setBook(e.target.value)} aria-label={t('Book','السفر')}><option value="">{t('All books','كل الأسفار')}</option>{books.data?.map(b=><option key={b.id} value={b.id}>{b[lang]}</option>)}</select>
  <select value={edition?.id||''} onChange={e=>setEditionId(e.target.value)} aria-label={t('Translation','الترجمة')}>{editions.data?.map(e=><option key={e.id} value={e.id}>{e.language==='ar'?'العربية · ':'English · '}{e.name}</option>)}</select>
  <button className="primary-btn" type="submit">{t('Search','البحث')}</button></div>
 </form>
 <ErrorNotice error={results.error||editions.error}/>
 {submitted.length>=2&&(results.isPending?<Loading/>:results.data?.length?<><p className="notice">{results.data.length>=50?t('50 results shown — there may be more. Add more words or choose a book to narrow the search.','تم عرض 50 نتيجة — قد توجد نتائج أخرى. أضف كلمات أكثر أو اختر سفرًا لتضييق البحث.'):t(results.data.length+' result(s)','عدد النتائج: '+results.data.length)}</p><div className="stack">{results.data.map(v=><Card key={v.id}><Link className="text-link" to={'/read/'+v.chapter_id+'?verse='+encodeURIComponent(v.verse_label)}>{referenceLabel(v.chapter_id,v.verse_label,bookName(v.chapter_id))}</Link><p className="reflection-body"><HighlightedBody body={v.body} query={submitted}/></p></Card>)}</div></>:<Empty>{t('No verses matched your search.','لا توجد آيات مطابقة لبحثك.')}</Empty>)}
 {session&&submitted.length>=2&&personalNotes.length>0&&<><h2>{t('In your notes','في ملاحظاتك')}</h2><div className="stack">{personalNotes.map(n=><Card key={n.id}><Link className="text-link" to={'/read/'+n.chapter_id+'?verse='+encodeURIComponent(n.verse_label)}>{referenceLabel(n.chapter_id,n.verse_label,bookName(n.chapter_id))}</Link>{n.pending&&<span className="tag">{t('Waiting to sync','بانتظار المزامنة')}</span>}<p>{n.body}</p></Card>)}</div></>}
 </Page>;
}
