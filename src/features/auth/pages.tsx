import {useEffect,useState,useContext} from 'react';
import {Link,Navigate,useLocation,useNavigate} from 'react-router-dom';
import {useQueryClient} from '@tanstack/react-query';
import {useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {z} from 'zod';
import {BookOpen} from 'lucide-react';
import {client,result} from '../../lib/data';
import {Preferences,useText} from '../../lib/preferences';
import {Card,ErrorNotice,Field,Form,Loading,Page} from '../../components/ui';
import {useAuth} from './context';
const authSchema=z.object({email:z.email(),password:z.string().min(8)});
export function AuthPage({mode}:{mode:'login'|'register'|'forgot'|'reset'}){
 const {t}=useText(),{session}=useAuth(),nav=useNavigate(),location=useLocation(),[message,setMessage]=useState(''),[error,setError]=useState('');
 const form=useForm<z.infer<typeof authSchema>>({resolver:zodResolver(authSchema),defaultValues:{email:'',password:''}});
 const title=mode==='login'?t('Welcome back','مرحبًا بعودتك'):mode==='register'?t('Create your account','إنشاء حساب'):mode==='forgot'?t('Reset your password','استعادة كلمة المرور'):t('Choose a new password','اختر كلمة مرور جديدة');
 const next=typeof location.state?.from==='string'&&location.state.from.startsWith('/')&&!location.state.from.startsWith('//')?location.state.from:'/dashboard';
 const submit=form.handleSubmit(async values=>{setError('');setMessage('');try{const s=client();if(mode==='register'){const r=await s.auth.signUp({email:values.email,password:values.password,options:{emailRedirectTo:window.location.origin+'/onboarding'}});if(r.error)throw r.error;if(!r.data.session)setMessage(t('Check your email to confirm your account.','تحقق من بريدك الإلكتروني لتأكيد حسابك.'));else nav('/onboarding',{replace:true})}else{const r=await s.auth.signInWithPassword(values);if(r.error)throw r.error;nav(next,{replace:true})}}catch(e){setError(e instanceof Error?e.message:String(e))}});
 if(session&&(mode==='login'||mode==='register'))return <Navigate to={next} replace/>;
 return <div className="auth-page"><Card><BookOpen size={34}/><h1>{title}</h1>
 {mode==='forgot'||mode==='reset'?<Form label={mode==='forgot'?t('Send reset link','إرسال رابط الاستعادة'):t('Save password','حفظ كلمة المرور')} onSubmit={async f=>{if(mode==='forgot'){const r=await client().auth.resetPasswordForEmail(String(f.get('email')),{redirectTo:window.location.origin+'/auth/reset-password'});if(r.error)throw r.error;setMessage(t('If the account exists, check your email.','إن كان الحساب موجودًا، تحقق من بريدك.'))}else{const r=await client().auth.updateUser({password:String(f.get('password'))});if(r.error)throw r.error;nav('/dashboard')}}}>{mode==='forgot'?<Field label={t('Email address','البريد الإلكتروني')}><input name="email" type="email" required autoComplete="email"/></Field>:<Field label={t('New password','كلمة المرور الجديدة')}><input name="password" required minLength={8} type="password" autoComplete="new-password"/></Field>}</Form>:<form className="stack form" onSubmit={submit}><Field label={t('Email address','البريد الإلكتروني')}><input {...form.register('email')} type="email" autoComplete="email" required/></Field><Field label={t('Password','كلمة المرور')}><input {...form.register('password')} type="password" minLength={8} autoComplete={mode==='login'?'current-password':'new-password'} required/></Field><ErrorNotice error={form.formState.errors.email?.message||form.formState.errors.password?.message||error}/><button className="primary-btn" disabled={form.formState.isSubmitting}>{form.formState.isSubmitting?t('Please wait…','انتظر قليلًا…'):mode==='login'?t('Sign in','تسجيل الدخول'):t('Create account','إنشاء حساب')}</button></form>}
 {message&&<p className="notice" role="status">{message}</p>}
 <div className="auth-links"><Link to={mode==='login'?'/auth/register':'/auth/login'}>{mode==='login'?t('Create an account','إنشاء حساب'):t('Back to sign in','العودة لتسجيل الدخول')}</Link>{mode==='login'&&<Link to="/auth/forgot-password">{t('Forgot password?','نسيت كلمة المرور؟')}</Link>}</div></Card></div>
}
export function ProfileForm({onboarding=false}:{onboarding?:boolean}){
 const {session,profile,profileLoading}=useAuth(),{lang,theme}=useContext(Preferences),{t}=useText(),qc=useQueryClient(),nav=useNavigate(),loc=useLocation();
 if(profileLoading)return <Loading/>;
 return <Page title={onboarding?t('Make yourself at home','أهلًا بك'):t('Account settings','إعدادات الحساب')} description={t('Choose how your friends will see you.','اختر كيف سيظهر حسابك لأصدقائك.')}><Card><Form label={t('Save profile','حفظ الملف الشخصي')} onSubmit={async f=>{if(!session)throw new Error('Authentication required');const payload={id:session.user.id,display_name:String(f.get('display_name')).trim(),username:String(f.get('username')).trim().toLowerCase(),language:lang,theme};if(profile)result(await client().from('profiles').update({display_name:payload.display_name,username:payload.username,language:lang,theme}).eq('id',payload.id));else result(await client().from('profiles').insert(payload));await qc.invalidateQueries({queryKey:['profile']});if(onboarding)nav(typeof loc.state?.from==='string'&&loc.state.from.startsWith('/')&&!loc.state.from.startsWith('//')?loc.state.from:'/dashboard')}}><Field label={t('Display name','الاسم المعروض')}><input name="display_name" required maxLength={80} defaultValue={profile?.display_name}/></Field><Field label={t('Unique username','اسم المستخدم المميز')}><input name="username" required pattern="[a-z0-9_]{3,24}" dir="ltr" defaultValue={profile?.username||''} placeholder="your_name"/></Field></Form></Card></Page>
}
export function RecoveryListener(){const nav=useNavigate();useEffect(()=>{const{data:{subscription}}=client().auth.onAuthStateChange(e=>{if(e==='PASSWORD_RECOVERY')nav('/auth/reset-password')});return()=>subscription.unsubscribe()},[nav]);return null}
