import {useRef,useState} from 'react';
import {useText} from '../../lib/preferences';

export type MentionMember={username:string|null;display_name:string};

/* Textarea with @username autocomplete for group members. Inserts
   "@username " — the DB trigger parses that shape and notifies. */
export function MentionTextarea({name,members,required=false,maxLength,rows,defaultValue=''}:{
 name:string;members:MentionMember[];required?:boolean;maxLength?:number;rows?:number;defaultValue?:string;
}){
 const{t}=useText();
 const[value,setValue]=useState(defaultValue);
 const[query,setQuery]=useState<string|null>(null);
 const ref=useRef<HTMLTextAreaElement>(null);
 const options=query===null?[]:members.filter(m=>m.username&&m.username.startsWith(query)).slice(0,6);
 function onChange(next:string,caret:number){
  setValue(next);
  const before=next.slice(0,caret);
  const match=/(?:^|\s)@([a-z0-9_]{0,24})$/.exec(before);
  setQuery(match?match[1]:null);
 }
 function pick(username:string){
  const el=ref.current;if(!el)return;
  const caret=el.selectionStart??value.length;
  const before=value.slice(0,caret).replace(/@([a-z0-9_]{0,24})$/,'@'+username+' ');
  const next=before+value.slice(caret);
  setValue(next);setQuery(null);
  requestAnimationFrame(()=>{el.focus();el.setSelectionRange(before.length,before.length)});
 }
 return <span className="mention-field">
  <textarea ref={ref} name={name} required={required} maxLength={maxLength} rows={rows} value={value}
   onChange={e=>onChange(e.target.value,e.target.selectionStart??e.target.value.length)}
   onBlur={()=>setTimeout(()=>setQuery(null),150)}/>
  {options.length>0&&<span className="mention-menu" role="listbox" aria-label={t('Mention a member','اذكر عضوًا')}>
   {options.map(m=><button key={m.username} type="button" className="mention-option" onMouseDown={e=>{e.preventDefault();pick(m.username!)}}>
    <strong>@{m.username}</strong><small>{m.display_name}</small>
   </button>)}
  </span>}
 </span>;
}
