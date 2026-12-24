import {describe,expect,it} from 'vitest';
import {SYNAXARIUM,synaxariumCoverage,synaxariumFor} from '../src/lib/synaxarium';
import {dailyCalendarContent,nextDailyContents} from '../src/lib/dailyCalendar';
import {copticToDate,dayInfo,formatCoptic,isCopticLeap,toCoptic} from '../src/lib/coptic';
const d=(y:number,m:number,day:number)=>new Date(y,m-1,day);
describe('synaxarium coverage',()=>{
 it('has at least 100 entries covering every Coptic month',()=>{
  const c=synaxariumCoverage();
  expect(c.totalEntries).toBeGreaterThanOrEqual(100);
  expect(c.totalEntries).toBe(SYNAXARIUM.length);
  expect(c.perMonth).toHaveLength(13);
  for(const m of c.perMonth)expect(m.entries).toBeGreaterThanOrEqual(5);
  expect(c.daysCovered).toBeLessThan(c.totalDays);
  expect(c.totalDays).toBe(365);
  expect(c.leapYearTotalDays).toBe(366);
 });
 it('has only valid Coptic dates and no duplicate commemorations',()=>{
  const seen=new Set<string>();
  for(const e of SYNAXARIUM){
   expect(e.month).toBeGreaterThanOrEqual(1);
   expect(e.month).toBeLessThanOrEqual(13);
   expect(e.day).toBeGreaterThanOrEqual(1);
   expect(e.day).toBeLessThanOrEqual(e.month===13?6:30);
   expect(e.en.length).toBeGreaterThan(3);
   expect(e.ar.length).toBeGreaterThan(3);
   expect(e.summaryEn.length).toBeGreaterThan(10);
   expect(e.summaryAr.length).toBeGreaterThan(10);
   const key=`${e.month}/${e.day}/${e.en}`;
   expect(seen.has(key)).toBe(false);
   seen.add(key);
  }
 });
 it('keeps corrected feast dates',()=>{
  expect(synaxariumFor(11,24).some(e=>e.en.includes('Abanoub'))).toBe(true);
  expect(synaxariumFor(10,24).some(e=>e.en.includes('Moses the Black'))).toBe(true);
  expect(synaxariumFor(5,4).some(e=>e.en.includes('John the Evangelist'))).toBe(true);
  expect(synaxariumFor(8,6).some(e=>e.en.includes('Mary of Egypt'))).toBe(true);
  expect(synaxariumFor(1,26).some(e=>e.en.includes('Zacharias'))).toBe(true);
  expect(synaxariumFor(5,22).some(e=>e.en.includes('Anthony'))).toBe(true);
  expect(synaxariumFor(13,3).some(e=>e.en.includes('Raphael'))).toBe(true);
 });
});
describe('daily calendar notification content',()=>{
 it('builds Nativity content in English and Arabic',()=>{
  const en=dailyCalendarContent(d(2027,1,7),'en');
  expect(en.title).toContain('29 Koiak');
  expect(en.title).toContain('Nativity');
  expect(en.copticLabel).toBe('29 Koiak 1743 AM');
  expect(en.feastNames.join(' ')).toContain('Nativity');
  expect(en.commemorations.length).toBeGreaterThan(0);
  expect(en.url).toBe('/calendar');
  const ar=dailyCalendarContent(d(2027,1,7),'ar');
  expect(ar.title).toContain('كيهك');
  expect(ar.body).toContain('الميلاد');
 });
 it('includes the fast and commemorations on a fasting day',()=>{
  const c=dailyCalendarContent(d(2026,12,20),'en');
  expect(c.fastLabel).toContain('Nativity Fast');
  expect(c.body).toContain('Fast:');
 });
 it('is honest on a day with no curated commemoration',()=>{
  const c=dailyCalendarContent(d(2026,10,15),'en');
  if(c.commemorations.length===0&&c.feastNames.length===0)
   expect(c.body).toContain('No major commemoration');
 });
 it('schedules consecutive days with local dates',()=>{
  const list=nextDailyContents(d(2026,12,30),5,'en');
  expect(list.map(x=>x.date)).toEqual(['2026-12-30','2026-12-31','2027-01-01','2027-01-02','2027-01-03']);
  expect(nextDailyContents(d(2027,1,1),0,'ar')).toEqual([]);
 });
});
/* St Mary of Egypt: the V2.3.0-era note placed her on 3 Baramouda
   (= 11 April) and that day was never verified. The 2026-12-23 Synaxarium
   audit corrected her to 6 Baramouda (docs/synaxarium-sources.md); the
   Coptic date is authoritative and the Gregorian date follows from it.
   These tests pin both days through the same lookup the calendar page
   uses (dayInfo -> synaxariumFor(coptic.month, coptic.day)). */
