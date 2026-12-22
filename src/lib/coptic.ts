/* Coptic (Alexandrian) calendar computations for V1.4.0.
   Conversion uses Julian Day Numbers; Coptic epoch = JDN 1825030 (29 Aug 284 Julian).
   Movable feasts use the Julian computus, matching the Coptic Orthodox Pascha. */
export type CopticDate={year:number;month:number;day:number};
export const COPTIC_MONTHS_EN=['Tout','Baba','Hator','Koiak','Toba','Amshir','Baramhat','Baramouda','Bashans','Paona','Epip','Mesra','Nasie'];
export const COPTIC_MONTHS_AR=['توت','بابة','هاتور','كيهك','طوبة','أمشير','برمهات','برمودة','بشنس','بؤونة','أبيب','مسرى','النسيء'];
const EPOCH=1825030;
export function gregorianToJdn(year:number,month:number,day:number):number{
 const a=Math.floor((14-month)/12),y=year+4800-a,m=month+12*a-3;
 return day+Math.floor((153*m+2)/5)+365*y+Math.floor(y/4)-Math.floor(y/100)+Math.floor(y/400)-32045;
}
export function jdnToGregorian(jdn:number):{year:number;month:number;day:number}{
 const a=jdn+32044,b=Math.floor((4*a+3)/146097),c=a-Math.floor(146097*b/4),d=Math.floor((4*c+3)/1461),e=c-Math.floor(1461*d/4),m=Math.floor((5*e+2)/153);
 return {day:e-Math.floor((153*m+2)/5)+1,month:m+3-12*Math.floor(m/10),year:100*b+d-4800+Math.floor(m/10)};
}
export function dateToJdn(date:Date):number{return gregorianToJdn(date.getFullYear(),date.getMonth()+1,date.getDate())}
export function jdnToDate(jdn:number):Date{const g=jdnToGregorian(jdn);return new Date(g.year,g.month-1,g.day)}
export function toCoptic(date:Date):CopticDate{
 const jdn=dateToJdn(date),r=jdn-EPOCH;
 const year=Math.floor((4*r+1463)/1461);
 const yearStart=EPOCH+365*(year-1)+Math.floor(year/4);
 const month=Math.floor((jdn-yearStart)/30)+1;
 const day=(jdn-yearStart)%30+1;
 return {year,month,day};
}
export function copticToJdn(coptic:CopticDate):number{
 return EPOCH+365*(coptic.year-1)+Math.floor(coptic.year/4)+30*(coptic.month-1)+(coptic.day-1);
}
export function copticToDate(coptic:CopticDate):Date{return jdnToDate(copticToJdn(coptic))}
export function isCopticLeap(year:number):boolean{return year%4===3}
export function daysInCopticMonth(month:number,year:number):number{return month===13?(isCopticLeap(year)?6:5):30}
export function daysInCopticYear(year:number):number{return isCopticLeap(year)?366:365}
/* The Nativity is 29 Koiak; in the year after a Coptic leap year that falls
   on 8 January and the Church keeps the feast on 7 January (28 Koiak). */
