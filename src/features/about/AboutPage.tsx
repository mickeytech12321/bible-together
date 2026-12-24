import {useEffect} from 'react';
import {Link,useLocation} from 'react-router-dom';
import {BookOpen,Mail} from 'lucide-react';
import {useText} from '../../lib/preferences';
import {Card,Page} from '../../components/ui';

/* TODO(Mickey): replace with the real contact email, then rebuild.
   While the placeholder is in place the page shows a coming-soon note. */
export const CONTACT_EMAIL='REPLACE_WITH_CONTACT_EMAIL';

export function AboutPage(){
 const{t}=useText();
 const loc=useLocation();
 useEffect(()=>{
  if(loc.hash==='#contact')document.getElementById('contact')?.scrollIntoView({behavior:'smooth'});
 },[loc.hash]);
 const hasEmail=CONTACT_EMAIL.includes('@');
 return <Page title={t('About Bible Together','عن Bible Together')} description={t('Read together. Grow together.','اقرأوا معًا. انموا معًا.')}>
  <Card className="stack">
   <p>{t('Bible Together is a quiet place for friends to read the Bible together: shared reading journeys, a daily calendar with Synaxarium commemorations, reflections, and encouragement — without rankings or competition.','Bible Together مساحة هادئة للأصدقاء لقراءة الكتاب المقدس معًا: رحلات قراءة مشتركة، وتقويم يومي بمناسبات السنكسار، وتأملات وتشجيع — دون ترتيب أو منافسة.')}</p>
   <p>{t('You can read as a guest, save bookmarks, highlights and notes on this device, and share verses. Creating a free account adds groups, journeys, synced library and notifications.','يمكنك القراءة كضيف، وحفظ الإشارات والتمييزات والملاحظات على هذا الجهاز، ومشاركة الآيات. إنشاء حساب مجاني يضيف المجموعات والرحلات والمكتبة المتزامنة والإشعارات.')}</p>
   <p>{t('Scripture texts remain under their publishers’ licenses, shown in the reader.','تظل نصوص الكتاب المقدس خاضعة لتراخيص ناشريها الموضحة في القارئ.')}</p>
  </Card>
  <Card className="stack">
   <h2 id="contact"><Mail size={18}/> {t('Contact','تواصل معنا')}</h2>
   {hasEmail
    ?<p>{t('Questions, corrections or ideas? Write to us:','أسئلة أو تصحيحات أو أفكار؟ راسلنا على:')} <a className="text-link" href={'mailto:'+CONTACT_EMAIL} dir="ltr">{CONTACT_EMAIL}</a></p>
    :<p>{t('A contact email is coming soon.','سيتوفر بريد للتواصل قريبًا.')}</p>}
  </Card>
  <p className="license-note"><BookOpen size={15}/> Bible Together</p>
 </Page>;
}

export function SiteFooter(){
 const{t}=useText();
 return <footer className="site-footer">
  <span>Bible Together — {t('Read together. Grow together.','اقرأوا معًا. انموا معًا.')}</span>
  <nav aria-label={t('Footer','روابط أسفل الصفحة')}>
   <Link to="/about">{t('About','عن التطبيق')}</Link>
   <Link to="/about#contact">{t('Contact','تواصل معنا')}</Link>
   <Link to="/terms">{t('Terms of use','شروط الاستخدام')}</Link>
   <Link to="/privacy">{t('Privacy','الخصوصية')}</Link>
  </nav>
 </footer>;
}
