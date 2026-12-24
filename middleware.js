// Share/search preview meta for deep routes (Vercel Routing Middleware).
//
// The app is a Vite SPA: every route serves the same dist/index.html shell,
// so link previews (WhatsApp/Facebook/X) and search snippets used to show
// the home title/description — with no og:image at all — for /calendar,
// /read/GEN-1, group invite links, everything. Crawlers do not run the
// React app, so per-route meta has to be in the initial HTML.
//
// This middleware intercepts HTML navigations (matcher below excludes
// /assets, /bible-data and anything with a file extension), fetches the
// built shell, swaps the title/description/canonical/robots/og:/twitter:
// tags for route-specific ones, and returns it. It never reads user data:
// private routes (groups, journeys, reflections, profile, …) get generic
// titles, `noindex`, and a canonical/og:url with ids and invite codes
// stripped, so a shared private link leaks nothing beyond its section.
//
// Fail-open: any error (shell fetch fails, unexpected body, non-GET/HEAD)
// returns undefined, which lets Vercel serve the request exactly as before
// (the vercel.json SPA rewrite). The static tags in index.html are the
// home-page values, so even the fail-open path has a valid preview.
//
// Language: Arabic meta when the request's Accept-Language starts with
// `ar` (copy reuses the app's own EN/AR strings), English otherwise.
// Note share-preview crawlers usually fetch as English, so most previews
// are EN; AR serves Arabic browsers/search directly.
//
// Keep in sync: route list with src/app/App.tsx RoutesView, and the
// fallback security headers with vercel.json (tests/meta.test.ts checks
// the CSP copy and the inline-script hash).

import { OG_IMAGE_JPEG_BASE64, APPLE_TOUCH_ICON_PNG_BASE64 } from './og-image-data.js';

export const config = {
  runtime: 'nodejs',
  // Same exclusion shape as the SPA rewrite in vercel.json, plus the two
  // share-preview images this middleware serves from og-image-data.js
  // (binary assets cannot land in this repo via the text-only push route).
  matcher: ['/((?!assets/|bible-data/|.*\\.).*)', '/og-image.jpg', '/apple-touch-icon.png'],
};

const SITE = { en: 'Bible Together', ar: 'معًا في الكتاب المقدس' };

