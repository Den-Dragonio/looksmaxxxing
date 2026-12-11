import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Eye, EyeOff, AlertCircle } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import './AuthModal.css';

const USERNAME_RE = /^[a-z0-9._-]{3,30}$/;
const PASSWORD_RE = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

const mapAuthError = (err, mode, copy) => {
  const code = err?.code || '';
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
    return copy.errInvalidCred;
  }
  if (code === 'auth/user-not-found') {
    return copy.errNotFound;
  }
  if (code === 'auth/email-already-in-use') {
    return copy.errInUse;
  }
  if (code === 'auth/weak-password') {
    return copy.errWeak;
  }
  if (code === 'auth/too-many-requests') {
    return copy.errTooMany;
  }
  if (code === 'auth/network-request-failed') {
    return copy.errNetwork;
  }
  if (code === 'auth/configuration-not-found') {
    return copy.errConfig;
  }
  return mode === 'login' ? copy.errGenericLogin : copy.errGenericReg;
};

const AuthModal = () => {
  const {
    isAuthModalOpen,
    authModalMode,
    setAuthModalMode,
    closeAuthModal,
    loginWithCredentials,
    registerWithCredentials,
    showToast,
    t,
  } = useAppContext();

  const copy = t.authModal;

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const usernameRef = useRef(null);
  const passwordRef = useRef(null);
  const confirmRef = useRef(null);

  const isRegister = authModalMode === 'register';

  const resetFormState = () => {
    setTouched({});
    setSubmitted(false);
    setServerError('');
    setShowPassword(false);
    setShowConfirm(false);
  };

  useEffect(() => {
    if (!isAuthModalOpen) return;
    resetFormState();
    const timer = setTimeout(() => usernameRef.current?.focus(), 60);
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !submitting) closeAuthModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isAuthModalOpen, authModalMode, closeAuthModal, submitting]);

  if (!isAuthModalOpen) return null;

  const cleanUser = username.trim().toLowerCase().replace(/^@+/, '');

  const validateField = (field) => {
    if (field === 'username') {
      if (!cleanUser) return copy.errUserRequired;
      if (isRegister && !USERNAME_RE.test(cleanUser)) return copy.errUserReg;
      if (!isRegister && (cleanUser.length < 3 || /\s/.test(cleanUser))) return copy.errUserLogin;
      return '';
    }
    if (field === 'password') {
      if (!password) return copy.errPassRequired;
      if (isRegister && !PASSWORD_RE.test(password)) return copy.errPassReg;
      return '';
    }
    if (field === 'confirmPassword' && isRegister) {
      if (!confirmPassword) return copy.errConfirmRequired;
      if (confirmPassword !== password) return copy.errConfirmMatch;
      return '';
    }
    return '';
  };

  const getVisibleError = (field) => {
    if (!submitted && !touched[field]) return '';
    return validateField(field);
  };

  const usernameError = getVisibleError('username');
  const passwordError = getVisibleError('password');
  const confirmError = getVisibleError('confirmPassword');

  const handleSwitchMode = (nextMode) => {
    if (submitting || nextMode === authModalMode) return;
    setAuthModalMode(nextMode);
    setConfirmPassword('');
    resetFormState();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitted(true);
    setServerError('');

    const uErr = validateField('username');
    const pErr = validateField('password');
    const cErr = validateField('confirmPassword');

    if (uErr) {
      usernameRef.current?.focus();
      return;
    }
    if (pErr) {
      passwordRef.current?.focus();
      return;
    }
    if (cErr) {
      confirmRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      if (isRegister) {
        await registerWithCredentials(cleanUser, password);
        showToast(copy.toastCreated.replace('{u}', cleanUser));
      } else {
        await loginWithCredentials(cleanUser, password);
        showToast(copy.toastWelcome.replace('{u}', cleanUser));
      }
      setUsername('');
      setPassword('');
      setConfirmPassword('');
      closeAuthModal();
    } catch (err) {
      setServerError(mapAuthError(err, authModalMode, copy));
    } finally {
      setSubmitting(false);
    }
  };

  const hasMinLen = password.length >= 8;
  const hasLetter = /[A-Za-z]/.test(password);
  const hasDigit = /\d/.test(password);

  return createPortal(
    <div
      className="auth-modal-overlay"
      onClick={() => !submitting && closeAuthModal()}
    >
      <div
        className="auth-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="auth-modal-header">
          <div>
            <span className="auth-kicker">{copy.kicker}</span>
            <h2 id="auth-modal-title" className="auth-modal-title">
              {isRegister ? copy.titleRegister : copy.titleLogin}
            </h2>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={closeAuthModal}
            disabled={submitting}
            aria-label={copy.closeLabel}
          >
            ✕
          </button>
        </div>

        <p className="auth-modal-sub">{copy.sub}</p>

        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={!isRegister}
            className={`auth-tab ${!isRegister ? 'active' : ''}`}
            onClick={() => handleSwitchMode('login')}
          >
            {copy.tabLogin}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isRegister}
            className={`auth-tab ${isRegister ? 'active' : ''}`}
            onClick={() => handleSwitchMode('register')}
          >
            {copy.tabRegister}
          </button>
        </div>

        {serverError && (
          <div className="auth-server-error" role="alert">
            <AlertCircle size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>{serverError}</span>
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="auth-field">
            <label htmlFor="auth-username" className="auth-label">
              {copy.usernameLabel} <span aria-hidden="true">*</span>
            </label>
            {isRegister && (
              <span id="auth-username-hint" className="auth-hint">
                {copy.usernameHint}
              </span>
            )}
            <input
              ref={usernameRef}
              id="auth-username"
              name="username"
              type="text"
              className={`auth-input ${usernameError ? 'is-invalid' : ''}`}
              placeholder="alex_lifter"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                if (serverError) setServerError('');
              }}
              onBlur={() => setTouched((prev) => ({ ...prev, username: true }))}
              autoComplete="username"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="next"
              aria-invalid={Boolean(usernameError)}
              aria-describedby={
                [isRegister ? 'auth-username-hint' : '', usernameError ? 'auth-username-error' : '']
                  .filter(Boolean)
                  .join(' ') || undefined
              }
              required
            />
            {usernameError && (
              <div id="auth-username-error" className="auth-field-error" role="status">
                <span>{usernameError}</span>
              </div>
            )}
          </div>

          <div className="auth-field">
            <label htmlFor="auth-password" className="auth-label">
              {copy.passwordLabel} <span aria-hidden="true">*</span>
            </label>
            {isRegister && (
              <ul id="auth-password-rules" className="auth-rules">
                <li className={hasMinLen ? 'met' : ''}>{copy.ruleLen}</li>
                <li className={hasLetter ? 'met' : ''}>{copy.ruleLetter}</li>
                <li className={hasDigit ? 'met' : ''}>{copy.ruleDigit}</li>
              </ul>
            )}
            <div className="auth-password-wrap">
              <input
                ref={passwordRef}
                id="auth-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                className={`auth-input has-toggle ${passwordError ? 'is-invalid' : ''}`}
                placeholder="••••••••"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (serverError) setServerError('');
                }}
                onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                enterKeyHint={isRegister ? 'next' : 'done'}
                aria-invalid={Boolean(passwordError)}
                aria-describedby={
                  [isRegister ? 'auth-password-rules' : '', passwordError ? 'auth-password-error' : '']
                    .filter(Boolean)
                    .join(' ') || undefined
                }
                required
              />
              <button
                type="button"
                className="auth-eye-btn"
                aria-pressed={showPassword}
                aria-label={showPassword ? copy.hidePass : copy.showPass}
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? <EyeOff size={16} strokeWidth={1.6} /> : <Eye size={16} strokeWidth={1.6} />}
              </button>
            </div>
            {passwordError && (
              <div id="auth-password-error" className="auth-field-error" role="status">
                <span>{passwordError}</span>
              </div>
            )}
          </div>

          {isRegister && (
            <div className="auth-field">
              <label htmlFor="auth-confirm-password" className="auth-label">
                {copy.confirmLabel} <span aria-hidden="true">*</span>
              </label>
              <div className="auth-password-wrap">
                <input
                  ref={confirmRef}
                  id="auth-confirm-password"
                  name="confirmPassword"
                  type={showConfirm ? 'text' : 'password'}
                  className={`auth-input has-toggle ${confirmError ? 'is-invalid' : ''}`}
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (serverError) setServerError('');
                  }}
                  onBlur={() => setTouched((prev) => ({ ...prev, confirmPassword: true }))}
                  autoComplete="new-password"
                  enterKeyHint="done"
                  aria-invalid={Boolean(confirmError)}
                  aria-describedby={confirmError ? 'auth-confirm-error' : undefined}
                  required
                />
                <button
                  type="button"
                  className="auth-eye-btn"
                  aria-pressed={showConfirm}
                  aria-label={showConfirm ? copy.hidePass : copy.showPass}
                  onClick={() => setShowConfirm((prev) => !prev)}
                >
                  {showConfirm ? <EyeOff size={16} strokeWidth={1.6} /> : <Eye size={16} strokeWidth={1.6} />}
                </button>
              </div>
              {confirmError && (
                <div id="auth-confirm-error" className="auth-field-error" role="status">
                  <span>{confirmError}</span>
                </div>
              )}
            </div>
          )}

          <button type="submit" className="auth-submit-btn" disabled={submitting}>
            {submitting
              ? isRegister
                ? copy.submittingRegister
                : copy.submittingLogin
              : isRegister
                ? copy.submitRegister
                : copy.submitLogin}
          </button>
        </form>
      </div>
    </div>,
    document.body
  );
};

export default AuthModal;
