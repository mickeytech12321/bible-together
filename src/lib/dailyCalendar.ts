import {COPTIC_MONTHS_AR,COPTIC_MONTHS_EN,FAST_LABELS,dayInfo,formatCoptic} from './coptic';
import {synaxariumFor} from './synaxarium';
import {dailyReadings} from './readings';

/* Daily notification content: today's Synaxarium commemorations plus the
   feast/fast of the day from the Coptic calendar. Pure functions so the
   native shell can schedule a batch of future notifications offline. */
export type DailyCalendarContent={
 title:string;
 body:string;
 copticLabel:string;
 feastNames:string[];
 fastLabel:string|null;
 commemorations:{en:string;ar:string;summary:string}[];
 url:'/calendar';
};
export type ScheduledDailyContent=DailyCalendarContent&{date:string};

export function dailyCalendarContent(date:Date,lang:'en'|'ar'):DailyCalendarContent{
 const info=dayInfo(date);
 const ar=lang==='ar';
 const monthName=(ar?COPTIC_MONTHS_AR:COPTIC_MONTHS_EN)[info.coptic.month-1];
 const copticLabel=formatCoptic(info.coptic,lang);
 /* Fast-start markers live in the feast list for the calendar page; they are
    not feasts, so keep them out of notification titles. */
 const feasts=info.feasts.filter(f=>!f.id.endsWith('-start'));
 const feastNames=feasts.map(f=>ar?f.ar:f.en);
 const fastLabel=info.fast?(ar?FAST_LABELS[info.fast].ar:FAST_LABELS[info.fast].en):null;
 const entries=synaxariumFor(info.coptic.month,info.coptic.day);
 const commemorations=entries.map(e=>({en:e.en,ar:e.ar,summary:ar?e.summaryAr:e.summaryEn}));
 const headline=feastNames[0]||(entries[0]?(ar?entries[0].ar:entries[0].en):(ar?'السنكسار':'Synaxarium'));
 const title=`${info.coptic.day} ${monthName} · ${headline}`;
 const readings=dailyReadings(date);
 const gospel=ar?readings.liturgy.gospel.labelAr:readings.liturgy.gospel.labelEn;
 const parts:string[]=[];
 if(feastNames.length)parts.push(feastNames.join(' · '));
 if(commemorations.length)parts.push(commemorations.map(c=>ar?c.ar:c.en).join(' · '));
 if(fastLabel)parts.push(ar?`صوم: ${fastLabel}`:`Fast: ${fastLabel}`);
 parts.push(ar?`قراءة اليوم: ${gospel}`:`Today's Gospel: ${gospel}`);
 if(!commemorations.length&&!feastNames.length)
  parts.unshift(ar?'لا يوجد تذكار كبير في مختارات السنكسار لهذا اليوم بعد.':'No major commemoration in the Synaxarium selection for this day yet.');
 return {title,body:parts.join('\n'),copticLabel,feastNames,fastLabel,commemorations,url:'/calendar'};
}

/* Content for `days` consecutive days starting at `fromDate` (inclusive),
   for scheduling local notifications ahead of time. `date` is the local
   calendar day as YYYY-MM-DD. */
export function nextDailyContents(fromDate:Date,days:number,lang:'en'|'ar'):ScheduledDailyContent[]{
 const out:ScheduledDailyContent[]=[];
 for(let i=0;i<Math.max(0,days);i++){
  const date=new Date(fromDate.getFullYear(),fromDate.getMonth(),fromDate.getDate()+i);
  const iso=`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
  out.push({date:iso,...dailyCalendarContent(date,lang)});
 }
 return out;
}
