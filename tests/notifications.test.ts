import {afterEach,describe,expect,it,vi} from 'vitest';

// Worker B's dailyCalendar module is mocked so these tests are deterministic
// and independent of its content; the contract shape is what matters here.
vi.mock('../src/lib/dailyCalendar',()=>({
 dailyCalendarContent:(date:Date,lang:string)=>({title:'Daily '+lang,body:'Body '+date.toISOString().slice(0,10),url:'/calendar'}),
 nextDailyContents:(from:Date,days:number,lang:string)=>Array.from({length:days},(_,i)=>{
  const d=new Date(from);d.setDate(d.getDate()+i);
  const key=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  return {date:key,title:'Daily '+lang+' '+key,body:'Body',url:'/calendar'};
 }),
}));

import {
 isDailyDue,localDateKey,mergePrefs,nextDailyAt,nextDailyDelayMs,normalizeDailyTime,
 notificationText,prefBool,resolvePrefs,type NotificationRow,
} from '../src/lib/notifications';
import {isNativeApp,scheduleNativeDaily,showNativeNotification} from '../src/lib/nativeBridge';

const row=(patch:Partial<NotificationRow>):NotificationRow=>({
 id:'n1',kind:'comment',created_at:'2026-12-23T08:00:00Z',read_at:null,...patch,
});

describe('notificationText: new kinds EN/AR',()=>{
 it('journey_progress with actor, pct and counts',()=>{
  const r=row({kind:'journey_progress',journey_id:'j1',actor_id:'a1',metadata:{pct:40,done:8,total:20}});
  const en=notificationText(r,'en','Mina');
  expect(en.title).toBe('Journey progress');
  expect(en.body).toContain('Mina');
  expect(en.body).toContain('8 of 20');
  expect(en.body).toContain('40%');
  expect(en.url).toBe('/journeys/j1');
  const ar=notificationText(r,'ar','مينا');
  expect(ar.title).toBe('تقدم في الرحلة');
  expect(ar.body).toContain('مينا');
  expect(ar.body).toContain('40%');
 });
 it('journey_milestone / member_finished / encouragement',()=>{
  expect(notificationText(row({kind:'journey_milestone',journey_id:'j1',metadata:{pct:50}}),'en','Mina').body).toContain('milestone');
  expect(notificationText(row({kind:'journey_milestone',journey_id:'j1'}),'ar').title).toBe('إنجاز في الرحلة');
  expect(notificationText(row({kind:'journey_member_finished',journey_id:'j1'}),'en','Mina').body).toContain('Mina finished');
  expect(notificationText(row({kind:'journey_member_finished',journey_id:'j1'}),'ar','مينا').body).toContain('أنهى مينا');
  expect(notificationText(row({kind:'journey_encouragement',journey_id:'j1'}),'en','Mina').title).toBe('Encouragement');
  expect(notificationText(row({kind:'journey_encouragement',journey_id:'j1'}),'ar').title).toBe('كلمة تشجيع');
 });
 it('daily_calendar links to /calendar and carries the date',()=>{
  const r=row({kind:'daily_calendar',metadata:{scheduled_date:'2026-12-25'}});
  expect(notificationText(r,'en').url).toBe('/calendar');
  expect(notificationText(r,'en').body).toContain('2026-12-25');
  expect(notificationText(r,'ar').title).toBe('تقويم اليوم');
 });
 it('existing kinds still resolve with sensible urls',()=>{
  expect(notificationText(row({kind:'comment',reflection_id:'r1'}),'en','Mina').url).toBe('/reflections/r1');
  expect(notificationText(row({kind:'mention',reflection_id:'r1'}),'ar','مينا').title).toBe('تمت الإشارة إليك');
  expect(notificationText(row({kind:'journey_completed',journey_id:'j1'}),'en').title).toBe('Journey finished');
  expect(notificationText(row({kind:'chapter_completed',chapter_id:'GEN.1'}),'en').url).toBe('/read/GEN.1');
  expect(notificationText(row({kind:'something_new'}),'en').url).toBe('/notifications');
 });
});

