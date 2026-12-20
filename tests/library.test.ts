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
