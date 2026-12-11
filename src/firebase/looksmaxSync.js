import {
  doc,
  onSnapshot,
  setDoc,
} from 'firebase/firestore';
import { db } from '../firebase';

export const LOOKSMAX_STATE_COLLECTION = 'looksmaxState';
export const STATE_SECTIONS = [
  'routines',
  'todos',
  'notes',
  'purchases',
  'subscriptions',
  'sleep',
  'preferences',
];

const ROUTINE_CATEGORIES = ['hair', 'face', 'body', 'other'];

const USER_LOCAL_KEYS = [
  'routine-hair',
  'routine-face',
  'routine-body',
  'routine-other',
  'habit-tracker-visible-v2',
  'looksmaxxing_todos',
  'notes-list',
  'looksmaxxing_purchases',
  'subs-list',
  'sleep-history',
  'sleep-last-times',
];

const LAST_UID_KEY = 'looksmaxxing_last_uid';

const safeReadJson = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
};

const toLocalYmd = (d = new Date()) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const readLocalSectionPayload = (section) => {
  switch (section) {
    case 'routines':
      return {
        hair: safeReadJson('routine-hair', []),
        face: safeReadJson('routine-face', []),
        body: safeReadJson('routine-body', []),
        other: safeReadJson('routine-other', []),
        visibleUids: safeReadJson('habit-tracker-visible-v2', []),
      };
    case 'todos':
      return { items: safeReadJson('looksmaxxing_todos', []) };
    case 'notes':
      return { items: safeReadJson('notes-list', []) };
    case 'purchases':
      return { items: safeReadJson('looksmaxxing_purchases', []) };
    case 'subscriptions':
      return { items: safeReadJson('subs-list', []) };
    case 'sleep':
      return {
        history: safeReadJson('sleep-history', []),
        lastTimes: safeReadJson('sleep-last-times', { bedtime: '23:00', wakeup: '07:00' }),
      };
    case 'preferences':
      return {
        theme: localStorage.getItem('looksmaxxing_theme') || 'dark',
        toastSettings: safeReadJson('looksmaxxing_toast', { enabled: true, position: 'bottom-right' }),
        dateFormat: localStorage.getItem('looksmaxxing_date_format') || 'dd/mm/yy',
        language: localStorage.getItem('looksmaxxing_language') === 'en' ? 'en' : 'ru',
      };
    default:
      return {};
  }
};

export const hasNonEmptyLocalSection = (section) => {
  const payload = readLocalSectionPayload(section);
  switch (section) {
    case 'routines':
      return (
        ROUTINE_CATEGORIES.some((c) => localStorage.getItem(`routine-${c}`) !== null) ||
        localStorage.getItem('habit-tracker-visible-v2') !== null
      );
    case 'todos':
    case 'notes':
    case 'purchases':
    case 'subscriptions':
      return Array.isArray(payload.items) && payload.items.length > 0;
    case 'sleep':
      return Array.isArray(payload.history) && payload.history.length > 0;
    case 'preferences':
      return (
        localStorage.getItem('looksmaxxing_theme') !== null ||
        localStorage.getItem('looksmaxxing_date_format') !== null ||
        localStorage.getItem('looksmaxxing_language') !== null
      );
    default:
      return false;
  }
};

export const applySectionToLocalStorage = (section, data) => {
  if (!data || typeof data !== 'object') return;
  switch (section) {
    case 'routines':
      for (const cat of ROUTINE_CATEGORIES) {
        if (Array.isArray(data[cat])) {
          localStorage.setItem(`routine-${cat}`, JSON.stringify(data[cat]));
        }
      }
      if (Array.isArray(data.visibleUids)) {
        localStorage.setItem('habit-tracker-visible-v2', JSON.stringify(data.visibleUids));
      }
      break;
    case 'todos':
      if (Array.isArray(data.items)) {
        localStorage.setItem('looksmaxxing_todos', JSON.stringify(data.items));
      }
      break;
    case 'notes':
      if (Array.isArray(data.items)) {
        localStorage.setItem('notes-list', JSON.stringify(data.items));
      }
      break;
    case 'purchases':
      if (Array.isArray(data.items)) {
        localStorage.setItem('looksmaxxing_purchases', JSON.stringify(data.items));
      }
      break;
    case 'subscriptions':
      if (Array.isArray(data.items)) {
        localStorage.setItem('subs-list', JSON.stringify(data.items));
      }
      break;
    case 'sleep':
      if (Array.isArray(data.history)) {
        localStorage.setItem('sleep-history', JSON.stringify(data.history));
      }
      if (data.lastTimes && typeof data.lastTimes === 'object') {
        localStorage.setItem('sleep-last-times', JSON.stringify(data.lastTimes));
      }
      break;
    case 'preferences':
      if (data.theme) localStorage.setItem('looksmaxxing_theme', data.theme);
      if (data.toastSettings) localStorage.setItem('looksmaxxing_toast', JSON.stringify(data.toastSettings));
      if (data.dateFormat) localStorage.setItem('looksmaxxing_date_format', data.dateFormat);
      if (data.language) localStorage.setItem('looksmaxxing_language', data.language);
      break;
    default:
      break;
  }
};

