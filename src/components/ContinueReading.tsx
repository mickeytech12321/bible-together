import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { useText } from '../lib/preferences';
import { clearLastRead, loadLastRead, type LastRead } from '../lib/readingState';
import { ButtonLink, Card } from './ui';

export function ContinueReadingCard() {
  const { t, lang } = useText();
  const [last, setLast] = useState<LastRead | null>(() => loadLastRead());
  if (!last) return null;
  const reference = `${lang === 'ar' ? last.bookAr : last.bookEn} ${last.chapter}`;
  const when = new Date(last.updatedAt).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', {
    day: 'numeric',
    month: 'short',
  });
  return (
    <Card className="stack spaced">
      <span className="mark-line">
        <BookOpen size={17} />
        {t('Continue reading', 'أكمل القراءة')}
      </span>
      <h2>{reference}</h2>
      <p>{t(`Last read ${when}`, `آخر قراءة ${when}`)}</p>
      <div className="actions">
        <ButtonLink to={'/read/' + last.chapterId}>{t('Continue', 'أكمل')}</ButtonLink>
        <button
          className="outline-btn"
          onClick={() => {
            clearLastRead();
            setLast(null);
          }}
        >
          {t('Dismiss', 'إخفاء')}
        </button>
      </div>
    </Card>
  );
}
