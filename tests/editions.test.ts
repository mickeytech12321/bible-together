import {describe,it,expect} from 'vitest';
import {chooseEditions,type Edition,type Verse} from '../src/features/bible/editionSelection';
const edition=(id:string,language:'en'|'ar'):Edition=>({id,language,name:id,license:'Public domain',license_url:'https://example.org',publisher:'Test',source_url:'https://example.org'});
const editions=[edition('arb-jesuit-1877','ar'),edition('eng-dra-esther','en'),edition('arb-vd','ar'),edition('eng-webbe','en')];
const v=(translation_id:string):Verse=>({id:translation_id,translation_id,verse_label:'1',verse_order:1,body:'Fixture — not scripture'});
describe('chapter edition availability',()=>{
 it('uses Van Dyck for standard Arabic chapters',()=>expect(chooseEditions(editions,[v('arb-vd'),v('eng-webbe')],'ar').chosen?.id).toBe('arb-vd'));
 it('automatically chooses Jesuit additions when Van Dyck is unavailable',()=>expect(chooseEditions(editions,[v('arb-jesuit-1877')],'ar','arb-vd').chosen?.id).toBe('arb-jesuit-1877'));
 it('chooses the English Esther supplement without mislabelling it WEB',()=>expect(chooseEditions(editions,[v('eng-dra-esther')],'en','eng-webbe').chosen?.id).toBe('eng-dra-esther'));
 it('does not silently substitute another language',()=>expect(chooseEditions(editions,[v('eng-webbe')],'ar').chosen).toBeUndefined());
 it('honors explicit available edition selection',()=>expect(chooseEditions(editions,[v('eng-webbe'),v('eng-dra-esther')],'en','eng-dra-esther').chosen?.id).toBe('eng-dra-esther'));
});
