import {describe,expect,it} from 'vitest';
import {groupVersesByChapter,mergeChapterVerses,isNetworkError,type LibOp,type OfflineVerse} from '../src/lib/offline';
import {mergePendingBookmarks,mergePendingHighlights,mergePendingNotes} from '../src/lib/library';
const v=(id:string,tid:string,ch:string,order:number):OfflineVerse=>({id,translation_id:tid,chapter_id:ch,verse_label:String(order),verse_order:order,body:'x'});
const op=(kind:LibOp['kind'],payload:Record<string,unknown>,id='op1'):LibOp=>({id,userId:'u1',kind,payload,createdAt:1000});
describe('offline Bible grouping',()=>{
 it('groups verses by chapter in verse order',()=>{
  const map=groupVersesByChapter([v('2','en','GEN-1',2),v('1','en','GEN-1',1),v('3','en','GEN-2',1)]);
  expect([...map.keys()]).toEqual(['GEN-1','GEN-2']);
  expect(map.get('GEN-1')!.map(x=>x.id)).toEqual(['1','2']);
 });
 it('merge replaces only the downloaded translation',()=>{
  const merged=mergeChapterVerses([v('a','en','GEN-1',1),v('b','ar','GEN-1',1)],[v('c','en','GEN-1',1)],'en');
  expect(merged.map(x=>x.id).sort()).toEqual(['b','c']);
 });
 it('detects network errors',()=>{Object.defineProperty(navigator,'onLine',{value:true,configurable:true});
  expect(isNetworkError(new TypeError('Failed to fetch'))).toBe(true);
  expect(isNetworkError(new Error('permission denied'))).toBe(false);
 });
});
describe('pending library merge',()=>{
 it('adds pending bookmarks and hides removed ones',()=>{
  const server=[{id:'s1',chapter_id:'GEN-1',verse_label:'1',verse_order:1,created_at:''},{id:'s2',chapter_id:'GEN-1',verse_label:'2',verse_order:2,created_at:''}];
  const merged=mergePendingBookmarks(server,[op('bookmark-add',{chapterId:'EXO-3',verseLabel:'5',verseOrder:5}),op('bookmark-remove',{id:'s1'},'op2')]);
  expect(merged.map(b=>b.id)).toEqual(['local:op1','s2']);
  expect(merged[0].pending).toBe(true);
 });
 it('pending highlight overrides server color',()=>{
  const server=[{id:'h1',chapter_id:'GEN-1',verse_label:'1',verse_order:1,color:'yellow' as const,created_at:''}];
  const merged=mergePendingHighlights(server,[op('highlight-set',{chapterId:'GEN-1',verseLabel:'1',verseOrder:1,color:'pink'})]);
  expect(merged).toHaveLength(1);expect(merged[0].color).toBe('pink');expect(merged[0].pending).toBe(true);
 });
 it('pending notes add, update and delete',()=>{
  const server=[{id:'n1',chapter_id:'GEN-1',verse_label:'1',verse_order:1,body:'old',created_at:'',updated_at:''},{id:'n2',chapter_id:'GEN-1',verse_label:'2',verse_order:2,body:'gone',created_at:'',updated_at:''}];
  const merged=mergePendingNotes(server,[op('note-add',{chapterId:'GEN-1',verseLabel:'3',verseOrder:3,body:'new'}),op('note-update',{id:'n1',body:'edited'},'op2'),op('note-delete',{id:'n2'},'op3')]);
  expect(merged.map(n=>n.body)).toEqual(['new','edited']);
 });
});