export const prepareLocalStorageForUser = (uid) => {
  if (!uid) return;
  const previousUid = localStorage.getItem(LAST_UID_KEY);
  if (previousUid && previousUid !== uid) {
    for (const key of USER_LOCAL_KEYS) {
      localStorage.removeItem(key);
    }
  }
  localStorage.setItem(LAST_UID_KEY, uid);
};

export const writeCloudSection = async (uid, section, payload) => {
  if (!uid || !STATE_SECTIONS.includes(section)) return;
  try {
    const ref = doc(db, 'users', uid, LOOKSMAX_STATE_COLLECTION, section);
    await setDoc(ref, {
      userId: uid,
      ...payload,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.warn(`Firestore sync failed for section "${section}":`, err);
  }
};

export const syncLooksmaxCompanionSummary = async (uid) => {
  if (!uid) return;
  try {
    const todayKey = toLocalYmd(new Date());
    const allRoutines = [];
    const focusTags = new Set();

    for (const cat of ROUTINE_CATEGORIES) {
      const list = safeReadJson(`routine-${cat}`, []);
      if (Array.isArray(list)) {
        for (const r of list) {
          allRoutines.push(r);
        }
        if (list.length > 0) focusTags.add(cat);
      }
    }

    const total = allRoutines.length;
    const doneToday = allRoutines.filter((r) => r?.history?.[todayKey] === true).length;
    const completionRatePercent = total > 0 ? Math.round((doneToday / total) * 100) : 0;
    const routineCompletedToday = total > 0 && doneToday === total;

    // Calculate consecutive days with >= 1 completed routine
    let currentStreakDays = 0;
    for (let i = 0; i < 365; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = toLocalYmd(d);
      const anyDone = allRoutines.some((r) => r?.history?.[key] === true);
      if (anyDone) currentStreakDays += 1;
      else if (i > 0) break;
    }

    const ref = doc(db, 'users', uid, 'companionSync', 'looksmax');
    await setDoc(
      ref,
      {
        schemaVersion: 1,
        userId: uid,
        routineCompletedToday,
        completionRatePercent,
        currentStreakDays,
        activeFocusTags: Array.from(focusTags).slice(0, 20),
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
  } catch (err) {
    console.warn('Companion looksmax sync skipped:', err);
  }
};

export const subscribeToUserLooksmaxState = (uid, onRemoteUpdate) => {
  if (!uid) return () => {};

  const seededSections = new Set();

  const unsubscribers = STATE_SECTIONS.map((section) => {
    const docRef = doc(db, 'users', uid, LOOKSMAX_STATE_COLLECTION, section);
    return onSnapshot(
      docRef,
      (docSnap) => {
        if (docSnap.metadata.hasPendingWrites) return;

        if (docSnap.exists()) {
          const data = docSnap.data();
          applySectionToLocalStorage(section, data);
          onRemoteUpdate({
            section,
            preferencesData: section === 'preferences' ? data : null,
          });
        } else if (!seededSections.has(section)) {
          seededSections.add(section);
          if (hasNonEmptyLocalSection(section)) {
            writeCloudSection(uid, section, readLocalSectionPayload(section));
          }
          if (section === 'routines') {
            syncLooksmaxCompanionSummary(uid);
          }
        }
      },
      (err) => {
        console.warn(`Looksmax state sync listener error (${section}):`, err);
      }
    );
  });

  return () => {
    unsubscribers.forEach((unsub) => unsub());
  };
};
