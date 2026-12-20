/** Public scripture reads deliberately do not share the authenticated session client. */
type Table='canon_books'|'bible_translations'|'bible_verses'|'bible_verse_mappings';
const url=import.meta.env.VITE_SUPABASE_URL as string|undefined;
const key=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string|undefined;
export async function publicBible<T>(table:Table,params:Record<string,string>):Promise<T>{
 if(!url||!key)throw new Error('Bible content service is not configured');
 const sameOrigin=typeof location!=='undefined'&&location.hostname.endsWith('.vercel.app');
 const endpoint=sameOrigin?'/bible-data/'+table:url+'/rest/v1/'+table;
 const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),25000);
 try{
  const response=await fetch(endpoint+'?'+new URLSearchParams(params),{headers:{apikey:key,Accept:'application/json'},signal:controller.signal});
  if(!response.ok)throw new Error('Bible content request failed ('+response.status+')');
  return await response.json() as T;
 }finally{clearTimeout(timer)}
}
