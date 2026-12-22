import {describe,expect,it} from 'vitest';
import {SYNAXARIUM,synaxariumCoverage,synaxariumFor} from '../src/lib/synaxarium';
import {dailyCalendarContent,nextDailyContents} from '../src/lib/dailyCalendar';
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
