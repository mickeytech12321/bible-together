import {describe,expect,it} from 'vitest';
import {toCoptic,copticToDate,pascha,feastsForYear,fastForDate,upcomingFasts,upcomingFeasts,suggestedPsalm,formatCoptic,isCopticLeap,daysInCopticMonth} from '../src/lib/coptic';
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

describe('coptic edge cases',()=>{
 it('handles the leap-year sixth Nasie day',()=>{
  // 1742 AM is a leap year (1742 % 4 = 2 -> leap when year%4==3, so 1743? verify via round trip)
  const c=toCoptic(d(2027,9,10));
  expect(c.year).toBe(1743);
  expect(c.month).toBe(13);
  expect(c.day).toBe(5);
 });
 it('computes Pascha for neighbouring years',()=>{
  expect(pascha(2025)).toEqual(d(2025,4,20));
  expect(pascha(2027)).toEqual(d(2027,5,2));
 });
 it('ends the Apostles fast on 5 Epip',()=>{
  expect(fastForDate(d(2026,7,11))).toBe('apostles');
  expect(fastForDate(d(2026,7,12))).not.toBe('apostles');
 });
});

describe('pinned 2026-2027 calendar dates',()=>{
 it('pins Nayrouz, Nativity and St Anthony',()=>{
  expect(toCoptic(d(2026,9,11))).toEqual({year:1743,month:1,day:1});
  expect(toCoptic(d(2027,1,7))).toEqual({year:1743,month:4,day:29});
  expect(toCoptic(d(2027,1,30))).toEqual({year:1743,month:5,day:22});
  expect(feastsForYear(2026).find(f=>f.id==='nayrouz')?.date).toEqual(d(2026,9,11));
 });
 it('pins Pascha, Lent, Jonah fast and Pentecost 2027',()=>{
  expect(pascha(2027)).toEqual(d(2027,5,2));
  expect(feastsForYear(2027).find(f=>f.id==='lent-start')?.date).toEqual(d(2027,3,8));
  expect(feastsForYear(2027).find(f=>f.id==='pentecost')?.date).toEqual(d(2027,6,20));
  expect(feastsForYear(2027).find(f=>f.id==='ascension')?.date).toEqual(d(2027,6,10));
  expect(feastsForYear(2027).find(f=>f.id==='palm-sunday')?.date).toEqual(d(2027,4,25));
  expect(fastForDate(d(2027,2,22))).toBe('jonah');
  expect(fastForDate(d(2027,2,24))).toBe('jonah');
  expect(fastForDate(d(2027,3,8))).toBe('great-lent');
  expect(fastForDate(d(2027,6,21))).toBe('apostles');
  expect(fastForDate(d(2027,7,11))).toBe('apostles');
  expect(fastForDate(d(2027,7,12))).not.toBe('apostles');
 });
 it('pins fixed feasts and seasonal fasts',()=>{
  const f2027=feastsForYear(2027);
  const on=(id:string)=>f2027.find(f=>f.id===id)?.date;
  expect(on('theophany')).toEqual(d(2027,1,19));
  expect(on('circumcision')).toEqual(d(2027,1,14));
  expect(on('cana')).toEqual(d(2027,1,21));
  expect(on('presentation')).toEqual(d(2027,2,15));
  expect(on('cross-appearance')).toEqual(d(2027,3,19));
  expect(on('annunciation')).toEqual(d(2027,4,7));
  expect(on('entry-egypt')).toEqual(d(2027,6,1));
  expect(on('apostles')).toEqual(d(2027,7,12));
  expect(on('transfiguration')).toEqual(d(2027,8,19));
  expect(on('assumption')).toEqual(d(2027,8,22));
  expect(fastForDate(d(2026,11,25))).toBe('nativity');
  expect(fastForDate(d(2027,1,6))).toBe('nativity');
  expect(fastForDate(d(2027,8,7))).toBe('virgin');
  expect(fastForDate(d(2027,8,21))).toBe('virgin');
  expect(fastForDate(d(2027,8,22))).not.toBe('virgin');
  expect(fastForDate(d(2027,1,18))).toBe('paramoun');
 });
 it('handles the leap year: six Nasie days, Nayrouz a day later',()=>{
  expect(isCopticLeap(1743)).toBe(true);
  expect(daysInCopticMonth(13,1743)).toBe(6);
  expect(daysInCopticMonth(13,1744)).toBe(5);
  expect(toCoptic(d(2027,9,11))).toEqual({year:1743,month:13,day:6});
  expect(toCoptic(d(2027,9,12))).toEqual({year:1744,month:1,day:1});
  expect(feastsForYear(2027).find(f=>f.id==='nayrouz')?.date).toEqual(d(2027,9,12));
 });
 it('keeps the Nativity on 7 January when 29 Koiak is 8 January',()=>{
  expect(toCoptic(d(2028,1,8))).toEqual({year:1744,month:4,day:29});
  expect(feastsForYear(2028).find(f=>f.id==='nativity')?.date).toEqual(d(2028,1,7));
  expect(fastForDate(d(2028,1,6))).toBe('nativity');
  expect(fastForDate(d(2028,1,7))).not.toBe('nativity');
 });
 it('lists upcoming fast periods including one under way',()=>{
  const list=upcomingFasts(d(2026,12,20),200);
  expect(list[0].kind).toBe('nativity');
  expect(list[0].start).toEqual(d(2026,11,25));
  expect(list[0].end).toEqual(d(2027,1,6));
  expect(list.map(f=>f.kind)).toContain('jonah');
  expect(list.map(f=>f.kind)).toContain('great-lent');
  expect(list.map(f=>f.kind)).toContain('apostles');
  const virgin=upcomingFasts(d(2027,7,1),60).find(f=>f.kind==='virgin');
  expect(virgin?.start).toEqual(d(2027,8,7));
  expect(virgin?.end).toEqual(d(2027,8,21));
 });
});
