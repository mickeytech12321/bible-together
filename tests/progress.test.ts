import {describe,it,expect} from 'vitest';
import {stats,type Plan} from '../src/lib/data';
const plan:Plan[]=[{id:'d1',scheduled_date:'2026-12-01',journey_plan_chapters:[{chapter_id:'a'}]},{id:'d2',scheduled_date:'2026-12-02',journey_plan_chapters:[]},{id:'d3',scheduled_date:'2026-12-03',journey_plan_chapters:[{chapter_id:'b'}]}];
const complete=(u:string,c:string)=>({user_id:u,chapter_id:c,completed_at:'2026-12-01'});
describe('individual versus scheduled progress',()=>{
 it('counts rest days as zero scheduled chapters',()=>expect(stats(plan,[],['a'],'a','2026-12-02')).toMatchObject({total:2,scheduled:1,personal:0,status:'behind'}));
 it('distinguishes ahead of schedule',()=>expect(stats(plan,[complete('u','a'),complete('u','b')],['u','v'],'u','2026-12-01')).toMatchObject({group:50,personal:100,schedule:50,status:'ahead'}));
 it('deduplicates chapters and keeps members independent',()=>expect(stats(plan,[complete('u','a'),complete('u','a'),complete('v','b')],['u','v'],'u','2026-12-01')).toMatchObject({own:1,personal:50,group:50,status:'on-track'}));
 it('handles empty plans',()=>expect(stats([],[],[],'u','2026-12-01')).toMatchObject({total:0,schedule:0,personal:0,group:0,status:'on-track'}));
});
