import {useState,type ReactNode,type FormEvent} from 'react';
import {Link} from 'react-router-dom';
import {useText} from '../lib/preferences';
export function Page({title,description,action,children}:{title:string;description?:string;action?:ReactNode;children:ReactNode}){return <div className="page"><header className="page-title"><div><h1>{title}</h1>{description&&<p>{description}</p>}</div>{action}</header>{children}</div>}
export function Card({children,className=''}:{children:ReactNode;className?:string}){return <section className={'panel '+className}>{children}</section>}
export function Empty({children}:{children:ReactNode}){return <Card className="empty">{children}</Card>}
export function Loading(){const{t}=useText();return <p role="status" className="notice">{t('Loading…','جاري التحميل…')}</p>}
export function ErrorNotice({error}:{error:unknown}){return error?<p role="alert" className="error">{error instanceof Error?error.message:String(error)}</p>:null}
export function ButtonLink({to,children,secondary=false}:{to:string;children:ReactNode;secondary?:boolean}){return <Link to={to} className={secondary?'outline-btn':'primary-btn'}>{children}</Link>}
export function Form({children,onSubmit,label}:{children:ReactNode;onSubmit:(form:FormData)=>Promise<void>;label:string}){const [busy,setBusy]=useState(false),[error,setError]=useState('');const{t}=useText();async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setError('');try{await onSubmit(new FormData(e.currentTarget))}catch(e){setError(e instanceof Error?e.message:String(e))}finally{setBusy(false)}}return <form className="stack form" onSubmit={submit}>{children}<ErrorNotice error={error}/><button className="primary-btn" disabled={busy}>{busy?t('Saving…','جاري الحفظ…'):label}</button></form>}
export function Field({label,children}:{label:string;children:ReactNode}){return <label className="field"><span>{label}</span>{children}</label>}
export function Meter({label,value}:{label:string;value:number}){return <div className="meter"><div><span>{label}</span><strong>{value}%</strong></div><progress max={100} value={value}/></div>}