export function nativityFeastJdn(copticYear:number):number{
 const jdn=copticToJdn({year:copticYear,month:4,day:29});
 return jdnToGregorian(jdn).day===8?jdn-1:jdn;
}
export function formatCoptic(coptic:CopticDate,lang:'en'|'ar'):string{
 const month=(lang==='ar'?COPTIC_MONTHS_AR:COPTIC_MONTHS_EN)[coptic.month-1];
 return lang==='ar'?`${coptic.day} ${month} ${coptic.year}`:`${coptic.day} ${month} ${coptic.year} AM`;
}
/* Pascha (Easter) by the Julian computus, returned as a Gregorian Date. */
export function paschaJdn(year:number):number{
 const a=year%4,b=year%7,c=year%19,d=(19*c+15)%30,e=(2*a+4*b-d+34)%7;
 const month=Math.floor((d+e+114)/31),day=((d+e+114)%31)+1;
 const a2=Math.floor((14-month)/12),y=year+4800-a2,m=month+12*a2-3;
 return day+Math.floor((153*m+2)/5)+365*y+Math.floor(y/4)-32083;
}
export function pascha(year:number):Date{return jdnToDate(paschaJdn(year))}
export type Feast={id:string;en:string;ar:string;major:boolean;date:Date};
function fixedFeast(year:number,month:number,day:number,id:string,en:string,ar:string,major:boolean):Feast{
 const copticYear=toCoptic(new Date(year,0,15)).year;
 let date=copticToDate({year:copticYear,month,day});
 if(date.getFullYear()!==year)date=copticToDate({year:copticYear+(date.getFullYear()<year?1:-1),month,day});
 return {id,en,ar,major,date};
}
export function feastsForYear(year:number):Feast[]{
 const easter=paschaJdn(year);
 const movable=(offset:number,id:string,en:string,ar:string,major=true):Feast=>({id,en,ar,major,date:jdnToDate(easter+offset)});
 const feasts:Feast[]=[
  movable(-69,'jonah-fast-start','Fast of Jonah begins','بدء صوم يونان',false),
  movable(-55,'lent-start','Great Lent begins','بدء الصوم الكبير'),
  movable(-66,'jonah-feast','Feast of Jonah','عيد يونان النبي',false),
  movable(-8,'lazarus-saturday','Lazarus Saturday','سبت لعازر',false),
  movable(-7,'palm-sunday','Palm Sunday','أحد الشعانين'),
  movable(-3,'holy-thursday','Holy Thursday','خميس العهد'),
  movable(-2,'good-friday','Good Friday','الجمعة العظيمة'),
  movable(-1,'holy-saturday','Holy Saturday','سبت النور'),
  movable(0,'pascha','Feast of the Resurrection (Pascha)','عيد القيامة المجيد'),
  movable(7,'thomas-sunday','Thomas Sunday','أحد توما',false),
  movable(39,'ascension','Feast of the Ascension','عيد الصعود'),
  movable(49,'pentecost','Feast of Pentecost','عيد العنصرة'),
  movable(50,'apostles-fast-start',"Apostles' Fast begins",'بدء صوم الرسل',false),
  fixedFeast(year,1,1,'nayrouz','Nayrouz — Coptic New Year','عيد النيروز — رأس السنة القبطية',true),
  fixedFeast(year,1,17,'cross-discovery','Feast of the Cross (Discovery)','عيد الصليب — ظهور الصليب',true),
  fixedFeast(year,4,29,'nativity','Feast of the Nativity','عيد الميلاد المجيد',true),
  fixedFeast(year,5,6,'circumcision','Feast of the Circumcision','عيد الختان',true),
  fixedFeast(year,5,11,'theophany','Feast of the Theophany','عيد الغطاس المجيد',true),
  fixedFeast(year,5,13,'cana','Feast of the Wedding at Cana','عيد عرس قانا الجليل',true),
  fixedFeast(year,6,8,'presentation','Feast of the Presentation','عيد دخول السيد المسيح الهيكل',true),
  fixedFeast(year,7,10,'cross-appearance','Feast of the Cross (Appearance)','عيد الصليب — تذكار الظهور',true),
  fixedFeast(year,7,29,'annunciation','Feast of the Annunciation','عيد البشارة',true),
  fixedFeast(year,9,24,'entry-egypt','Entry of the Lord into Egypt','عيد دخول السيد المسيح أرض مصر',true),
  fixedFeast(year,11,5,'apostles','Feast of the Apostles Peter and Paul','عيد الرسل بطرس وبولس',true),
  fixedFeast(year,12,13,'transfiguration','Feast of the Transfiguration','عيد التجلي',true),
  fixedFeast(year,12,16,'assumption','Assumption of the Virgin Mary','عيد صعود جسد السيدة العذراء',true),
 ];
 const nativity=feasts.find(f=>f.id==='nativity');
 if(nativity&&nativity.date.getDate()===8)nativity.date=jdnToDate(dateToJdn(nativity.date)-1);
 return feasts.sort((a,b)=>a.date.getTime()-b.date.getTime());
}
export type FastKind='great-lent'|'jonah'|'apostles'|'nativity'|'virgin'|'paramoun'|'wednesday-friday'|null;
export function fastForDate(date:Date):FastKind{
 const jdn=dateToJdn(date),year=date.getFullYear();
 const easter=paschaJdn(year);
 if(jdn>=easter-69&&jdn<=easter-67)return 'jonah';
 if(jdn>=easter-55&&jdn<easter)return 'great-lent';
 const apostlesEnd=copticToJdn({year:toCoptic(jdnToDate(easter)).year,month:11,day:5});
 if(jdn>=easter+50&&jdn<apostlesEnd)return 'apostles';
 const coptic=toCoptic(date);
 const nativityFast=(coptic.month===3&&coptic.day>=16)||(coptic.month===4&&jdn<nativityFeastJdn(coptic.year));
 if(nativityFast)return 'nativity';
 /* Paramoun of the Theophany: the day before 11 Toba, moved to the Friday
    before when the feast falls on Sunday or Monday. (The Nativity paramoun
    falls inside the Nativity fast above.) */
 const theophanyJdn=copticToJdn({year:coptic.year,month:5,day:11});
 const theophanyWeekday=jdnToDate(theophanyJdn).getDay();
 const paramounJdn=theophanyWeekday===0?theophanyJdn-2:theophanyWeekday===1?theophanyJdn-3:theophanyJdn-1;
 if(jdn===paramounJdn)return 'paramoun';
 if(coptic.month===12&&coptic.day>=1&&coptic.day<=15)return 'virgin';
 const weekday=date.getDay();
 const holyFifty=jdn>=easter&&jdn<=easter+49;
 const feastDay=feastsForYear(year).some(f=>f.major&&dateToJdn(f.date)===jdn);
 if((weekday===3||weekday===5)&&!holyFifty&&!feastDay)return 'wednesday-friday';
 return null;
}
export const FAST_LABELS:Record<Exclude<FastKind,null>,{en:string;ar:string}>={
 'great-lent':{en:'Great Lent fast',ar:'الصوم الكبير'},
 'jonah':{en:'Fast of Jonah',ar:'صوم يونان'},
 'apostles':{en:"Apostles' Fast",ar:'صوم الرسل'},
 'nativity':{en:'Nativity Fast',ar:'صوم الميلاد'},
 'virgin':{en:"Virgin Mary's Fast",ar:'صوم السيدة العذراء'},
 'paramoun':{en:'Paramoun fast (eve of the Theophany)',ar:'صوم البرامون (عشية الغطاس)'},
 'wednesday-friday':{en:'Wednesday/Friday fast',ar:'صوم الأربعاء والجمعة'},
};
export function feastsOn(date:Date):Feast[]{const jdn=dateToJdn(date);return feastsForYear(date.getFullYear()).filter(f=>dateToJdn(f.date)===jdn)}
export function upcomingFeasts(from:Date,days:number):Feast[]{
 const start=dateToJdn(from),end=start+days;
 const all=[...feastsForYear(from.getFullYear()),...feastsForYear(from.getFullYear()+1)];
 return all.filter(f=>{const j=dateToJdn(f.date);return j>=start&&j<=end});
}
export type FastPeriod={kind:Exclude<FastKind,null>;en:string;ar:string;start:Date;end:Date};
/* Seasonal fast periods (not the weekly Wednesday/Friday fast), for the
   calendar's upcoming list and notification scheduling. A period already
   under way is included, with its real start date. */
