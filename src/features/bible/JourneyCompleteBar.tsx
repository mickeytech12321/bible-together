import {useState} from 'react';
import {Link} from 'react-router-dom';
import {useQuery,useQueryClient} from '@tanstack/react-query';
import {CheckCircle2} from 'lucide-react';
import {client,result} from '../../lib/data';
import {db,enqueue,flush} from '../../lib/offline';
import {useText} from '../../lib/preferences';
import {useAuth} from '../auth/context';

/* Shown only when the reader arrived from a journey (?journey=<id>).
   Normal chapter visits never render this and never record progress. */
export function JourneyCompleteBar({journeyId,chapterId}:{journeyId:string;chapterId:string}){
 const {t}=useText(),{session}=useAuth(),qc=useQueryClient();
 const uid=session?.user.id||'';
 const [busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[error,setError]=useState('');
 const q=useQuery({queryKey:['journey-chapter',uid,journeyId,chapterId],enabled:!!uid,networkMode:'always',queryFn:async()=>{
  const [journey,member,planChapter,progress]=await Promise.all([
   client().from('group_journeys').select('id,title,status').eq('id',journeyId).maybeSingle(),
   client().from('journey_members').select('user_id').eq('journey_id',journeyId).eq('user_id',uid).maybeSingle(),
   client().from('journey_plan_chapters').select('chapter_id').eq('journey_id',journeyId).eq('chapter_id',chapterId).maybeSingle(),
   client().from('chapter_progress').select('chapter_id,completed_at').eq('journey_id',journeyId).eq('user_id',uid).eq('chapter_id',chapterId).maybeSingle(),
  ]);
  return {journey:result(journey) as {id:string;title:string;status:string}|null,
          member:!!result(member),inPlan:!!result(planChapter),
          completed:!!result(progress)};
 }});
 if(!session)return <p className="journey-complete-bar">{t('Sign in to record this chapter in your journey.','سجّل الدخول لتسجيل هذا الإصحاح في رحلتك.')} <Link className="text-link" to={'/auth/login?next='+encodeURIComponent('/read/'+chapterId+'?journey='+journeyId)}>{t('Sign in','تسجيل الدخول')}</Link></p>;
 if(q.isPending||!q.data)return null;
 const {journey,member,inPlan,completed}=q.data;
 if(!journey||!member)return <p className="journey-complete-bar">{t('This journey link is not one of your journeys, so nothing will be recorded here.','رابط الرحلة هذا ليس من رحلاتك، فلن يُسجَّل شيء هنا.')}</p>;
 if(!inPlan)return <p className="journey-complete-bar">{t('This chapter is not part of','هذا الإصحاح ليس ضمن')} {journey.title}. <Link className="text-link" to={'/journeys/'+journeyId}>{t('Back to journey','العودة للرحلة')}</Link></p>;
 async function mark(){
  setBusy(true);setError('');
  try{
   const op=await enqueue(uid,journeyId,chapterId);
   await flush(uid);
   const stillQueued=await db.queue.get(op.id);
   setNotice(stillQueued?t('Saved on this device — it will sync when you are back online.','تم الحفظ على هذا الجهاز — ستتم المزامنة عند عودة الاتصال.'):t('Recorded in your journey. Well done.','تم التسجيل في رحلتك. أحسنت.'));
   await qc.invalidateQueries({queryKey:['journey']});
   await q.refetch();
  }catch(e){setError(e instanceof Error?e.message:String(e))}
  setBusy(false);
 }
 return <div className="journey-complete-bar" role="status">
  <strong>{journey.title}</strong>{' · '}
  {completed?<><CheckCircle2 size={15}/> {t('Already recorded as complete.','مسجل كمكتمل بالفعل.')}</>
   :<button className="primary-btn" disabled={busy} onClick={()=>void mark()}>{t('Mark complete','أكملت القراءة')}</button>}
  {' '}<Link className="text-link" to={'/journeys/'+journeyId}>{t('Back to journey','العودة للرحلة')}</Link>
  {notice&&<p>{notice}</p>}{error&&<p>{error}</p>}
 </div>;
}