// [English name, Arabic name, chapter count] per book code.
// Generated from supabase/migrations/20261218180234_canon_metadata.sql
// (book_names + bible_books); regenerate if the canon changes.
const BOOKS = {"GEN": ["Genesis", "التكوين", 50], "EXO": ["Exodus", "الخروج", 40], "LEV": ["Leviticus", "اللاويين", 27], "NUM": ["Numbers", "العدد", 36], "DEU": ["Deuteronomy", "التثنية", 34], "JOS": ["Joshua", "يشوع", 24], "JDG": ["Judges", "القضاة", 21], "RUT": ["Ruth", "راعوث", 4], "1SA": ["1 Samuel", "صموئيل الأول", 31], "2SA": ["2 Samuel", "صموئيل الثاني", 24], "1KI": ["1 Kings", "الملوك الأول", 22], "2KI": ["2 Kings", "الملوك الثاني", 25], "1CH": ["1 Chronicles", "أخبار الأيام الأول", 29], "2CH": ["2 Chronicles", "أخبار الأيام الثاني", 36], "EZR": ["Ezra", "عزرا", 10], "NEH": ["Nehemiah", "نحميا", 13], "TOB": ["Tobit", "طوبيا", 14], "JDT": ["Judith", "يهوديت", 16], "EST": ["Esther", "أستير", 10], "ESG": ["Additions to Esther", "تتمة أستير", 6], "1MA": ["1 Maccabees", "المكابيين الأول", 16], "2MA": ["2 Maccabees", "المكابيين الثاني", 15], "JOB": ["Job", "أيوب", 42], "PSA": ["Psalms", "المزامير", 151], "PRO": ["Proverbs", "الأمثال", 31], "ECC": ["Ecclesiastes", "الجامعة", 12], "SNG": ["Song of Songs", "نشيد الأنشاد", 8], "WIS": ["Wisdom of Solomon", "الحكمة", 19], "SIR": ["Sirach", "يشوع بن سيراخ", 51], "ISA": ["Isaiah", "إشعياء", 66], "JER": ["Jeremiah", "إرميا", 52], "LAM": ["Lamentations", "مراثي إرميا", 5], "BAR": ["Baruch", "باروخ", 6], "EZK": ["Ezekiel", "حزقيال", 48], "DAN": ["Daniel", "دانيال", 12], "DAG": ["Additions to Daniel", "تتمة دانيال", 3], "HOS": ["Hosea", "هوشع", 14], "JOL": ["Joel", "يوئيل", 3], "AMO": ["Amos", "عاموس", 9], "OBA": ["Obadiah", "عوبديا", 1], "JON": ["Jonah", "يونان", 4], "MIC": ["Micah", "ميخا", 7], "NAM": ["Nahum", "ناحوم", 3], "HAB": ["Habakkuk", "حبقوق", 3], "ZEP": ["Zephaniah", "صفنيا", 3], "HAG": ["Haggai", "حجي", 2], "ZEC": ["Zechariah", "زكريا", 14], "MAL": ["Malachi", "ملاخي", 4], "MAN": ["Prayer of Manasseh", "صلاة منسى", 1], "MAT": ["Matthew", "متى", 28], "MRK": ["Mark", "مرقس", 16], "LUK": ["Luke", "لوقا", 24], "JHN": ["John", "يوحنا", 21], "ACT": ["Acts", "أعمال الرسل", 28], "ROM": ["Romans", "رومية", 16], "1CO": ["1 Corinthians", "كورنثوس الأولى", 16], "2CO": ["2 Corinthians", "كورنثوس الثانية", 13], "GAL": ["Galatians", "غلاطية", 6], "EPH": ["Ephesians", "أفسس", 6], "PHP": ["Philippians", "فيلبي", 4], "COL": ["Colossians", "كولوسي", 4], "1TH": ["1 Thessalonians", "تسالونيكي الأولى", 5], "2TH": ["2 Thessalonians", "تسالونيكي الثانية", 3], "1TI": ["1 Timothy", "تيموثاوس الأولى", 6], "2TI": ["2 Timothy", "تيموثاوس الثانية", 4], "TIT": ["Titus", "تيطس", 3], "PHM": ["Philemon", "فليمون", 1], "HEB": ["Hebrews", "العبرانيين", 13], "JAS": ["James", "يعقوب", 5], "1PE": ["1 Peter", "بطرس الأولى", 5], "2PE": ["2 Peter", "بطرس الثانية", 3], "1JN": ["1 John", "يوحنا الأولى", 5], "2JN": ["2 John", "يوحنا الثانية", 1], "3JN": ["3 John", "يوحنا الثالثة", 1], "JUD": ["Jude", "يهوذا", 1], "REV": ["Revelation", "الرؤيا", 22]};

const page = (enTitle, arTitle, enDesc, arDesc, index = true) => ({
  title: { en: enTitle, ar: arTitle },
  description: { en: enDesc, ar: arDesc },
  index,
});
const titled = (en, ar) => ({ en: `${en} | ${SITE.en}`, ar: `${ar} | ${SITE.ar}` });
const section = (en, ar, enDesc, arDesc, index = true) => ({
  title: titled(en, ar),
  description: { en: enDesc, ar: arDesc },
  index,
});

const HOME = page(
  'Bible Together — Read together. Grow together.',
  'معًا في الكتاب المقدس — اقرأوا معًا. انموا معًا.',
  'Read together. Grow together. A quiet place for friends to explore the Bible, keep a shared reading rhythm, and encourage one another.',
  'اقرأوا معًا. انموا معًا. مساحة هادئة للأصدقاء لاستكشاف الكتاب المقدس، والقراءة معًا، وتشجيع بعضهم البعض.',
);

