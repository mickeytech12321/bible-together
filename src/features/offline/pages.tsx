import {useEffect,useState} from 'react';
import {useQuery,useQueryClient} from '@tanstack/react-query';
import {Download,Trash2,Wifi,WifiOff,CheckCircle2} from 'lucide-react';
import {publicBible} from '../../lib/publicBible';
import {cached,cachedChapterCount,deleteDownload,downloadTranslation,getDownloadMeta,type DownloadMeta} from '../../lib/offline';
import {useText} from '../../lib/preferences';
import {ButtonLink,Card,ErrorNotice,Loading,Page} from '../../components/ui';
import type {Edition} from '../bible/editionSelection';
import {useAuth} from '../auth/context';
import {pendingLibCount} from '../../lib/offline';

function useOnline(){const [online,setOnline]=useState(typeof navigator==='undefined'?true:navigator.onLine);useEffect(()=>{const on=()=>setOnline(true),off=()=>setOnline(false);window.addEventListener('online',on);window.addEventListener('offline',off);return()=>{window.removeEventListener('online',on);window.removeEventListener('offline',off)}},[]);return online}

export function OfflinePage(){
 const {t}=useText(),qc=useQueryClient(),online=useOnline(),{session}=useAuth();
 const [busy,setBusy]=useState(''),[progress,setProgress]=useState<Record<string,{done:number;total:number}>>({}),[error,setError]=useState('');
 const editions=useQuery({queryKey:['editions'],queryFn:()=>cached('editions',()=>publicBible<Edition[]>('bible_translations',{select:'*',order:'name.asc'})),networkMode:'always'});
 const metas=useQuery({queryKey:['download-metas',(editions.data||[]).map(e=>e.id).join(',')],enabled:!!editions.data,queryFn:async()=>{const out:Record<string,DownloadMeta|null>={};for(const e of editions.data||[])out[e.id]=await getDownloadMeta(e.id);return out}});
 const chapters=useQuery({queryKey:['cached-chapters'],queryFn:cachedChapterCount});
 const pending=useQuery({queryKey:['pending-lib',session?.user.id],enabled:!!session,queryFn:()=>pendingLibCount(session!.user.id)});
 const [storage,setStorage]=useState('');
 useEffect(()=>{navigator.storage?.estimate?.().then(e=>{if(e.usage)setStorage((e.usage/1024/1024).toFixed(1)+' MB')}).catch(()=>{})},[metas.data]);
 async function download(id:string){setBusy(id);setError('');try{await downloadTranslation(id,(done,total)=>setProgress(p=>({...p,[id]:{done,total}})));await qc.invalidateQueries({queryKey:['download-metas']});await qc.invalidateQueries({queryKey:['cached-chapters']})}catch(e){setError(e instanceof Error?e.message:String(e))}finally{setBusy('')}}
 async function remove(id:string){setBusy(id);try{await deleteDownload(id);await qc.invalidateQueries({queryKey:['download-metas']});await qc.invalidateQueries({queryKey:['cached-chapters']})}finally{setBusy('')}}
 return <Page title={t('Offline Bible','الكتاب المقدس دون اتصال')} description={t('Download a translation once and read every chapter without a connection. Bookmarks, highlights and notes made offline sync when you reconnect.','نزّل ترجمة مرة واحدة واقرأ كل الإصحاحات دون اتصال. الإشارات والتمييزات والملاحظات التي تنشئها دون اتصال تتم مزامنتها عند عودة الاتصال.')}>
 <Card className="stack">
  <p className="notice">{online?<><Wifi size={15}/> {t('You are online.','أنت متصل الآن.')}</>:<><WifiOff size={15}/> {t('You are offline. Downloaded chapters remain available in the reader.','أنت غير متصل. الإصحاحات المنزّلة متاحة في القارئ.')}</>}</p>
  <p>{t('Chapters saved on this device','إصحاحات محفوظة على هذا الجهاز')}: <strong>{chapters.data??'…'}</strong>{storage?' · '+storage:''}</p>
  {session&&<p>{t('Library changes waiting to sync','تغييرات مكتبة بانتظار المزامنة')}: <strong>{pending.data??0}</strong></p>}
  <ErrorNotice error={error||editions.error}/>
  {editions.isPending?<Loading/>:(editions.data||[]).map(e=>{const meta=metas.data?.[e.id];const p=progress[e.id];const pct=p&&p.total?Math.round(p.done/p.total*100):meta?.complete?100:0;return <div key={e.id} className="list-row">
   <div className="grow"><strong>{e.name}</strong><br/><small>{meta?.complete?<><CheckCircle2 size={13}/> {t('Downloaded','تم التنزيل')} · {meta.chapters} {t('chapters','إصحاحًا')} · {meta.verses} {t('verses','آية')}</>:t('Not downloaded yet','لم يتم التنزيل بعد')}</small>
   {(busy===e.id||meta?.complete)&&<div className="meter" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><span style={{width:pct+'%'}}/></div>}
   </div>
   <button className="outline-btn" disabled={busy===e.id||!online} onClick={()=>void download(e.id)}><Download size={15}/> {busy===e.id?t('Downloading…','جاري التنزيل…')+' '+pct+'%':meta?.complete?t('Update','تحديث'):t('Download','تنزيل')}</button>
   {meta&&<button className="outline-btn" disabled={busy===e.id} onClick={()=>void remove(e.id)}><Trash2 size={15}/> {t('Remove','حذف')}</button>}
  </div>})}
  <ButtonLink secondary to="/bible">{t('Open the Bible library','افتح مكتبة الكتاب')}</ButtonLink>
 </Card>
 </Page>;
}
