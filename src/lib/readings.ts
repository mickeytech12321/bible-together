import {feastsOn,fastForDate,toCoptic,type FastKind} from './coptic';

/* Suggested daily readings (V2.3.0). The Coptic Katameros assigns official
   readings for every day; without a licensed Katameros dataset this module
   provides a deterministic devotional cycle — psalms and chapters rotate by
   Coptic day-of-year — with feast-specific Gospel readings for major feasts.
   The calendar page links to St-Takla's Katameros for the official readings. */

export type ReadingRef={book:string;chapter:number;labelEn:string;labelAr:string};
export type ServiceReadings={psalm:number;gospel:ReadingRef};
export type DailyReadings={
 dayType:'sunday'|'feast'|'fast'|'weekday';
 vespers:ServiceReadings;
 matins:ServiceReadings;
 liturgy:{pauline:ReadingRef;catholic:ReadingRef;acts:ReadingRef;psalm:number;gospel:ReadingRef};
 feastGospel?:ReadingRef;
};

const BOOK_NAMES:Record<string,[string,string]>={
 MAT:['Matthew','متى'],MRK:['Mark','مرقس'],LUK:['Luke','لوقا'],JHN:['John','يوحنا'],
 ROM:['Romans','رومية'],'1CO':['1 Corinthians','كورنثوس الأولى'],'2CO':['2 Corinthians','كورنثوس الثانية'],
 GAL:['Galatians','غلاطية'],EPH:['Ephesians','أفسس'],PHP:['Philippians','فيلبي'],COL:['Colossians','كولوسي'],
 '1TH':['1 Thessalonians','تسالونيكي الأولى'],'2TH':['2 Thessalonians','تسالونيكي الثانية'],
 '1TI':['1 Timothy','تيموثاوس الأولى'],'2TI':['2 Timothy','تيموثاوس الثانية'],TIT:['Titus','تيطس'],
 PHM:['Philemon','فليمون'],HEB:['Hebrews','العبرانيين'],JAS:['James','يعقوب'],
 JON:['Jonah','يونان'],'1PE':['1 Peter','بطرس الأولى'],'2PE':['2 Peter','بطرس الثانية'],'1JN':['1 John','يوحنا الأولى'],
 '2JN':['2 John','يوحنا الثانية'],'3JN':['3 John','يوحنا الثالثة'],JUD:['Jude','يهوذا'],ACT:['Acts','أعمال الرسل']
};
function ref(book:string,chapter:number):ReadingRef{
 const[en,ar]=BOOK_NAMES[book]||[book,book];
 return{book,chapter,labelEn:en+' '+chapter,labelAr:ar+' '+chapter};
}
function cycle(books:[string,number][],index:number):ReadingRef{
 const total=books.reduce((n,[,c])=>n+c,0);
 let i=((index%total)+total)%total;
 for(const[book,count]of books){if(i<count)return ref(book,i+1);i-=count}
 return ref(books[0][0],1);
}
const GOSPELS:[string,number][]=[['MAT',28],['MRK',16],['LUK',24],['JHN',21]];
const PAULINE:[string,number][]=[['ROM',16],['1CO',16],['2CO',13],['GAL',6],['EPH',6],['PHP',4],['COL',4],['1TH',5],['2TH',3],['1TI',6],['2TI',4],['TIT',3],['PHM',1],['HEB',13]];
const CATHOLIC:[string,number][]=[['JAS',5],['1PE',5],['2PE',3],['1JN',5],['2JN',1],['3JN',1],['JUD',1]];
const ACTS:[string,number][]=[['ACT',28]];

