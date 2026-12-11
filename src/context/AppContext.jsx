import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { TRANSLATIONS } from '../i18n/translations';
import {
  prepareLocalStorageForUser,
  subscribeToUserLooksmaxState,
  writeCloudSection,
  syncLooksmaxCompanionSummary,
  readLocalSectionPayload,
} from '../firebase/looksmaxSync';

const AppContext = createContext();

export const useAppContext = () => useContext(AppContext);

const PROXY_DOMAIN = '@gym-tracker.local';

const toProxyEmail = (identifier) => {
  const cleaned = identifier.trim().toLowerCase().replace(/^@+/, '');
  return cleaned.includes('@') ? cleaned : `${cleaned}${PROXY_DOMAIN}`;
};

const extractUsername = (firebaseUser, profileData) => {
  if (profileData?.username) return profileData.username;
  if (firebaseUser?.email) return firebaseUser.email.split('@')[0];
  return 'user';
};

export const AppProvider = ({ children }) => {
  const [theme, setThemeState] = useState(() => {
    return localStorage.getItem('looksmaxxing_theme') || 'dark';
  });

  const [toastSettings, setToastSettingsState] = useState(() => {
    try {
      const saved = localStorage.getItem('looksmaxxing_toast');
      if (saved) return JSON.parse(saved);
    } catch {}
    return { enabled: true, position: 'bottom-right' };
  });

  const [dateFormat, setDateFormatState] = useState(() => {
    return localStorage.getItem('looksmaxxing_date_format') || 'dd/mm/yy';
  });

  const [language, setLanguageState] = useState(() => {
    const saved = localStorage.getItem('looksmaxxing_language');
    return saved === 'en' ? 'en' : 'ru';
  });

  const t = TRANSLATIONS[language] || TRANSLATIONS.ru;

  const [toasts, setToasts] = useState([]);

  // Shared Firebase Auth state (same project & accounts as GYM-APP)
  const [authUser, setAuthUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState('login');
  const [syncRevision, setSyncRevision] = useState(0);

  const activeUidRef = useRef(null);

  useEffect(() => {
    localStorage.setItem('looksmaxxing_theme', theme);

    const applyTheme = (isDark) => {
      const themeMeta = document.querySelector('meta[name="theme-color"]');
      if (isDark) {
        document.body.classList.add('dark-theme');
        document.body.classList.remove('light-theme');
        document.documentElement.style.colorScheme = 'dark';
        if (themeMeta) themeMeta.setAttribute('content', '#050506');
      } else {
        document.body.classList.remove('dark-theme');
        document.body.classList.add('light-theme');
        document.documentElement.style.colorScheme = 'light';
        if (themeMeta) themeMeta.setAttribute('content', '#fafafa');
      }
    };

    if (theme === 'system') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      applyTheme(mediaQuery.matches);

      const handleChange = (e) => applyTheme(e.matches);
      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    } else {
      applyTheme(theme === 'dark');
    }
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('looksmaxxing_toast', JSON.stringify(toastSettings));
  }, [toastSettings]);

  useEffect(() => {
    localStorage.setItem('looksmaxxing_date_format', dateFormat);
  }, [dateFormat]);

  useEffect(() => {
    localStorage.setItem('looksmaxxing_language', language);
    document.documentElement.lang = language;
  }, [language]);

  // Listen to shared Firebase Auth user, live Firestore profile, and live Looksmax cloud state
  useEffect(() => {
    let unsubscribeProfile = null;
    let unsubscribeState = null;

    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      if (unsubscribeProfile) {
        unsubscribeProfile();
        unsubscribeProfile = null;
      }
      if (unsubscribeState) {
        unsubscribeState();
        unsubscribeState = null;
      }

      if (user) {
        activeUidRef.current = user.uid;
        prepareLocalStorageForUser(user.uid);

        try {
          const userRef = doc(db, 'users', user.uid);
          const snap = await getDoc(userRef);
          const profileData = snap.exists() ? snap.data() : {};
          setAuthUser({
            uid: user.uid,
            email: user.email || '',
            ...profileData,
            username: extractUsername(user, profileData),
          });

          unsubscribeProfile = onSnapshot(
            userRef,
            (liveSnap) => {
              if (liveSnap.exists()) {
                const liveData = liveSnap.data();
                setAuthUser((prev) => ({
                  ...(prev || {}),
                  uid: user.uid,
                  email: user.email || '',
                  ...liveData,
                  username: extractUsername(user, liveData),
                }));
              }
            },
            (err) => console.warn('Profile listener skipped:', err)
          );
        } catch (err) {
          console.error('Error loading user profile:', err);
          setAuthUser({
            uid: user.uid,
            email: user.email || '',
            username: extractUsername(user, null),
          });
        }

        // Subscribe to real-time cross-device state sync
        unsubscribeState = subscribeToUserLooksmaxState(user.uid, ({ preferencesData }) => {
          if (preferencesData) {
            if (preferencesData.theme) setThemeState(preferencesData.theme);
            if (preferencesData.toastSettings) setToastSettingsState(preferencesData.toastSettings);
            if (preferencesData.dateFormat) setDateFormatState(preferencesData.dateFormat);
            if (preferencesData.language === 'en' || preferencesData.language === 'ru') {
              setLanguageState(preferencesData.language);
            }
          }
          setSyncRevision((v) => v + 1);
        });
      } else {
        activeUidRef.current = null;
        setAuthUser(null);
      }

      setAuthLoading(false);
    });

    return () => {
      if (unsubscribeProfile) unsubscribeProfile();
      if (unsubscribeState) unsubscribeState();
      unsubscribeAuth();
    };
  }, []);

  const syncSection = useCallback((section, payload) => {
    const uid = activeUidRef.current;
    if (!uid) return;
    writeCloudSection(uid, section, payload);
  }, []);

  const syncRoutines = useCallback(() => {
    const uid = activeUidRef.current;
    if (!uid) return;
    writeCloudSection(uid, 'routines', readLocalSectionPayload('routines'));
    syncLooksmaxCompanionSummary(uid);
  }, []);

  const syncPreferences = useCallback((overrides = {}) => {
    const uid = activeUidRef.current;
    if (!uid) return;
    writeCloudSection(uid, 'preferences', {
      ...readLocalSectionPayload('preferences'),
      ...overrides,
    });
  }, []);

  const setTheme = useCallback((nextOrUpdater) => {
    setThemeState((prev) => {
      const next = typeof nextOrUpdater === 'function' ? nextOrUpdater(prev) : nextOrUpdater;
      syncPreferences({ theme: next });
      return next;
    });
  }, [syncPreferences]);

  const setToastSettings = useCallback((nextOrUpdater) => {
    setToastSettingsState((prev) => {
      const next = typeof nextOrUpdater === 'function' ? nextOrUpdater(prev) : nextOrUpdater;
      syncPreferences({ toastSettings: next });
      return next;
    });
  }, [syncPreferences]);

  const setDateFormat = useCallback((nextOrUpdater) => {
    setDateFormatState((prev) => {
      const next = typeof nextOrUpdater === 'function' ? nextOrUpdater(prev) : nextOrUpdater;
      syncPreferences({ dateFormat: next });
      return next;
    });
  }, [syncPreferences]);

  const setLanguage = useCallback((nextOrUpdater) => {
    setLanguageState((prev) => {
      const next = typeof nextOrUpdater === 'function' ? nextOrUpdater(prev) : nextOrUpdater;
      syncPreferences({ language: next });
      return next;
    });
  }, [syncPreferences]);

  const loginWithCredentials = async (username, password) => {
    const proxyEmail = toProxyEmail(username);
    await signInWithEmailAndPassword(auth, proxyEmail, password);
  };

  const registerWithCredentials = async (username, password) => {
    const cleanUsername = username.trim().toLowerCase().replace(/^@+/, '');
    const proxyEmail = `${cleanUsername}${PROXY_DOMAIN}`;
    const cred = await createUserWithEmailAndPassword(auth, proxyEmail, password);

    const userRef = doc(db, 'users', cred.user.uid);
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      await setDoc(userRef, {
        username: cleanUsername,
        email: '',
        showEmail: false,
        bio: '',
        avatarUrl: '',
        firstName: '',
        lastName: '',
        title: '',
        weight: '',
        height: '',
        startYear: new Date().getFullYear().toString(),
        gender: 'Male',
        benchPress: '0',
        squat: '0',
        deadlift: '0',
        gyms: [],
        daysPlan: ['Monday', 'Wednesday', 'Friday'],
        supplements: ['Magnesium', 'Collagen', 'Vitamin B'],
        workoutNames: ['Split', 'Full Body', 'Cardio'],
        language: language === 'en' ? 'en' : 'ru',
        enableHandleStep: false,
        createdAt: new Date().toISOString(),
      });
    }
  };

  const logoutAccount = async () => {
    await firebaseSignOut(auth);
  };

  const openAuthModal = useCallback((mode = 'login') => {
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setIsAuthModalOpen(false);
  }, []);

  const formatDate = (dateObj) => {
    if (!dateObj) return '';
    const d = new Date(dateObj);
    const day = d.getDate().toString().padStart(2, '0');
    const monthNum = (d.getMonth() + 1).toString().padStart(2, '0');
    const yearFull = d.getFullYear().toString();
    const yearShort = yearFull.slice(-2);
    const monthLong = d.toLocaleDateString(language === 'en' ? 'en-US' : 'ru-RU', { month: 'long' });

    switch (dateFormat) {
      case 'dd/mm/yy': return `${day}/${monthNum}/${yearShort}`;
      case 'dd.mm.yy': return `${day}.${monthNum}.${yearShort}`;
      case 'dd/mm/yyyy': return `${day}/${monthNum}/${yearFull}`;
      case 'dd.mm.yyyy': return `${day}.${monthNum}.${yearFull}`;
      case 'mm/dd/yy': return `${monthNum}/${day}/${yearShort}`;
      case 'mm/dd/yyyy': return `${monthNum}/${day}/${yearFull}`;
      case 'month_words': return `${parseInt(day, 10)} ${monthLong}`;
      case 'dd/mm': return `${day}/${monthNum}`;
      case 'mm/dd': return `${monthNum}/${day}`;
      default: return `${day}/${monthNum}/${yearShort}`;
    }
  };

  const removeToast = (id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  };

  const showToast = (message) => {
    if (!toastSettings.enabled) return;
    const id = Date.now().toString();
    setToasts((prev) => [...prev, { id, message }]);
    setTimeout(() => {
      removeToast(id);
    }, 3000);
  };

  return (
    <AppContext.Provider
      value={{
        theme,
        setTheme,
        toastSettings,
        setToastSettings,
        toasts,
        showToast,
        removeToast,
        authUser,
        authLoading,
        isAuthModalOpen,
        authModalMode,
        setAuthModalMode,
        openAuthModal,
        closeAuthModal,
        loginWithCredentials,
        registerWithCredentials,
        logoutAccount,
        syncRevision,
        syncSection,
        syncRoutines,
        dateFormat,
        setDateFormat,
        formatDate,
        language,
        setLanguage,
        t,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};
