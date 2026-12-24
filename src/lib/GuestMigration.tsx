import {useEffect,useRef,useState} from 'react';
import {useQueryClient} from '@tanstack/react-query';
import {useAuth} from '../features/auth/context';
import {client,result} from './data';
import {readGuestLibrary,removeGuestItems} from './guestLibrary';
import {listNotes} from './library';
import {useText} from './preferences';

/* One-time import of guest-saved verses into the account after sign-in.
   Bookmarks/highlights upsert ignoreDuplicates (account copy wins); notes
   dedupe on chapter+label+body. Guest items removed only after all writes
   succeed, so a failure retries safely on next sign-in. */
const inFlight=new Set<string>();

export async function migrateGuestLibrary(userId:string):Promise<number>{
 if(inFlight.has(userId))return 0;
 const guest=readGuestLibrary();
 const total=guest.bookmarks.length+guest.highlights.length+guest.notes.length;
 if(total===0)return 0;
 inFlight.add(userId);
 try{
  if(guest.bookmarks.length)result(await client().from('verse_bookmarks').upsert(
   guest.bookmarks.map(b=>({user_id:userId,chapter_id:b.chapter_id,verse_label:b.verse_label,verse_order:b.verse_order})),
   {onConflict:'user_id,chapter_id,verse_label',ignoreDuplicates:true}));
  if(guest.highlights.length)result(await client().from('verse_highlights').upsert(
   guest.highlights.map(h=>({user_id:userId,chapter_id:h.chapter_id,verse_label:h.verse_label,verse_order:h.verse_order,color:h.color})),
   {onConflict:'user_id,chapter_id,verse_label',ignoreDuplicates:true}));
  if(guest.notes.length){
   const existing=new Set((await listNotes()).map(n=>n.chapter_id+'|'+n.verse_label+'|'+n.body.trim()));
   const fresh=guest.notes.filter(n=>!existing.has(n.chapter_id+'|'+n.verse_label+'|'+n.body.trim()));
   if(fresh.length)result(await client().from('verse_notes').insert(
    fresh.map(n=>({user_id:userId,chapter_id:n.chapter_id,verse_label:n.verse_label,verse_order:n.verse_order,body:n.body}))));
  }
  removeGuestItems({bookmarks:guest.bookmarks.map(b=>b.id),highlights:guest.highlights.map(h=>h.id),notes:guest.notes.map(n=>n.id)});
  return total;
 }finally{inFlight.delete(userId)}
}

export function GuestMigrationSync(){
 const{session,profile}=useAuth(),{t}=useText(),qc=useQueryClient();
 const[migrated,setMigrated]=useState(0);
 const attempted=useRef('');
 useEffect(()=>{
  const uid=session?.user.id;
  if(!uid||!profile||attempted.current===uid)return;
  attempted.current=uid;
  migrateGuestLibrary(uid).then(n=>{
   if(n>0){setMigrated(n);void qc.invalidateQueries({queryKey:['bookmarks']});void qc.invalidateQueries({queryKey:['highlights']});void qc.invalidateQueries({queryKey:['notes']})}
  }).catch(()=>{attempted.current=''});
 },[session?.user.id,profile,qc]);
 if(!migrated)return null;
 return <p className="notice" role="status">{t(`We moved ${migrated} saved item(s) from this device into your account.`,`نقلنا ${migrated} عنصر محفوظ من هذا الجهاز إلى حسابك.`)} <button type="button" className="text-link" onClick={()=>setMigrated(0)}>{t('Dismiss','إخفاء')}</button></p>;
}
