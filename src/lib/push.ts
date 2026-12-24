// Web Push subscription flow. No-ops gracefully until VITE_VAPID_PUBLIC_KEY
// is set and a sender (Supabase Edge Function) exists.
import {client} from './data';
import {ensureBrowserPermission} from './notifications';

const VAPID_PUBLIC_KEY=(import.meta.env.VITE_VAPID_PUBLIC_KEY as string|undefined)?.trim();

export function pushSupported():boolean{
 return typeof window!=='undefined'
  &&'serviceWorker' in navigator
  &&'PushManager' in window
  &&'Notification' in window;
}
export function pushConfigured():boolean{
 return pushSupported()&&!!VAPID_PUBLIC_KEY;
}
function urlBase64ToUint8Array(base64:string):Uint8Array<ArrayBuffer>{
 const padding='='.repeat((4-(base64.length%4))%4);
 const raw=atob((base64+padding).replace(/-/g,'+').replace(/_/g,'/'));
 const out=new Uint8Array(new ArrayBuffer(raw.length));
 for(let i=0;i<raw.length;i++)out[i]=raw.charCodeAt(i);
 return out;
}
export type PushResult='subscribed'|'unconfigured'|'unsupported'|'denied'|'error';

export async function subscribeToPush(userId:string,lang:string):Promise<PushResult>{
 if(!pushSupported())return 'unsupported';
 if(!VAPID_PUBLIC_KEY)return 'unconfigured';
 if((await ensureBrowserPermission())!=='granted')return 'denied';
 try{
  const reg=await navigator.serviceWorker.ready;
  const sub=(await reg.pushManager.getSubscription())
   ??await reg.pushManager.subscribe({
    userVisibleOnly:true,
    applicationServerKey:urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
   });
  const json=sub.toJSON();
  if(!json.endpoint||!json.keys?.p256dh||!json.keys?.auth)return 'error';
  const {error}=await client().from('push_subscriptions').upsert(
   {user_id:userId,endpoint:json.endpoint,p256dh:json.keys.p256dh,
    auth_key:json.keys.auth,lang,user_agent:navigator.userAgent.slice(0,300),
    updated_at:new Date().toISOString()},
   {onConflict:'endpoint'});
  return error?'error':'subscribed';
 }catch{return 'error'}
}
export async function unsubscribeFromPush():Promise<void>{
 if(!pushSupported())return;
 try{
  const reg=await navigator.serviceWorker.ready;
  const sub=await reg.pushManager.getSubscription();
  if(!sub)return;
  await client().from('push_subscriptions').delete().eq('endpoint',sub.endpoint);
  await sub.unsubscribe();
 }catch{/* best effort */}
}
