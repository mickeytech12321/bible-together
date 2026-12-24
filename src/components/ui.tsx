import {useEffect,useId,useRef,useState,type ReactNode,type FormEvent} from 'react';
import {Link} from 'react-router-dom';
import {useText} from '../lib/preferences';
export const PASSWORD_MIN_LENGTH=10;
export function Page({title,description,action,children}:{title:string;description?:string;action?:ReactNode;children:ReactNode}){return <div className="page"><header className="page-title"><div><h1>{title}</h1>{description&&<p>{description}</p>}</div>{action}</header>{children}</div>}
export function Card({children,className=''}:{children:ReactNode;className?:string}){return <section className={'panel '+className}>{children}</section>}
export function Empty({children}:{children:ReactNode}){return <Card className="empty">{children}</Card>}
export function Loading(){const{t}=useText();return <p role="status" className="notice">{t('Loading…','جاري التحميل…')}</p>}
export function friendlyErrorMessage(error:unknown,t:(en:string,ar:string)=>string):string{
 const raw=error instanceof Error?error.message:String(error??'');
 if(!raw)return '';
 const m=raw.toLowerCase();
 if(m.includes('invalid login credentials'))return t('Email or password is incorrect.','البريد الإلكتروني أو كلمة المرور غير صحيحة.');
 if(m.includes('email not confirmed'))return t('Please confirm your email first, then sign in.','يرجى تأكيد بريدك الإلكتروني أولًا ثم تسجيل الدخول.');
 if(m.includes('user already registered')||m.includes('already been registered'))return t('An account with this email already exists. Try signing in.','يوجد حساب بهذا البريد الإلكتروني. جرّب تسجيل الدخول.');
 if(m.includes('passwords do not match'))return t('Passwords do not match.','كلمتا المرور غير متطابقتين.');
 if(m.includes('email_address_not_authorized')||m.includes('email address not authorized'))return t('We could not send email to this address yet. Please try again later or contact the app owner.','لم نتمكن من إرسال بريد إلى هذا العنوان بعد. حاول لاحقًا أو تواصل مع صاحب التطبيق.');
 if(m.includes('invalid email')||m.includes('invalid_format')||m.includes('unable to validate email')||m.includes('email_address_invalid')||m.includes('is invalid'))return t('Please enter a valid email address.','يرجى إدخال بريد إلكتروني صحيح.');
 if(m.includes('auth session missing')||m.includes('session missing'))return t('This link has expired or was already used. Request a new one.','انتهت صلاحية هذا الرابط أو استُخدم من قبل. اطلب رابطًا جديدًا.');
 if(m.includes('password should be')||m.includes('weak password')||m.includes('too small')||m.includes('>=8')||m.includes('at least 8'))return t(`Please choose a password of at least ${PASSWORD_MIN_LENGTH} characters.`,`يرجى اختيار كلمة مرور من ${PASSWORD_MIN_LENGTH} أحرف على الأقل.`);
 if(m.includes('rate limit')||m.includes('too many requests')||m.includes('over_email_send_rate_limit'))return t('Too many attempts. Please wait a little and try again.','محاولات كثيرة. يرجى الانتظار قليلًا ثم المحاولة مجددًا.');
 if(m.includes('failed to fetch')||m.includes('networkerror')||m.includes('load failed')||m.includes('network request failed'))return t('Connection problem. Check your internet and try again.','مشكلة في الاتصال. تحقق من الإنترنت وحاول مجددًا.');
 if(m.includes('jwt')||m.includes('session_not_found')||m.includes('refresh token'))return t('Your session has expired. Please sign in again.','انتهت جلستك. يرجى تسجيل الدخول مجددًا.');
 if(/could not|permission denied|violates|relation |column |pgrst|duplicate key|foreign key|does not exist|embed|schema cache|unexpected|internal server|syntax error|permission_denied|row-level security/i.test(raw))return t('Something went wrong on our side. Please try again.','حدث خطأ من جهتنا. يرجى المحاولة مجددًا.');
 return raw.length<=160?raw:t('Something went wrong. Please try again.','حدث خطأ. يرجى المحاولة مجددًا.');
}
export function ErrorNotice({error,onRetry}:{error:unknown;onRetry?:()=>void}){const{t}=useText();if(!error)return null;if(error instanceof Error)console.error(error);return <p role="alert" className="error">{friendlyErrorMessage(error,t)}{onRetry&&<> <button type="button" className="text-link" onClick={onRetry}>{t('Try again','حاول مجددًا')}</button></>}</p>}
export function ButtonLink({to,children,secondary=false}:{to:string;children:ReactNode;secondary?:boolean}){return <Link to={to} className={secondary?'outline-btn':'primary-btn'}>{children}</Link>}
export function Form({children,onSubmit,label}:{children:ReactNode;onSubmit:(form:FormData)=>Promise<void>;label:string}){const [busy,setBusy]=useState(false),[error,setError]=useState('');const{t}=useText();async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setError('');try{await onSubmit(new FormData(e.currentTarget))}catch(e){setError(e instanceof Error?e.message:String(e))}finally{setBusy(false)}}return <form className="stack form" onSubmit={submit}>{children}<ErrorNotice error={error}/><button className="primary-btn" disabled={busy}>{busy?t('Saving…','جاري الحفظ…'):label}</button></form>}
export function Field({label,children}:{label:string;children:ReactNode}){return <label className="field"><span>{label}</span>{children}</label>}
export function Meter({label,value}:{label:string;value:number}){return <div className="meter"><div><span>{label}</span><strong>{value}%</strong></div><progress max={100} value={value}/></div>}

export function ConfirmDialog({open,title,body,confirmLabel,cancelLabel,onConfirm,onCancel,busy=false}:{open:boolean;title:string;body?:string;confirmLabel:string;cancelLabel:string;onConfirm:()=>void;onCancel:()=>void;busy?:boolean}){
 const titleId=useId(),bodyId=useId(),cancelRef=useRef<HTMLButtonElement>(null);
 useEffect(()=>{if(!open)return;cancelRef.current?.focus();const onKey=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!busy)onCancel()};document.addEventListener('keydown',onKey);return()=>document.removeEventListener('keydown',onKey)},[open,busy,onCancel]);
 if(!open)return null;
 return <div className="dialog-backdrop" onClick={()=>{if(!busy)onCancel()}}><div className="dialog" role="alertdialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={body?bodyId:undefined} onClick={e=>e.stopPropagation()}><h2 id={titleId}>{title}</h2>{body&&<p id={bodyId}>{body}</p>}<div className="actions dialog-actions"><button type="button" ref={cancelRef} className="outline-btn" disabled={busy} onClick={onCancel}>{cancelLabel}</button><button type="button" className="danger" disabled={busy} onClick={onConfirm}>{confirmLabel}</button></div></div></div>;
}
