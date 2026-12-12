import React, { useState, useEffect } from 'react';
import { ExternalLink, Download } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import {
  canTriggerPwaInstall,
  isPwaStandalone,
  subscribePwaInstall,
  triggerPwaInstall,
} from '../utils/pwaInstall';
import './Settings.css';

const GYM_APP_URL = 'https://den-dragonio.github.io/Gym-App/#/';

const Settings = () => {
  const {
    theme,
    setTheme,
    toastSettings,
    setToastSettings,
    showToast,
    authUser,
    authLoading,
    openAuthModal,
    logoutAccount,
    dateFormat,
    setDateFormat,
    language,
    setLanguage,
    t,
  } = useAppContext();

  const [pwaInstallReady, setPwaInstallReady] = useState(() => canTriggerPwaInstall());
  const [pwaStandalone, setPwaStandalone] = useState(() => isPwaStandalone());

  useEffect(() => {
    setPwaInstallReady(canTriggerPwaInstall());
    setPwaStandalone(isPwaStandalone());
    return subscribePwaInstall(() => {
      setPwaInstallReady(canTriggerPwaInstall());
      setPwaStandalone(isPwaStandalone());
    });
  }, []);

  const handleThemeChange = (e) => {
    const next = e.target.value;
    setTheme(next);
    const msg =
      next === 'dark'
        ? t.settings.themeToastDark
        : next === 'light'
          ? t.settings.themeToastLight
          : t.settings.themeToastSystem;
    showToast(msg);
  };

  const handleDateFormatChange = (e) => {
    setDateFormat(e.target.value);
    showToast(t.settings.dateToast);
  };

  const handleLanguageChange = (e) => {
    const nextLang = e.target.value;
    setLanguage(nextLang);
    // Show toast in the newly selected language
    setTimeout(() => {
      showToast(nextLang === 'en' ? 'Language switched to English' : 'Язык изменён на русский');
    }, 50);
  };

  const handleToastToggle = (e) => {
    const enabled = e.target.checked;
    setToastSettings((prev) => ({ ...prev, enabled }));
    if (enabled) {
      setTimeout(() => showToast(t.settings.toastEnabled), 100);
    }
  };

  const handleToastPosition = (e) => {
    setToastSettings((prev) => ({ ...prev, position: e.target.value }));
    showToast(t.settings.toastPosUpdated);
  };

  const handleLogout = async () => {
    try {
      await logoutAccount();
      showToast(t.settings.logoutSuccess);
    } catch (err) {
      console.error('Logout error:', err);
      showToast(t.settings.logoutError);
    }
  };

  const displayFullName = [authUser?.firstName, authUser?.lastName].filter(Boolean).join(' ');
  const avatarInitial = (authUser?.username?.[0] || 'U').toUpperCase();

  return (
    <div className="page-container settings-page">
      <header className="page-header">
        <h1>{t.pages.settings.title}</h1>
        <p className="text-muted">{t.pages.settings.sub}</p>
      </header>

      <div className="settings-content">
        {/* Left Column: Friends */}
        <div className="settings-left">
          <div className="glass-panel" style={{ padding: '1.5rem', height: '100%', display: 'flex', flexDirection: 'column' }}>
            <h2 style={{ marginTop: 0, marginBottom: '0.75rem' }}>{t.settings.friendsTitle}</h2>
            <p className="text-muted" style={{ marginBottom: '1.5rem', fontSize: '0.875rem' }}>
              {t.settings.friendsSub}
            </p>
            <input
              type="text"
              placeholder={t.settings.friendsPlaceholder}
              className="settings-select"
              style={{ marginBottom: '1.5rem', width: '100%' }}
              disabled
            />
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px dashed var(--border)', borderRadius: '10px', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
              <p>{t.settings.friendsEmpty}</p>
            </div>
          </div>
        </div>

        {/* Right Column: Settings */}
        <div className="settings-right">
          <ul className="settings-list">
            <li className="settings-item">
              <div className="settings-info">
                <h3>{t.settings.authTitle}</h3>
                <p className="text-muted">{t.settings.authSub}</p>
              </div>

              {authLoading ? (
                <span className="text-muted" style={{ fontSize: '0.85rem' }}>{t.settings.checking}</span>
              ) : authUser ? (
                <div className="settings-account-card">
                  {authUser.avatarUrl ? (
                    <img
                      src={authUser.avatarUrl}
                      alt={authUser.username}
                      className="settings-avatar-img"
                    />
                  ) : (
                    <div className="settings-avatar-fallback" aria-hidden="true">
                      {avatarInitial}
                    </div>
                  )}
                  <div className="settings-account-meta">
                    <strong>{displayFullName || `@${authUser.username}`}</strong>
                    <span className="text-muted" style={{ fontSize: '0.78rem' }}>
                      @{authUser.username} · {t.settings.synced}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="settings-logout-btn"
                    onClick={handleLogout}
                  >
                    {t.settings.logout}
                  </button>
                </div>
              ) : (
                <div className="settings-auth-actions">
                  <button
                    type="button"
                    className="settings-auth-btn primary"
                    onClick={() => openAuthModal('login')}
                  >
                    {t.settings.login}
                  </button>
                  <button
                    type="button"
                    className="settings-auth-btn"
                    onClick={() => openAuthModal('register')}
                  >
                    {t.settings.register}
                  </button>
                </div>
              )}
            </li>

            <li className="settings-item">
              <div className="settings-info">
                <h3>{t.settings.gymTitle}</h3>
                <p className="text-muted">{t.settings.gymSub}</p>
              </div>
              <a
                href={GYM_APP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="settings-gym-link"
              >
                <span>{t.settings.gymOpen}</span>
                <ExternalLink size={15} strokeWidth={1.75} aria-hidden="true" />
              </a>
            </li>

            {(pwaInstallReady || pwaStandalone) && (
              <li className="settings-item">
                <div className="settings-info">
                  <h3>{t.settings.pwaTitle}</h3>
                  <p className="text-muted">
                    {pwaStandalone ? t.settings.pwaSubInstalled : t.settings.pwaSubInstall}
                  </p>
                </div>
                {pwaStandalone ? (
                  <span className="settings-pwa-badge">{t.settings.pwaInstalledBadge}</span>
                ) : (
                  <button
                    type="button"
                    className="settings-auth-btn primary"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
                    onClick={() => triggerPwaInstall()}
                  >
                    <Download size={15} strokeWidth={1.75} aria-hidden="true" />
                    <span>{t.settings.pwaInstallBtn}</span>
                  </button>
                )}
              </li>
            )}

            <li className="settings-item">
              <div className="settings-info">
                <h3>{t.settings.themeTitle}</h3>
                <p className="text-muted">{t.settings.themeSub}</p>
              </div>
              <select className="settings-select" value={theme} onChange={handleThemeChange}>
                <option value="system">{t.settings.themeSystem}</option>
                <option value="light">{t.settings.themeLight}</option>
                <option value="dark">{t.settings.themeDark}</option>
              </select>
            </li>

            <li className="settings-item">
              <div className="settings-info">
                <h3>{t.settings.dateTitle}</h3>
                <p className="text-muted">{t.settings.dateSub}</p>
              </div>
              <select className="settings-select" value={dateFormat} onChange={handleDateFormatChange}>
                <option value="dd/mm/yy">dd/mm/yy (15/08/26)</option>
                <option value="dd.mm.yy">dd.mm.yy (15.08.26)</option>
                <option value="dd/mm/yyyy">dd/mm/yyyy (15/08/2026)</option>
                <option value="dd.mm.yyyy">dd.mm.yyyy (15.08.2026)</option>
                <option value="mm/dd/yy">mm/dd/yy (08/15/26)</option>
                <option value="mm/dd/yyyy">mm/dd/yyyy (08/15/2026)</option>
                <option value="month_words">{t.settings.dateWords}</option>
                <option value="dd/mm">dd/mm (15/08)</option>
                <option value="mm/dd">mm/dd (08/15)</option>
              </select>
            </li>

            <li className="settings-item">
              <div className="settings-info">
                <h3>{t.settings.toastTitle}</h3>
                <p className="text-muted">{t.settings.toastSub}</p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <input
                  type="checkbox"
                  checked={toastSettings.enabled}
                  onChange={handleToastToggle}
                  style={{ transform: 'scale(1.4)', cursor: 'pointer' }}
                />
                <select className="settings-select" value={toastSettings.position} onChange={handleToastPosition} disabled={!toastSettings.enabled}>
                  <option value="top-left">{t.settings.posTopLeft}</option>
                  <option value="top-right">{t.settings.posTopRight}</option>
                  <option value="bottom-left">{t.settings.posBottomLeft}</option>
                  <option value="bottom-right">{t.settings.posBottomRight}</option>
                </select>
              </div>
            </li>

            <li className="settings-item">
              <div className="settings-info">
                <h3>{t.settings.currencyTitle}</h3>
                <p className="text-muted">{t.settings.currencySub}</p>
              </div>
              <select className="settings-select">
                <option value="EUR">EUR (€)</option>
                <option value="USD">USD ($)</option>
                <option value="UAH">UAH (₴)</option>
              </select>
            </li>

            <li className="settings-item">
              <div className="settings-info">
                <h3>{t.settings.langTitle}</h3>
                <p className="text-muted">{t.settings.langSub}</p>
              </div>
              <select className="settings-select" value={language} onChange={handleLanguageChange}>
                <option value="ru">Русский (RU)</option>
                <option value="en">English (EN)</option>
              </select>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default Settings;
