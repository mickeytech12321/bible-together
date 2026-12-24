import {db} from './offline';
import {clearGuestLibrary} from './guestLibrary';
import {clearLastRead} from './readingState';

/* Public Bible text/catalog cache keys are kept; everything else in the
   Dexie cache is treated as private and removed on sign-out. Harmless
   prefs (language, theme, reader font/edition) are kept. */
const PUBLIC_CACHE_PREFIXES=['chapter-verses-v2:','download:','mapping-v2:'];
const PUBLIC_CACHE_KEYS=new Set(['editions','catalog']);
function isPublicCacheKey(key:string){
 return PUBLIC_CACHE_KEYS.has(key)||PUBLIC_CACHE_PREFIXES.some(p=>key.startsWith(p));
}
export async function clearPrivateDeviceData(userId?:string|null):Promise<void>{
 clearGuestLibrary();
 clearLastRead();
 try{localStorage.removeItem('bt-last-daily-notification-date')}catch{/* private mode */}
 try{
  if(userId){
   await db.queue.where('userId').equals(userId).delete();
   await db.libqueue.where('userId').equals(userId).delete();
  }else{
   await db.queue.clear();
   await db.libqueue.clear();
  }
  const keys=await db.cache.toCollection().primaryKeys();
  const privateKeys=keys.filter(k=>!isPublicCacheKey(String(k)));
  if(privateKeys.length)await db.cache.bulkDelete(privateKeys);
 }catch{/* IndexedDB unavailable; localStorage part already done */}
}
