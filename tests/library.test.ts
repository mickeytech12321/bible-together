import {describe,it,expect} from 'vitest';
import {escapeIlike,isLibraryUnavailable,parseChapterId,referenceLabel} from '../src/lib/library';
import {safeNextPath} from '../src/features/auth/pages';
describe('personal library helpers',()=>{
 it('parses chapter ids',()=>{
  expect(parseChapterId('GEN-1')).toEqual({code:'GEN',number:1});
  expect(parseChapterId('1SA-17')).toEqual({code:'1SA',number:17});
  expect(parseChapterId('nonsense')).toBeNull();
 });
 it('formats references with and without book names',()=>{
  expect(referenceLabel('GEN-1','3','Genesis')).toBe('Genesis 1:3');
  expect(referenceLabel('GEN-1','3')).toBe('GEN 1:3');
 });
 it('escapes ilike wildcards',()=>{
  expect(escapeIlike(' 100%_sure\\ ')).toBe('100\\%\\_sure\\\\');
 });
 it('detects a not-yet-applied library migration',()=>{
  expect(isLibraryUnavailable(new Error("Could not find the table 'public.verse_bookmarks' in the schema cache"))).toBe(true);
  expect(isLibraryUnavailable(new Error('permission denied'))).toBe(false);
 });
});
describe('safe return paths',()=>{
 it('allows internal paths only',()=>{
  expect(safeNextPath('/reflections/abc')).toBe('/reflections/abc');
  expect(safeNextPath('//evil.example')).toBe('/dashboard');
  expect(safeNextPath('https://evil.example')).toBe('/dashboard');
  expect(safeNextPath('/auth/login')).toBe('/dashboard');
  expect(safeNextPath(undefined)).toBe('/dashboard');
 });
});

import {buildLibraryExport,normalizeArabic,parseLibraryExport} from '../src/lib/library';
describe('normalizeArabic',()=>{
 it('strips diacritics and tatweel',()=>{expect(normalizeArabic('الْبَدْء')).toBe(normalizeArabic('البدء'));expect(normalizeArabic('البدـــء')).toBe('البدء')});
 it('unifies alef forms and maksura',()=>{expect(normalizeArabic('إبراهيم')).toBe(normalizeArabic('ابراهيم'));expect(normalizeArabic('موسى')).toBe(normalizeArabic('موسي'))});
 it('lowercases Latin text',()=>{expect(normalizeArabic('In The Beginning')).toBe('in the beginning')});
});
describe('library export/import',()=>{
 const data=buildLibraryExport(
  [{id:'1',chapter_id:'GEN-1',verse_label:'1',verse_order:1,created_at:''}],
  [{id:'2',chapter_id:'GEN-1',verse_label:'2',verse_order:2,color:'blue',created_at:''}],
  [{id:'3',chapter_id:'PSA-23',verse_label:'1',verse_order:1,body:'note',created_at:'',updated_at:''}],
  new Date('2026-12-20T00:00:00Z'));
 it('round-trips through JSON',()=>{
  const parsed=parseLibraryExport(JSON.stringify(data));
  expect(parsed?.bookmarks).toEqual([{chapter_id:'GEN-1',verse_label:'1',verse_order:1}]);
  expect(parsed?.highlights[0].color).toBe('blue');
  expect(parsed?.notes[0].body).toBe('note');
 });
 it('rejects foreign or malformed files',()=>{
  expect(parseLibraryExport('not json')).toBeNull();
  expect(parseLibraryExport(JSON.stringify({app:'other',version:1}))).toBeNull();
 });
 it('drops invalid entries',()=>{
  const bad={app:'bible-together',version:1,bookmarks:[{chapter_id:'NOPE',verse_label:'1',verse_order:1},{chapter_id:'GEN-1',verse_label:'x',verse_order:1}],highlights:[{chapter_id:'GEN-1',verse_label:'1',verse_order:1,color:'orange'}],notes:[{chapter_id:'GEN-1',verse_label:'1',verse_order:1,body:''}]};
  const parsed=parseLibraryExport(JSON.stringify(bad));
  expect(parsed?.bookmarks).toEqual([]);expect(parsed?.highlights).toEqual([]);expect(parsed?.notes).toEqual([]);
 });
});