export function fastPeriodsForYear(year:number):FastPeriod[]{
 const easter=paschaJdn(year);
 const copticYear=toCoptic(new Date(year,0,15)).year;
 const period=(kind:FastPeriod['kind'],startJdn:number,endJdn:number):FastPeriod=>({kind,en:FAST_LABELS[kind].en,ar:FAST_LABELS[kind].ar,start:jdnToDate(startJdn),end:jdnToDate(endJdn)});
 const apostlesEnd=copticToJdn({year:toCoptic(jdnToDate(easter)).year,month:11,day:4});
 const periods:FastPeriod[]=[
  period('jonah',easter-69,easter-67),
  period('great-lent',easter-55,easter-1),
  period('apostles',easter+50,apostlesEnd),
 ];
 for(const cy of [copticYear-1,copticYear,copticYear+1]){
  periods.push(period('nativity',copticToJdn({year:cy,month:3,day:16}),nativityFeastJdn(cy)-1));
  periods.push(period('virgin',copticToJdn({year:cy,month:12,day:1}),copticToJdn({year:cy,month:12,day:15})));
 }
 const seen=new Set<string>();
 return periods
  .filter(p=>{const k=p.kind+dateToJdn(p.start);if(seen.has(k))return false;seen.add(k);return p.end.getFullYear()===year||p.start.getFullYear()===year})
  .sort((a,b)=>a.start.getTime()-b.start.getTime());
}
export function upcomingFasts(from:Date,days:number):FastPeriod[]{
 const start=dateToJdn(from),end=start+days;
 const all=[...fastPeriodsForYear(from.getFullYear()),...fastPeriodsForYear(from.getFullYear()+1)];
 const seen=new Set<string>();
 return all.filter(p=>{const k=p.kind+dateToJdn(p.start);if(seen.has(k))return false;seen.add(k);return dateToJdn(p.end)>=start&&dateToJdn(p.start)<=end})
  .sort((a,b)=>a.start.getTime()-b.start.getTime());
}
export type DayInfo={date:Date;coptic:CopticDate;feasts:Feast[];fast:FastKind;isSunday:boolean};
export function dayInfo(date:Date):DayInfo{return {date,coptic:toCoptic(date),feasts:feastsOn(date),fast:fastForDate(date),isSunday:date.getDay()===0}}
/* Suggested psalm: a simple 150-day cycle through the Psalter by Coptic day-of-year.
   This is a devotional suggestion, not the official Katameros lectionary. */
export function suggestedPsalm(date:Date):number{
 const coptic=toCoptic(date);
 const dayOfYear=(coptic.month-1)*30+coptic.day;
 return (dayOfYear-1)%150+1;
}
export function stTaklaKatamerosUrl(date:Date):string{
 const y=date.getFullYear(),m=String(date.getMonth()+1).padStart(2,'0'),d=String(date.getDate()).padStart(2,'0');
 return `https://st-takla.org/Liturgy/Katameros.html#${y}-${m}-${d}`;
}
