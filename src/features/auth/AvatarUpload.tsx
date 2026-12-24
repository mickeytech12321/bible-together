import {useState} from 'react';
import {useQueryClient} from '@tanstack/react-query';
import {client,result} from '../../lib/data';
import {useText} from '../../lib/preferences';
import {ErrorNotice,Field} from '../../components/ui';
import {useAuth} from './context';

/* Profile photo: public avatars bucket under <uid>/avatar.<ext>,
   public URL stored on profiles.avatar_url. */
export function AvatarUpload(){
 const{session,profile}=useAuth(),{t}=useText(),qc=useQueryClient();
 const[busy,setBusy]=useState(false),[error,setError]=useState('');
 if(!session)return null;
 async function onFile(file:File|undefined){
  if(!file||!session)return;
  setError('');
  if(!file.type.startsWith('image/')){setError(t('Please choose an image file.','يرجى اختيار ملف صورة.'));return}
  if(file.size>2*1024*1024){setError(t('Image must be 2 MB or smaller.','يجب أن تكون الصورة 2 ميجابايت أو أقل.'));return}
  if(!profile){setError(t('Save your profile first, then add a photo.','احفظ ملفك أولًا ثم أضف صورة.'));return}
  setBusy(true);
  try{
   const ext=(file.name.split('.').pop()||'jpg').toLowerCase().replace(/[^a-z0-9]/g,'')||'jpg';
   const path=session.user.id+'/avatar.'+ext;
   const up=await client().storage.from('avatars').upload(path,file,{upsert:true,contentType:file.type});
   if(up.error)throw up.error;
   const {data}=client().storage.from('avatars').getPublicUrl(path);
   result(await client().from('profiles').update({avatar_url:data.publicUrl+'?v='+Date.now()}).eq('id',session.user.id));
   await qc.invalidateQueries({queryKey:['profile']});
  }catch(e){setError(e instanceof Error?e.message:String(e))}finally{setBusy(false)}
 }
 return <Field label={t('Profile photo','صورة الملف الشخصي')}>
  <span className="list-row">
   <span className="avatar">{profile?.avatar_url?<img src={profile.avatar_url} alt=""/>:(profile?.display_name?.[0]||'?')}</span>
   <input type="file" accept="image/*" disabled={busy||!profile} onChange={e=>void onFile(e.target.files?.[0])}/>
  </span>
  {busy&&<small>{t('Uploading…','جاري الرفع…')}</small>}
  <ErrorNotice error={error}/>
 </Field>;
}
