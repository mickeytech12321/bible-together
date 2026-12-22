import {describe,expect,it} from 'vitest';
import {FAST_GUIDANCE,copticDayOfYear,dailyReadings} from '../src/lib/readings';
const d=(y:number,m:number,day:number)=>new Date(y,m-1,day);
describe('daily readings',()=>{
 it('is deterministic for a date',()=>{
  const a=dailyReadings(d(2026,12,20)),b=dailyReadings(d(2026,12,20));
  expect(a).toEqual(b);
 });
 it('uses the feast Gospel on Nativity',()=>{
  const r=dailyReadings(d(2027,1,7));
  expect(r.dayType).toBe('feast');
  expect(r.liturgy.gospel.book).toBe('LUK');
  expect(r.liturgy.gospel.chapter).toBe(2);
 });
 it('uses the Resurrection Gospel on Pascha',()=>{
  const r=dailyReadings(d(2026,4,12));
  expect(r.liturgy.gospel.book).toBe('JHN');
  expect(r.liturgy.gospel.chapter).toBe(20);
 });
 it('marks Sundays and fast days',()=>{
  expect(dailyReadings(d(2026,12,20)).dayType).toBe('sunday');
  expect(dailyReadings(d(2026,12,21)).dayType).toBe('fast');
 });
 it('keeps psalms in range and cycles chapters',()=>{
  for(const date of [d(2026,1,1),d(2026,6,15),d(2027,9,10)]){
   const r=dailyReadings(date);
   for(const p of [r.vespers.psalm,r.matins.psalm,r.liturgy.psalm]){expect(p).toBeGreaterThanOrEqual(1);expect(p).toBeLessThanOrEqual(150)}
   expect(r.liturgy.pauline.chapter).toBeGreaterThanOrEqual(1);
  }
 });
 it('computes Coptic day of year',()=>{
  expect(copticDayOfYear(d(2026,9,11))).toBe(1);
  expect(copticDayOfYear(d(2026,12,20))).toBe(101);
 });
});
describe('fast guidance',()=>{
 it('covers every fast kind in both languages',()=>{
  for(const k of ['great-lent','jonah','apostles','nativity','virgin','paramoun','wednesday-friday'] as const){
   expect(FAST_GUIDANCE[k].en.length).toBeGreaterThan(10);
   expect(FAST_GUIDANCE[k].ar.length).toBeGreaterThan(10);
  }
 });
});