describe('St Mary of Egypt — 6 Baramouda, not 3 Baramouda (11 April)',()=>{
 it('resolves 11 April 2026 to 3 Baramouda 1742, with no Mary of Egypt entry',()=>{
  const info=dayInfo(d(2026,4,11));
  expect(info.coptic).toEqual({year:1742,month:8,day:3});
  expect(formatCoptic(info.coptic,'en')).toBe('3 Baramouda 1742 AM');
  const entries=synaxariumFor(info.coptic.month,info.coptic.day);
  expect(entries.some(e=>e.en.includes('Mary of Egypt'))).toBe(false);
  expect(entries).toEqual([]);
  const content=dailyCalendarContent(d(2026,4,11),'en');
  expect(content.copticLabel).toBe('3 Baramouda 1742 AM');
  expect(content.commemorations).toEqual([]);
  // 11 April 2026 is Holy Saturday, so the day is not empty — it simply
  // has no curated Synaxarium commemoration, and not St Mary of Egypt.
  expect(content.body).toContain('Holy Saturday');
  expect(content.body).not.toContain('Mary of Egypt');
 });
 it('shows St Mary of Egypt (EN/AR) on 6 Baramouda = 14 April 2026',()=>{
  const info=dayInfo(d(2026,4,14));
  expect(info.coptic).toEqual({year:1742,month:8,day:6});
  expect(formatCoptic(info.coptic,'en')).toBe('6 Baramouda 1742 AM');
  expect(formatCoptic(info.coptic,'ar')).toContain('برمودة');
  const entry=synaxariumFor(info.coptic.month,info.coptic.day)
   .find(e=>e.en.includes('Mary of Egypt'));
  expect(entry).toBeDefined();
  expect(entry?.ar).toContain('مريم المصرية');
  expect(entry?.summaryEn.length).toBeGreaterThan(10);
  expect(entry?.summaryAr.length).toBeGreaterThan(10);
  const en=dailyCalendarContent(d(2026,4,14),'en');
  expect(en.copticLabel).toBe('6 Baramouda 1742 AM');
  expect(en.commemorations.map(c=>c.en).join(' ')).toContain('Mary of Egypt');
  const ar=dailyCalendarContent(d(2026,4,14),'ar');
  expect(ar.commemorations.map(c=>c.ar).join(' ')).toContain('مريم المصرية');
 });
 it('keeps the Coptic date fixed across the leap cycle',()=>{
  // 1743 AM is a Coptic leap year (sixth Nasie day, September 2027), so
  // Coptic dates from Nayrouz 1744 until the Gregorian leap day of
  // February 2028 fall one Gregorian day later than usual...
  expect(isCopticLeap(1743)).toBe(true);
  expect(copticToDate({year:1744,month:1,day:1})).toEqual(d(2027,9,12));
  expect(copticToDate({year:1744,month:4,day:29})).toEqual(d(2028,1,8));
  // ...and the two leap days cancel before April, so 6 Baramouda is
  // 14 April in every year of the cycle — the entry never moves to
  // 11 April, and 11 April is always 3 Baramouda.
  for(const [copticYear,gregorianYear] of [[1742,2026],[1743,2027],[1744,2028],[1745,2029]] as const){
   expect(copticToDate({year:copticYear,month:8,day:6})).toEqual(d(gregorianYear,4,14));
   expect(copticToDate({year:copticYear,month:8,day:3})).toEqual(d(gregorianYear,4,11));
   expect(toCoptic(d(gregorianYear,4,11))).toEqual({year:copticYear,month:8,day:3});
   expect(toCoptic(d(gregorianYear,4,14))).toEqual({year:copticYear,month:8,day:6});
  }
 });
});