// Exact routes from src/app/App.tsx. `index:false` = private, personal or
// utility pages: correct generic preview, kept out of search results.
const ROUTES = {
  '/': HOME,
  '/bible': section('Bible library', 'مكتبة الكتاب المقدس',
    'The Coptic Orthodox canon in English and Arabic — pick a book and start reading.',
    'قانون الكتاب المقدس القبطي الأرثوذكسي بالإنجليزية والعربية — اختر سفرًا وابدأ القراءة.'),
  '/calendar': section('Coptic calendar', 'التقويم القبطي',
    'Feasts, fasts, Synaxarium commemorations and daily readings in the Coptic calendar.',
    'الأعياد والأصوام وتذكارات السنكسار وقراءات اليوم في التقويم القبطي.'),
  '/offline': section('Offline Bible', 'الكتاب المقدس دون اتصال',
    'Download Bible chapters to keep reading offline, in English and Arabic.',
    'نزّل إصحاحات الكتاب المقدس لتواصل القراءة دون اتصال، بالإنجليزية والعربية.'),
  '/privacy': section('Privacy', 'الخصوصية',
    'How Bible Together handles your account and reading data.',
    'كيف يتعامل «معًا في الكتاب المقدس» مع حسابك وبيانات قراءتك.'),
  '/terms': section('Terms of use', 'شروط الاستخدام',
    'The terms for using Bible Together.',
    'شروط استخدام «معًا في الكتاب المقدس».'),
  '/search': section('Search', 'البحث',
    'Search the Bible in English and Arabic.',
    'ابحث في الكتاب المقدس بالإنجليزية والعربية.', false),
  '/settings': section('Settings', 'الإعدادات',
    'Appearance, language and notification settings.',
    'إعدادات المظهر واللغة والإشعارات.', false),
  '/auth/login': section('Sign in', 'تسجيل الدخول',
    'Sign in to Bible Together to read with your group.',
    'سجّل الدخول إلى «معًا في الكتاب المقدس» للقراءة مع مجموعتك.', false),
  '/auth/register': section('Create account', 'إنشاء حساب',
    'Create a Bible Together account and start reading with friends.',
    'أنشئ حسابًا في «معًا في الكتاب المقدس» وابدأ القراءة مع الأصدقاء.', false),
  '/auth/forgot-password': section('Reset password', 'استعادة كلمة المرور',
    'Reset your Bible Together password.',
    'استعد كلمة مرور حسابك في «معًا في الكتاب المقدس».', false),
  '/auth/reset-password': section('Reset password', 'استعادة كلمة المرور',
    'Choose a new Bible Together password.',
    'اختر كلمة مرور جديدة لحسابك في «معًا في الكتاب المقدس».', false),
  '/onboarding': section('Welcome', 'أهلًا بك',
    'Set up your Bible Together profile.',
    'أكمل ملفك الشخصي في «معًا في الكتاب المقدس».', false),
  '/dashboard': section('Your reading space', 'مساحة القراءة',
    'A little time in the Word, shared with people who matter.',
    'وقت هادئ في كلمة الله مع الأشخاص القريبين منا.', false),
  '/groups': section('My groups', 'مجموعاتي',
    'Private groups for friends reading the Bible together.',
    'مجموعات خاصة للأصدقاء الذين يقرأون الكتاب المقدس معًا.', false),
  '/groups/new': section('Create a group', 'إنشاء مجموعة',
    'Start a private Bible reading group for your friends.',
    'ابدأ مجموعة خاصة لقراءة الكتاب المقدس مع أصدقائك.', false),
  '/groups/join': section('Join a group', 'الانضمام إلى مجموعة',
    "You've been invited to a Bible reading group. Read together, grow together — encouragement, never rankings.",
    'دُعيت إلى مجموعة لقراءة الكتاب المقدس. اقرأوا معًا وانموا معًا — تشجيع دون ترتيب تنافسي.', false),
  '/journeys': section('Reading journeys', 'رحلات القراءة',
    'Shared reading plans with independent, self-reported progress.',
    'خطط قراءة مشتركة مع تقدم مستقل مسجل شخصيًا.', false),
  '/reflections': section('Reflections', 'التأملات',
    'Share reflections and encourage each other without rankings.',
    'شارك تأملاتك وشجعوا بعضكم دون ترتيب تنافسي.', false),
  '/notifications': section('Notifications', 'الإشعارات',
    'Your Bible Together notifications.',
    'إشعاراتك في «معًا في الكتاب المقدس».', false),
  '/account': section('Account', 'الحساب',
    'Your Bible Together account and security settings.',
    'حسابك وإعدادات الأمان في «معًا في الكتاب المقدس».', false),
  '/library': section('My library', 'مكتبتي',
    'Your bookmarks, highlights and notes.',
    'إشاراتك وتمييزاتك وملاحظاتك.', false),
};

