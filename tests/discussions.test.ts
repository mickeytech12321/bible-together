import {describe,expect,it} from 'vitest';
import {prefEnabled,sortReflections,type Reflection} from '../src/lib/data';
const r=(id:string,created:string,pinned:string|null=null):Reflection=>({id,group_id:'g',author_id:'a',body:'x',kind:'insight',visibility:'group',created_at:created,chapter_id:null,verse_reference:null,journey_id:null,pinned_at:pinned,pinned_by:null,profiles:null});
describe('sortReflections',()=>{
 it('puts pinned first, then newest',()=>{
  const list=[r('1','2026-12-20T10:00:00Z'),r('2','2026-12-19T10:00:00Z','2026-12-20T09:00:00Z'),r('3','2026-12-20T11:00:00Z')];
  expect(sortReflections(list,{comments:new Map(),reactions:new Map()},'newest').map(x=>x.id)).toEqual(['2','3','1']);
 });
 it('ranks most encouraged by reactions and comments',()=>{
  const list=[r('1','2026-12-20T10:00:00Z'),r('2','2026-12-20T09:00:00Z')];
  const counts={comments:new Map([['2',3]]),reactions:new Map([['1',1]])};
  expect(sortReflections(list,counts,'encouraged').map(x=>x.id)).toEqual(['2','1']);
 });
});
describe('prefEnabled',()=>{
 it('defaults to enabled when unset',()=>{expect(prefEnabled({},'comments')).toBe(true);expect(prefEnabled(null,'mentions')).toBe(true)});
 it('respects explicit false',()=>{expect(prefEnabled({comments:false},'comments')).toBe(false);expect(prefEnabled({comments:false},'reactions')).toBe(true)});
});
