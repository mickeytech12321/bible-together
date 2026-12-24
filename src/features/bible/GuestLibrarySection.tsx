import {Link} from 'react-router-dom';
import {Bookmark,Highlighter,NotebookPen,Trash2} from 'lucide-react';
import {useText} from '../../lib/preferences';
import {Card} from '../../components/ui';
import {removeGuestBookmark,removeGuestHighlight,removeGuestNote,useGuestLibrary} from '../../lib/guestLibrary';

export function GuestLibrarySection(){
 const {t}=useText();
 const guest=useGuestLibrary();
 const total=guest.bookmarks.length+guest.highlights.length+guest.notes.length;
 if(total===0)return null;
 return <Card>
  <h2>{t('Saved on this device','محفوظ على هذا الجهاز')}</h2>
  <p>{t('Bookmarks, highlights and notes you saved without an account live only in this browser. Sign in to keep them across devices.','الإشارات والتمييزات والملاحظات التي حفظتها دون حساب موجودة في هذا المتصفح فقط. سجّل الدخول لحفظها على كل أجهزتك.')}</p>
  {guest.bookmarks.map(b=><div key={b.id} className="selection-actions">
   <Bookmark size={15}/>
   <Link to={'/read/'+b.chapter_id}><strong>{b.reference}</strong></Link>
   <span>{b.body}</span>
   <button className="icon-btn" aria-label={t('Remove bookmark','حذف الإشارة')} onClick={()=>removeGuestBookmark(b.id)}><Trash2 size={15}/></button>
  </div>)}
  {guest.highlights.map(h=><div key={h.id} className="selection-actions">
   <Highlighter size={15}/>
   <Link to={'/read/'+h.chapter_id}><strong>{h.reference}</strong></Link>
   <span className={'hl-'+h.color}>{h.body}</span>
   <button className="icon-btn" aria-label={t('Remove highlight','حذف التمييز')} onClick={()=>removeGuestHighlight(h.id)}><Trash2 size={15}/></button>
  </div>)}
  {guest.notes.map(n=><div key={n.id} className="selection-actions">
   <NotebookPen size={15}/>
   <Link to={'/read/'+n.chapter_id}><strong>{n.reference}</strong></Link>
   <span>{n.body}</span>
   <button className="icon-btn" aria-label={t('Delete note','حذف الملاحظة')} onClick={()=>removeGuestNote(n.id)}><Trash2 size={15}/></button>
  </div>)}
 </Card>;
}
