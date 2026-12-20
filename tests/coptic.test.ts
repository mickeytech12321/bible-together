import {describe,expect,it} from 'vitest';
import {toCoptic,copticToDate,pascha,feastsForYear,fastForDate,upcomingFeasts,suggestedPsalm,formatCoptic} from '../src/lib/coptic';
import {synaxariumFor} from '../src/lib/synaxarium';
const d=(y:number,m:number,day:number)=>new Date(y,m-1,day);
describe('Coptic conversion',()=>{
 it('converts known dates',()=>{
  expect(toCoptic(d(2026,12,20))).toEqual({year:1743,month:4,day:11});
  expect(toCoptic(d(2027,1,7))).toEqual({year:1743,month:4,day:29});
  expect(toCoptic(d(2026,9,11))).toEqual({year:1743,month:1,day:1});
  expect(toCoptic(d(2026,1,19))).toEqual({year:1742,month:5,day:11});
 });
 it('round-trips through Coptic dates',()=>{
  expect(copticToDate({year:1743,month:4,day:29})).toEqual(d(2027,1,7));
  expect(copticToDate(toCoptic(d(2026,6,1)))).toEqual(d(2026,6,1));
 });
 it('formats in English and Arabic',()=>{
  expect(formatCoptic({year:1743,month:4,day:11},'en')).toBe('11 Koiak 1743 AM');
  expect(formatCoptic({year:1743,month:4,day:11},'ar')).toContain('كيهك');
 });
});
describe('Pascha and feasts',()=>{
 it('computes Orthodox Easter 2026',()=>{expect(pascha(2026)).toEqual(d(2026,4,12))});
 it('places Lent start 55 days before Pascha',()=>{
  const lent=feastsForYear(2026).find(f=>f.id==='lent-start');
  expect(lent?.date).toEqual(d(2026,2,16));
 });
 it('places Nativity on 7 January',()=>{
  const nativity=feastsForYear(2027).find(f=>f.id==='nativity');
  expect(nativity?.date).toEqual(d(2027,1,7));
 });
 it('lists upcoming feasts in order',()=>{
  const list=upcomingFeasts(d(2026,12,20),30);
  expect(list[0].id).toBe('nativity');
 });
});
describe('fasts',()=>{
 it('detects the Nativity fast',()=>{expect(fastForDate(d(2026,12,20))).toBe('nativity')});
 it('detects Great Lent',()=>{expect(fastForDate(d(2026,3,2))).toBe('great-lent')});
 it('has no fast during the Holy Fifty',()=>{expect(fastForDate(d(2026,4,15))).toBeNull()});
 it('detects Wednesday fast outside the Holy Fifty',()=>{expect(fastForDate(d(2026,9,16))).toBe('wednesday-friday')});
});
describe('synaxarium and psalm',()=>{
 it('finds St Anthony on 22 Toba',()=>{expect(synaxariumFor(5,22)[0]?.en).toContain('Anthony')});
 it('suggested psalm stays within 1..150',()=>{const p=suggestedPsalm(d(2026,12,20));expect(p).toBeGreaterThanOrEqual(1);expect(p).toBeLessThanOrEqual(150)});
});