// Dynamic private routes: generic section preview, canonical stripped of
// the id/code/username segment so nothing personal is advertised.
const DYNAMIC_PRIVATE = [
  [/^\/groups\/join\/[^/]+$/, '/groups/join', '/groups/join'],
  [/^\/groups\/[^/]+(\/(members|settings))?$/, '/groups', '/groups'],
  [/^\/admin\/[^/]+$/, '/groups', '/groups'],
  [/^\/journeys\/[^/]+(\/plan)?$/, '/journeys', '/journeys'],
  [/^\/reflections\/[^/]+$/, '/reflections', '/reflections'],
  [/^\/profile\/[^/]+$/, null, '/'],
];

const PROFILE = section('Profile', 'الملف الشخصي',
  'A Bible Together reader profile.',
  'ملف قارئ في «معًا في الكتاب المقدس».', false);

const NOT_FOUND = section('Page not found', 'الصفحة غير موجودة',
  'This page could not be found on Bible Together.',
  'لم يتم العثور على هذه الصفحة في «معًا في الكتاب المقدس».', false);

/**
 * Meta for a pathname: {title, description, index, canonicalPath}.
 * canonicalPath never contains ids, invite codes or usernames.
 */
export function metaForPath(pathname) {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;

  const reader = /^\/read\/([0-9A-Za-z]+)-(\d+)$/.exec(path);
  if (reader) {
    const book = BOOKS[reader[1].toUpperCase()];
    const chapter = Number(reader[2]);
    if (book && chapter >= 1 && chapter <= book[2]) {
      return {
        title: titled(`${book[0]} ${chapter}`, `${book[1]} ${chapter}`),
        description: {
          en: `Read ${book[0]} ${chapter} in English and Arabic on Bible Together — read together, grow together.`,
          ar: `اقرأ ${book[1]} ${chapter} بالإنجليزية والعربية في «معًا في الكتاب المقدس» — اقرأوا معًا وانموا معًا.`,
        },
        index: true,
        canonicalPath: `/read/${reader[1].toUpperCase()}-${chapter}`,
      };
    }
    return { ...NOT_FOUND, canonicalPath: '/bible' };
  }

  if (ROUTES[path]) return { ...ROUTES[path], canonicalPath: path };

  for (const [pattern, routeKey, canonicalPath] of DYNAMIC_PRIVATE) {
    if (pattern.test(path)) {
      return { ...(routeKey ? ROUTES[routeKey] : PROFILE), canonicalPath };
    }
  }

  return { ...NOT_FOUND, canonicalPath: path };
}