/* Gospel readings traditionally associated with major feasts. */
const FEAST_GOSPELS:Record<string,ReadingRef>={
 nativity:ref('LUK',2),
 theophany:ref('MAT',3),
 annunciation:ref('LUK',1),
 transfiguration:ref('MAT',17),
 'palm-sunday':ref('MAT',21),
 pascha:ref('JHN',20),
 ascension:ref('ACT',1),
 pentecost:ref('ACT',2),
 'cross-discovery':ref('JHN',19),
 'cross-appearance':ref('JHN',19),
 presentation:ref('LUK',2),
 'entry-egypt':ref('MAT',2),
 apostles:ref('MAT',10),
 assumption:ref('LUK',1),
 circumcision:ref('LUK',2),
 cana:ref('JHN',2),
 'good-friday':ref('JHN',19),
 'holy-thursday':ref('JHN',13),
 'holy-saturday':ref('MAT',27),
 'thomas-sunday':ref('JHN',20),
 'lazarus-saturday':ref('JHN',11),
 'jonah-feast':ref('JON',2),
 nayrouz:ref('LUK',4)
};

export function copticDayOfYear(date:Date):number{
 const c=toCoptic(date);
 return (c.month-1)*30+c.day;
}

export function dailyReadings(date:Date):DailyReadings{
 const doy=copticDayOfYear(date);
 const feasts=feastsOn(date);
 const fast=fastForDate(date);
 const isSunday=date.getDay()===0;
 const feastGospel=feasts.map(f=>FEAST_GOSPELS[f.id]).find(Boolean);
 const dayType:DailyReadings['dayType']=feastGospel||feasts.some(f=>f.major)?'feast':isSunday?'sunday':fast?'fast':'weekday';
 const liturgyGospel=feastGospel||cycle(GOSPELS,doy);
 return{
  dayType,
  vespers:{psalm:((doy+29)%150)+1,gospel:cycle(GOSPELS,doy+30)},
  matins:{psalm:((doy+59)%150)+1,gospel:cycle(GOSPELS,doy+60)},
  liturgy:{
   pauline:cycle(PAULINE,doy),
   catholic:cycle(CATHOLIC,doy),
   acts:cycle(ACTS,doy),
   psalm:((doy-1)%150)+1,
   gospel:liturgyGospel
  },
  feastGospel
 };
}

export const FAST_GUIDANCE:Record<Exclude<FastKind,null>,{en:string;ar:string}>={
 'great-lent':{
  en:'Great Lent: abstain from meat, dairy and eggs; many also delay the first meal. Fish is not eaten during the Holy Forty Days.',
  ar:'الصوم الكبير: الامتناع عن اللحوم والألبان والبيض، وكثيرون يؤخرون الوجبة الأولى. لا يؤكل السمك في الأربعين المقدسة.'},
 jonah:{
  en:'Jonah\'s Fast: three days of strict fasting, kept like Great Lent.',
  ar:'صوم يونان: ثلاثة أيام صوم صارم كالصوم الكبير.'},
 apostles:{
  en:'Apostles\' Fast: abstain from meat, dairy and eggs; fish is permitted except on Wednesdays and Fridays.',
  ar:'صوم الرسل: الامتناع عن اللحوم والألبان والبيض، والسمك مسموح ما عدا الأربعاء والجمعة.'},
 nativity:{
  en:'Nativity Fast: abstain from meat, dairy and eggs; fish is permitted except on Wednesdays and Fridays.',
  ar:'صوم الميلاد: الامتناع عن اللحوم والألبان والبيض، والسمك مسموح ما عدا الأربعاء والجمعة.'},
 virgin:{
  en:'Virgin\'s Fast: abstain from meat, dairy and eggs; fish is permitted except on Wednesdays and Fridays.',
  ar:'صوم العذراء: الامتناع عن اللحوم والألبان والبيض، والسمك مسموح ما عدا الأربعاء والجمعة.'},
 paramoun:{
  en:'Paramoun: a strict fast of preparation on the eve of the Theophany, without fish.',
  ar:'البرامون: صوم صارم للاستعداد في عشية عيد الغطاس، بدون سمك.'},
 'wednesday-friday':{
  en:'Wednesday and Friday fast: abstain from meat, dairy, eggs and fish.',
  ar:'صوم الأربعاء والجمعة: الامتناع عن اللحوم والألبان والبيض والسمك.'}
};
export const FAST_GUIDANCE_NOTE={
 en:'Customary guidance — follow your spiritual father and your health needs.',
 ar:'إرشاد تقليدي — اتبع أباك الروحي واحتياجاتك الصحية.'};
