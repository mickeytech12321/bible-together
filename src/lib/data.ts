import {publicBible} from './publicBible';
import {supabase} from './supabase';
import type {PostgrestError} from '@supabase/supabase-js';
export function client(){if(!supabase)throw new Error('Supabase is not configured');return supabase}
export function result<T>(r:{data:T;error:PostgrestError|null}):T{if(r.error)throw new Error(r.error.message);return r.data}
export type Profile={id:string;display_name:string;username:string|null;language:'en'|'ar';theme:'light'|'dark'|'system';avatar_url?:string|null};
export type Group={id:string;owner_id:string;name:string;description:string;archived:boolean;avatar:string|null};
export type Member={group_id:string;user_id:string;role:'owner'|'admin'|'member';profiles:Profile|null};
export type Book={id:string;en:string;ar:string;testament:'OT'|'NT';chapter_count:number;addition:boolean;position:number};
export type Journey={id:string;group_id:string;book_id:string;title:string;start_date:string;status:'active'|'paused'|'completed';paused_on:string|null};
export type Plan={id:string;scheduled_date:string;journey_plan_chapters:{chapter_id:string}[]};
export type Progress={user_id:string;chapter_id:string;completed_at:string};
export type Reflection={id:string;group_id:string|null;author_id:string;body:string;kind:string;visibility:'group'|'private';created_at:string;chapter_id:string|null;verse_reference:string|null;journey_id:string|null;pinned_at:string|null;pinned_by:string|null;profiles:Profile|null};
export async function groups(){return result(await client().from('reading_groups').select('*').order('created_at')) as Group[]}
export async function books(){const r=await publicBible<unknown[]>('canon_books',{select:'position,bible_books(id,testament,chapter_count,addition,book_names(language,name))',canon_id:'eq.coptic-orthodox',order:'position.asc'});return (r as unknown as {position:number;bible_books:{id:string;testament:'OT'|'NT';chapter_count:number;addition:boolean;book_names:{language:string;name:string}[]}}[]).map(x=>({...x.bible_books,position:x.position,en:x.bible_books.book_names.find(n=>n.language==='en')?.name||x.bible_books.id,ar:x.bible_books.book_names.find(n=>n.language==='ar')?.name||x.bible_books.id}))}
export async function roster(id:string){return result(await client().from('group_members').select('*,profiles:profiles!group_members_user_id_fkey(*)').eq('group_id',id)) as Member[]}
export async function journeys(group?:string){let q=client().from('group_journeys').select('*').order('created_at',{ascending:false});if(group)q=q.eq('group_id',group);return result(await q) as Journey[]}
export async function rpc<T>(name:string,args:Record<string,unknown>){return result(await client().rpc(name,args)) as T}
export const dateKey=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
export function stats(plan:Plan[],progress:Progress[],people:string[],me:string,today=dateKey()){
 const total=plan.reduce((n,d)=>n+d.journey_plan_chapters.length,0);
 const scheduled=plan.filter(d=>d.scheduled_date<=today).reduce((n,d)=>n+d.journey_plan_chapters.length,0);
 const own=new Set(progress.filter(p=>p.user_id===me).map(p=>p.chapter_id)).size;
 const pct=(n:number)=>total?Math.round(100*n/total):0;
 return {total,scheduled,own,personal:pct(own),schedule:pct(scheduled),group:people.length?Math.round(people.reduce((sum,u)=>sum+pct(new Set(progress.filter(p=>p.user_id===u).map(p=>p.chapter_id)).size),0)/people.length):0,status:own>scheduled?'ahead':own<scheduled?'behind':'on-track'};
}
export type NotificationPrefs={comments?:boolean;reactions?:boolean;mentions?:boolean;reflections?:boolean;journeys?:boolean;journeyProgress?:boolean;dailyCalendar?:boolean;dailyTime?:string};
export const NOTIFICATION_PREF_KEYS:(keyof NotificationPrefs)[]=['comments','reactions','mentions','reflections','journeys'];
export function prefEnabled(prefs:NotificationPrefs|null|undefined,key:keyof NotificationPrefs):boolean{return prefs?.[key]!==false}
export type ReflectionCounts={comments:Map<string,number>;reactions:Map<string,number>};
export function sortReflections(list:Reflection[],counts:ReflectionCounts,mode:'newest'|'encouraged'):Reflection[]{
 return [...list].sort((a,b)=>{
  const pinA=a.pinned_at?1:0,pinB=b.pinned_at?1:0;
  if(pinA!==pinB)return pinB-pinA;
  if(mode==='encouraged'){
   const score=(r:Reflection)=>(counts.reactions.get(r.id)||0)*2+(counts.comments.get(r.id)||0);
   const diff=score(b)-score(a);
   if(diff!==0)return diff;
  }
  return b.created_at.localeCompare(a.created_at);
 });
}
