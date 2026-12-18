// Generate a transactional import for a rights-verified JSON edition; never fetch or invent verse text.
import {readFileSync} from 'node:fs';
const file=process.argv[2];
if(!file)throw new Error('Usage: node scripts/import-bible.mjs verified-edition.json > edition.sql');
const {translation:t,verses,mappings=[]}=JSON.parse(readFileSync(file,'utf8'));
const required=['id','name','language','publisher','license','license_url','license_status','source_url'];
for(const k of required)if(typeof t?.[k]!=='string'||!t[k].trim())throw new Error('Missing metadata: '+k);
if(!['verified','authorized'].includes(t.license_status)||!['en','ar'].includes(t.language))throw new Error('Verified rights and en/ar required');
for(const k of ['license_url','source_url'])if(new URL(t[k]).protocol!=='https:')throw new Error('HTTPS metadata URL required');
if(!Array.isArray(verses)||!verses.length)throw new Error('Nonempty verses array required');
const lit=s=>{if(typeof s!=='string'||s.includes('\0'))throw new Error('Invalid SQL text');return "'"+s.replaceAll("'","''")+"'"};
const seen=new Set(),orders=new Set();
for(const v of verses){if(!/^[A-Z0-9]+-[1-9][0-9]*$/.test(v.chapter_id)||!v.verse_label?.trim()||!v.body?.trim()||!Number.isInteger(v.verse_order)||v.verse_order<1)throw new Error('Invalid verse record');const k=v.chapter_id+'|'+v.verse_label,o=v.chapter_id+'|'+v.verse_order;if(seen.has(k)||orders.has(o))throw new Error('Duplicate verse reference/order: '+k);seen.add(k);orders.add(o)}
const out=['begin;','set local standard_conforming_strings=on;',`insert into public.bible_translations(${required.join(',')}) values(${required.map(k=>lit(t[k])).join(',')}) on conflict(id) do update set ${required.slice(1).map(k=>k+'=excluded.'+k).join(',')};`];
for(const v of verses)out.push(`insert into public.bible_verses(translation_id,chapter_id,verse_label,verse_order,body) values(${lit(t.id)},${lit(v.chapter_id)},${lit(v.verse_label)},${v.verse_order},${lit(v.body)}) on conflict(translation_id,chapter_id,verse_label) do update set verse_order=excluded.verse_order,body=excluded.body;`);
for(const m of mappings){const lookup=v=>`(select id from public.bible_verses where translation_id=${lit(v.translation_id)} and chapter_id=${lit(v.chapter_id)} and verse_label=${lit(v.verse_label)})`;out.push(`insert into public.bible_verse_mappings(source_verse_id,target_verse_id) values(${lookup(m.source)},${lookup(m.target)}) on conflict do nothing;`)}
out.push('commit;');console.log(out.join('\n'));
