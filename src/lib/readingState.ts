export type ReaderMode = 'en' | 'ar' | 'parallel';

export type ReaderPrefs = {
  mode: ReaderMode | '';
  enEdition: string;
  arEdition: string;
  fontSize: number;
};

export type LastRead = {
  chapterId: string;
  bookCode: string;
  bookEn: string;
  bookAr: string;
  chapter: number;
  updatedAt: number;
};

const PREFS_KEY = 'bt-reader-prefs';
const LAST_READ_KEY = 'bt-last-read';

function readJson(key: string): Record<string, unknown> | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be unavailable (private mode, quota). Reading still works.
  }
}

export function loadReaderPrefs(): ReaderPrefs {
  const raw = readJson(PREFS_KEY);
  const mode = raw?.mode;
  const fontSize = typeof raw?.fontSize === 'number' ? raw.fontSize : 20;
  return {
    mode: mode === 'en' || mode === 'ar' || mode === 'parallel' ? mode : '',
    enEdition: typeof raw?.enEdition === 'string' ? raw.enEdition : '',
    arEdition: typeof raw?.arEdition === 'string' ? raw.arEdition : '',
    fontSize: Math.min(32, Math.max(14, fontSize)),
  };
}

export function saveReaderPrefs(prefs: ReaderPrefs) {
  writeJson(PREFS_KEY, prefs);
}

export function loadLastRead(): LastRead | null {
  const raw = readJson(LAST_READ_KEY);
  if (
    !raw ||
    typeof raw.chapterId !== 'string' ||
    typeof raw.bookCode !== 'string' ||
    typeof raw.bookEn !== 'string' ||
    typeof raw.bookAr !== 'string' ||
    typeof raw.chapter !== 'number' ||
    typeof raw.updatedAt !== 'number'
  ) {
    return null;
  }
  return raw as unknown as LastRead;
}

export function saveLastRead(last: LastRead) {
  writeJson(LAST_READ_KEY, last);
}

export function clearLastRead() {
  try {
    localStorage.removeItem(LAST_READ_KEY);
  } catch {
    // Ignore unavailable storage.
  }
}
