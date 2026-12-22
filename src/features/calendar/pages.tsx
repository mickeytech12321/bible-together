import {useMemo,useState} from 'react';
import {Link} from 'react-router-dom';
import {BookOpen,CalendarDays,ChevronLeft,ChevronRight,ExternalLink,Sparkles} from 'lucide-react';
import {COPTIC_MONTHS_AR,COPTIC_MONTHS_EN,FAST_LABELS,dayInfo,formatCoptic,stTaklaKatamerosUrl,upcomingFasts,upcomingFeasts} from '../../lib/coptic';
import {synaxariumCoverage,synaxariumFor} from '../../lib/synaxarium';
import {FAST_GUIDANCE,FAST_GUIDANCE_NOTE,dailyReadings,type ReadingRef} from '../../lib/readings';
import {useText} from '../../lib/preferences';
import {ButtonLink,Card,Empty,Page} from '../../components/ui';

function sameDay(a:Date,b:Date){return a.getFullYear()===b.getFullYear()&&a.getMonth()===b.getMonth()&&a.getDate()===b.getDate()}
function addDays(date:Date,n:number){const d=new Date(date);d.setDate(d.getDate()+n);return d}

export function CalendarPage(){
 const {t,lang}=useText();
 const today=useMemo(()=>{const d=new Date();d.setHours(0,0,0,0);return d},[]);
 const [selected,setSelected]=useState<Date>(today);
 const [viewYear,setViewYear]=useState(today.getFullYear()),[viewMonth,setViewMonth]=useState(today.getMonth());
 const info=dayInfo(selected);
 const entries=synaxariumFor(info.coptic.month,info.coptic.day);
 const upcoming=useMemo(()=>upcomingFeasts(today,75),[today]);
 const upcomingFastPeriods=useMemo(()=>upcomingFasts(today,120),[today]);
 const coverage=useMemo(()=>synaxariumCoverage(),[]);
 const fmtDay=(date:Date)=>new Intl.DateTimeFormat(lang==='ar'?'ar-EG':'en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric'}).format(date);
 const firstOfMonth=new Date(viewYear,viewMonth,1);
 const startOffset=firstOfMonth.getDay();
 const daysInMonth=new Date(viewYear,viewMonth+1,0).getDate();
 const cells:(Date|null)[]=[...Array.from({length:startOffset},()=>null),...Array.from({length:daysInMonth},(_,i)=>new Date(viewYear,viewMonth,i+1))];
 const monthName=new Intl.DateTimeFormat(lang==='ar'?'ar-EG':'en-GB',{month:'long',year:'numeric'}).format(firstOfMonth);
 const weekdayNames=lang==='ar'?['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت']:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
 function moveMonth(delta:number){const d=new Date(viewYear,viewMonth+delta,1);setViewYear(d.getFullYear());setViewMonth(d.getMonth())}
 function pick(date:Date){setSelected(date);setViewYear(date.getFullYear());setViewMonth(date.getMonth())}
 const gregLabel=new Intl.DateTimeFormat(lang==='ar'?'ar-EG':'en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(selected);
 return <Page title={t('Coptic calendar','التقويم القبطي')} description={t('Feasts, fasts, Synaxarium commemorations and daily readings','الأعياد والأصوام وتذكارات السنكسار وقراءات اليوم')}>
 <Card className="stack">
  <div className="section-head"><h2><CalendarDays size={19}/> {t('Today','اليوم')}</h2><button className="outline-btn" onClick={()=>pick(today)}>{t('Go to today','اذهب إلى اليوم')}</button></div>
  <p className="today-coptic"><strong>{formatCoptic(dayInfo(today).coptic,lang)}</strong> · {new Intl.DateTimeFormat(lang==='ar'?'ar-EG':'en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(today)}</p>
  {dayInfo(today).feasts.map(f=><p key={f.id} className="notice feast-note"><Sparkles size={15}/> {lang==='ar'?f.ar:f.en}</p>)}
  {dayInfo(today).fast&&<p className="notice">{t('Fasting today','صوم اليوم')}: {lang==='ar'?FAST_LABELS[dayInfo(today).fast!].ar:FAST_LABELS[dayInfo(today).fast!].en}</p>}
 </Card>
 <Card className="stack">
  <div className="section-head"><button className="icon-btn" aria-label={t('Previous month','الشهر السابق')} onClick={()=>moveMonth(-1)}><ChevronLeft size={18}/></button><h2>{monthName}</h2><button className="icon-btn" aria-label={t('Next month','الشهر التالي')} onClick={()=>moveMonth(1)}><ChevronRight size={18}/></button></div>
  <div className="calendar-grid" role="grid">
   {weekdayNames.map(d=><span key={d} className="calendar-weekday">{d}</span>)}
   {cells.map((date,i)=>{if(!date)return <span key={'x'+i}/>;const di=dayInfo(date);const isToday=sameDay(date,today),isSel=sameDay(date,selected);return <button key={date.toISOString()} className={'calendar-day'+(isSel?' selected':'')+(isToday?' today':'')} onClick={()=>pick(date)} aria-pressed={isSel}>
    <span className="calendar-greg">{date.getDate()}</span>
    <span className="calendar-coptic">{di.coptic.day} {(lang==='ar'?COPTIC_MONTHS_AR:COPTIC_MONTHS_EN)[di.coptic.month-1]}</span>
    <span className="calendar-marks">{di.feasts.length>0&&<i className="mark-feast" title={di.feasts.map(f=>lang==='ar'?f.ar:f.en).join(', ')}/>}{di.fast&&<i className="mark-fast"/>}</span>
   </button>})}
  </div>
  <p className="license-note"><i className="mark-feast inline-mark"/> {t('Feast','عيد')} · <i className="mark-fast inline-mark"/> {t('Fast','صوم')}</p>
 </Card>
 <Card className="stack">
  <h2>{gregLabel}</h2>
  <p><strong>{t('Coptic date','التاريخ القبطي')}:</strong> {formatCoptic(info.coptic,lang)}</p>
  <h3>{t('What happened on this day','ماذا حدث في هذا اليوم')}</h3>
  <p>{[
   ...info.feasts.filter(f=>!f.id.endsWith('-start')).map(f=>lang==='ar'?f.ar:f.en),
   ...entries.map(e=>lang==='ar'?e.ar:e.en),
   ...(info.fast?[t('Fast','صوم')+': '+(lang==='ar'?FAST_LABELS[info.fast].ar:FAST_LABELS[info.fast].en)]:[]),
   t("Today's Gospel",'إنجيل اليوم')+': '+(lang==='ar'?dailyReadings(selected).liturgy.gospel.labelAr:dailyReadings(selected).liturgy.gospel.labelEn),
  ].join(' · ')}</p>
  {info.feasts.length?info.feasts.map(f=><p key={f.id} className="notice feast-note"><Sparkles size={15}/> {lang==='ar'?f.ar:f.en}</p>):<p>{t('No major feast on this day.','لا يوجد عيد كبير في هذا اليوم.')}</p>}
  {info.fast?<><p className="notice">{t('Fasting','الصوم')}: {lang==='ar'?FAST_LABELS[info.fast].ar:FAST_LABELS[info.fast].en}</p><p className="license-note">{lang==='ar'?FAST_GUIDANCE[info.fast].ar:FAST_GUIDANCE[info.fast].en} {lang==='ar'?FAST_GUIDANCE_NOTE.ar:FAST_GUIDANCE_NOTE.en}</p></>:<p>{t('No fast on this day.','لا يوجد صوم في هذا اليوم.')}</p>}
  <h3>{t('Synaxarium — major commemorations','السنكسار — التذكارات الكبرى')}</h3>
  {entries.length?entries.map(e=><div key={e.en} className="stack"><strong>{lang==='ar'?e.ar:e.en}</strong><p>{lang==='ar'?e.summaryAr:e.summaryEn}</p>{e.chapterId&&<Link className="text-link" to={'/read/'+e.chapterId}><BookOpen size={14}/> {t('Read in the Bible','اقرأ في الكتاب المقدس')}</Link>}</div>):<Empty>{t('No major commemoration in the current selection for this day.','لا يوجد تذكار كبير في المختارات الحالية لهذا اليوم.')}</Empty>}
  <p className="license-note">{t(`Major commemorations: ${coverage.totalEntries} entries across ${coverage.daysCovered} of ${coverage.totalDays} days — the full daily Synaxarium text is pending a licensed dataset, so some days have no entry yet.`,`التذكارات الكبرى: ${coverage.totalEntries} تذكارًا في ${coverage.daysCovered} من ${coverage.totalDays} يومًا — النص الكامل للسنكسار اليومي ما يزال بانتظار مصدر مرخّص، لذلك بعض الأيام بلا تذكار بعد.`)}</p>
  <h3>{t('Daily readings','قراءات اليوم')}</h3>
  {(()=>{const r=dailyReadings(selected);const rl=(x:ReadingRef)=><Link className="text-link" to={'/read/'+x.book+'-'+x.chapter}>{lang==='ar'?x.labelAr:x.labelEn}</Link>;const pl=(n:number)=><Link className="text-link" to={'/read/PSA-'+n}>{t('Psalm','مزمور')} {n}</Link>;return <div className="stack">
   <p><strong>{t('Vespers','العشية')}:</strong> {pl(r.vespers.psalm)} · {rl(r.vespers.gospel)}</p>
   <p><strong>{t('Matins','باكر')}:</strong> {pl(r.matins.psalm)} · {rl(r.matins.gospel)}</p>
   <p><strong>{t('Liturgy','القداس')}:</strong> {t('Pauline','البولس')} {rl(r.liturgy.pauline)} · {t('Catholic','الكاثوليكون')} {rl(r.liturgy.catholic)} · {t('Acts','الإبركسيس')} {rl(r.liturgy.acts)} · {pl(r.liturgy.psalm)} · {t('Gospel','الإنجيل')} {rl(r.liturgy.gospel)}</p>
   {r.feastGospel&&<p className="license-note">{t('Feast Gospel shown for the Liturgy.','إنجيل العيد معروض لقراءة القداس.')}</p>}
  </div>})()}
  <p className="license-note">{t('Suggested readings follow a devotional cycle by Coptic day. For the official Katameros readings of the day, see St-Takla.','القراءات المقترحة تتبع دورة تعبدية بحسب اليوم القبطي. لقراءات القطمارس الرسمية لليوم، راجع موقع الأنبا تكلا.')}</p>
  <a className="text-link" href={stTaklaKatamerosUrl(selected)} target="_blank" rel="noreferrer"><ExternalLink size={14}/> {t('Katameros readings on St-Takla','قراءات القطمارس على موقع الأنبا تكلا')}</a>
  <div className="actions"><button className="outline-btn" onClick={()=>pick(addDays(selected,-1))}>{t('Previous day','اليوم السابق')}</button><button className="outline-btn" onClick={()=>pick(addDays(selected,1))}>{t('Next day','اليوم التالي')}</button></div>
 </Card>
 <Card className="stack">
  <h2>{t('Upcoming feasts and fasts','الأعياد والأصوام القادمة')}</h2>
  {upcoming.map(f=><button key={f.id+f.date.toISOString()} className="list-row calendar-upcoming" onClick={()=>pick(f.date)}><span className="grow"><strong>{lang==='ar'?f.ar:f.en}</strong><br/><small>{fmtDay(f.date)} · {formatCoptic(dayInfo(f.date).coptic,lang)}</small></span></button>)}
  <h3>{t('Upcoming fasts','الأصوام القادمة')}</h3>
  {upcomingFastPeriods.map(f=><button key={f.kind+f.start.toISOString()} className="list-row calendar-upcoming" onClick={()=>pick(f.start<today?today:f.start)}><span className="grow"><strong>{lang==='ar'?f.ar:f.en}</strong><br/><small>{fmtDay(f.start)} — {fmtDay(f.end)} · {formatCoptic(dayInfo(f.start).coptic,lang)}</small></span></button>)}
  <p className="license-note">{t('Plus the Wednesday and Friday fast most weeks, except during the Holy Fifty Days.','بالإضافة إلى صوم الأربعاء والجمعة في معظم الأسابيع، ما عدا الخمسين المقدسة.')}</p>
 </Card>
 <ButtonLink secondary to="/bible">{t('Open the Bible library','افتح مكتبة الكتاب')}</ButtonLink>
 </Page>;
}
