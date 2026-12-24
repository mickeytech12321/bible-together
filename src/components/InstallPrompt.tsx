import {useEffect,useState} from 'react';
import {Download,X} from 'lucide-react';
import {useText} from '../lib/preferences';

type BeforeInstallPromptEvent=Event&{
 prompt:()=>Promise<void>;
 userChoice:Promise<{outcome:'accepted'|'dismissed'}>;
};
const DISMISS_KEY='bt-install-dismissed-at';
const DISMISS_DAYS=30;
function isStandalone(){
 return window.matchMedia('(display-mode: standalone)').matches
  ||(navigator as Navigator&{standalone?:boolean}).standalone===true;
}
function recentlyDismissed(){
 try{const at=Number(localStorage.getItem(DISMISS_KEY)||0);
  return at>0&&Date.now()-at<DISMISS_DAYS*24*60*60*1000;}catch{return false}
}
export function InstallPrompt(){
 const{t}=useText();
 const[deferred,setDeferred]=useState<BeforeInstallPromptEvent|null>(null);
 const[hidden,setHidden]=useState(()=>isStandalone()||recentlyDismissed());
 useEffect(()=>{
  if(hidden)return;
  const onPrompt=(e:Event)=>{e.preventDefault();setDeferred(e as BeforeInstallPromptEvent)};
  const onInstalled=()=>{setDeferred(null);setHidden(true)};
  window.addEventListener('beforeinstallprompt',onPrompt);
  window.addEventListener('appinstalled',onInstalled);
  return ()=>{window.removeEventListener('beforeinstallprompt',onPrompt);
   window.removeEventListener('appinstalled',onInstalled);};
 },[hidden]);
 if(hidden||!deferred)return null;
 const dismiss=()=>{try{localStorage.setItem(DISMISS_KEY,String(Date.now()))}catch{/* private mode */}setHidden(true);};
 const install=async()=>{
  await deferred.prompt();
  const choice=await deferred.userChoice;
  setDeferred(null);
  if(choice.outcome==='dismissed')dismiss();else setHidden(true);
 };
 return <div className="install-banner" role="region" aria-label={t('Install app','تثبيت التطبيق')}>
  <Download size={18}/>
  <span>{t('Install Bible Together on this device for quicker access and offline reading.','ثبّت Bible Together على هذا الجهاز لوصول أسرع وقراءة دون اتصال.')}</span>
  <button type="button" className="primary-btn" onClick={()=>void install()}>{t('Install','تثبيت')}</button>
  <button type="button" className="icon-btn" aria-label={t('Dismiss install prompt','إخفاء دعوة التثبيت')} onClick={dismiss}><X size={16}/></button>
 </div>;
}