const escapeAttr = (value) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Swap the shell's preview tags for this route's. Pure; exported for tests. */
export function injectMeta(html, meta, origin, lang = 'en') {
  const title = escapeAttr(meta.title[lang]);
  const description = escapeAttr(meta.description[lang]);
  const url = escapeAttr(origin + meta.canonicalPath);
  const image = escapeAttr(origin + '/og-image.jpg');
  const robots = meta.index ? 'index,follow' : 'noindex,follow';
  const locale = lang === 'ar' ? 'ar_EG' : 'en_US';
  const altLocale = lang === 'ar' ? 'en_US' : 'ar_EG';

  const setMeta = (source, attr, key, value) =>
    source.replace(
      new RegExp(`(<meta ${attr}="${key}" content=")[^"]*(")`),
      `$1${value}$2`,
    );

  let out = html
    .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
    .replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`);
  out = setMeta(out, 'name', 'description', description);
  out = setMeta(out, 'name', 'robots', robots);
  out = setMeta(out, 'property', 'og:title', title);
  out = setMeta(out, 'property', 'og:description', description);
  out = setMeta(out, 'property', 'og:url', url);
  out = setMeta(out, 'property', 'og:image', image);
  out = setMeta(out, 'property', 'og:locale', locale);
  out = setMeta(out, 'property', 'og:locale:alternate', altLocale);
  out = setMeta(out, 'name', 'twitter:title', title);
  out = setMeta(out, 'name', 'twitter:description', description);
  out = setMeta(out, 'name', 'twitter:image', image);
  if (lang === 'ar') {
    out = out.replace('<html lang="en">', '<html lang="ar" dir="rtl">');
  }
  return out;
}

// Mirrors the /(.*) header block in vercel.json. Applied only when the
// shell response did not already carry them, so platform headers win.
export const FALLBACK_HEADERS = {
  'content-security-policy':
    "default-src 'self'; script-src 'self' 'sha256-A89mGQfZCZJmFptjIg5bf+7KvvwnErvao/E2GhEes3Y='; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data:; font-src 'self' data: https://fonts.gstatic.com; connect-src 'self' https://tcqhxcivhomxqgpzjsxy.supabase.co wss://tcqhxcivhomxqgpzjsxy.supabase.co; media-src 'self' https://ebible.org https://*.ebible.org; worker-src 'self'; manifest-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
  'strict-transport-security': 'max-age=63072000; includeSubDomains; preload',
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  'cross-origin-opener-policy': 'same-origin',
};

export default async function middleware(request) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return undefined;
  const url = new URL(request.url);
  const image = url.pathname === '/og-image.jpg'
    ? [OG_IMAGE_JPEG_BASE64, 'image/jpeg']
    : url.pathname === '/apple-touch-icon.png'
      ? [APPLE_TOUCH_ICON_PNG_BASE64, 'image/png']
      : null;
  if (image) {
    const bytes = Buffer.from(image[0], 'base64');
    return new Response(request.method === 'HEAD' ? null : bytes, {
      headers: {
        'content-type': image[1],
        'content-length': String(bytes.length),
        'cache-control': 'public, max-age=86400, immutable',
        'x-content-type-options': 'nosniff',
      },
    });
  }
  if (/\.[^/]+$/.test(url.pathname)) return undefined; // static file; matcher also excludes

  let shell;
  try {
    shell = await fetch(new URL('/index.html', url.origin), {
      headers: { accept: 'text/html' },
    });
  } catch {
    return undefined; // fail open to the plain SPA rewrite
  }
  if (!shell.ok) return undefined;
  const html = await shell.text();
  if (!html.includes('id="root"')) return undefined;

  const acceptLanguage = request.headers.get('accept-language') || '';
  const lang = /^\s*ar\b/i.test(acceptLanguage) ? 'ar' : 'en';
  const meta = metaForPath(url.pathname);
  const body = injectMeta(html, meta, url.origin, lang);

  const headers = new Headers();
  for (const [key, value] of shell.headers) {
    if (!['content-length', 'content-encoding', 'etag', 'last-modified', 'age']
      .includes(key)) {
      headers.set(key, value);
    }
  }
  for (const [key, value] of Object.entries(FALLBACK_HEADERS)) {
    if (!headers.has(key)) headers.set(key, value);
  }
  headers.set('content-type', 'text/html; charset=utf-8');
  headers.set('cache-control', 'public, max-age=0, must-revalidate');
  headers.set('vary', 'Accept-Language');
  if (!meta.index) headers.set('x-robots-tag', 'noindex');

  return new Response(request.method === 'HEAD' ? null : body, { headers });
}