describe('prefs helpers',()=>{
 it('defaults: booleans true, dailyTime 08:00',()=>{
  const p=resolvePrefs(null);
  expect(p.journeyProgress).toBe(true);
  expect(p.dailyCalendar).toBe(true);
  expect(p.dailyTime).toBe('08:00');
  expect(prefBool({comments:false},'comments')).toBe(false);
  expect(prefBool({},'mentions')).toBe(true);
 });
 it('normalizeDailyTime validates HH:MM',()=>{
  expect(normalizeDailyTime('07:30')).toBe('07:30');
  expect(normalizeDailyTime('23:59')).toBe('23:59');
  expect(normalizeDailyTime('24:00')).toBe('08:00');
  expect(normalizeDailyTime('8am')).toBe('08:00');
  expect(normalizeDailyTime(undefined)).toBe('08:00');
  expect(normalizeDailyTime(800)).toBe('08:00');
 });
 it('mergePrefs preserves unknown keys and normalizes dailyTime',()=>{
  const merged=mergePrefs({comments:false,futureKey:'keep-me'},{dailyCalendar:false,dailyTime:'bogus'});
  expect(merged.comments).toBe(false);
  expect(merged.futureKey).toBe('keep-me');
  expect(merged.dailyCalendar).toBe(false);
  expect(merged.dailyTime).toBe('08:00');
 });
});

describe('daily timing + dedupe',()=>{
 const at=(h:number,m=0,day=23)=>new Date(2026,11,day,h,m,0,0);
 it('nextDailyAt: later today, else tomorrow',()=>{
  expect(nextDailyAt(at(7),'08:00')).toEqual(at(8));
  expect(nextDailyAt(at(9),'08:00')).toEqual(at(8,0,24));
  // Exactly at the time: strictly-after rule pushes to tomorrow; the
  // catch-up path (isDailyDue) is what fires it on open.
  expect(nextDailyAt(at(8),'08:00')).toEqual(at(8,0,24));
  expect(nextDailyAt(at(23,30),'00:15')).toEqual(new Date(2026,11,24,0,15));
 });
 it('nextDailyDelayMs',()=>{
  expect(nextDailyDelayMs(at(7),'08:00')).toBe(60*60*1000);
  expect(nextDailyDelayMs(at(8,30),'08:00')).toBe(23.5*60*60*1000);
 });
 it('isDailyDue: past time and not shown today',()=>{
  expect(isDailyDue(at(9),'08:00',null)).toBe(true);
  expect(isDailyDue(at(8),'08:00',null)).toBe(true);
  expect(isDailyDue(at(7,59),'08:00',null)).toBe(false);
  expect(isDailyDue(at(9),'08:00',localDateKey(at(9)))).toBe(false); // dedupe
  expect(isDailyDue(at(9),'08:00','2026-12-22')).toBe(true); // yesterday's mark
 });
 it('localDateKey uses local calendar fields',()=>{
  expect(localDateKey(new Date(2026,0,5,23,59))).toBe('2026-01-05');
 });
});

describe('native bridge wrapper',()=>{
 afterEach(()=>{vi.unstubAllGlobals()});
 it('is a safe no-op on web',()=>{
  vi.stubGlobal('window',{});
  expect(isNativeApp()).toBe(false);
  expect(showNativeNotification({title:'t',body:'b'})).toBe(false);
  expect(scheduleNativeDaily({},'en')).toBe(false);
 });
 it('sends stringified JSON payloads to the bridge',()=>{
  const calls:Record<string,string>={};
  vi.stubGlobal('window',{BibleTogetherNative:{
   isNative:()=>'true',
   requestNotificationPermission:()=>'granted',
   showNotification:(json:string)=>{calls.show=json},
   scheduleDaily:(json:string)=>{calls.schedule=json},
   cancelDaily:()=>{calls.cancel='yes'},
   getNotificationPermission:()=>'granted',
  }});
  expect(isNativeApp()).toBe(true);
  expect(showNativeNotification({id:'x1',title:'Hi',body:'Body',url:'/calendar'})).toBe(true);
  expect(JSON.parse(calls.show)).toEqual({id:'x1',title:'Hi',body:'Body',url:'/calendar'});
  expect(scheduleNativeDaily({dailyTime:'07:30'},'ar')).toBe(true);
  const payload=JSON.parse(calls.schedule) as {time:string;lang:string;items:{date:string;title:string}[]};
  expect(payload.time).toBe('07:30');
  expect(payload.lang).toBe('ar');
  expect(payload.items).toHaveLength(30);
  expect(payload.items[0].date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  // Pref off cancels instead of scheduling.
  expect(scheduleNativeDaily({dailyCalendar:false},'en')).toBe(true);
  expect(calls.cancel).toBe('yes');
 });
});
