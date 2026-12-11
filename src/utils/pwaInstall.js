let deferredPrompt = null;
const listeners = new Set();

const notify = () => {
  listeners.forEach((cb) => cb());
};

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    notify();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    notify();
  });
}

export function subscribePwaInstall(cb) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function isPwaStandalone() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    Boolean(window.navigator.standalone)
  );
}

export function canTriggerPwaInstall() {
  return Boolean(deferredPrompt) && !isPwaStandalone();
}

export async function triggerPwaInstall() {
  if (!deferredPrompt) return 'unavailable';
  await deferredPrompt.prompt();
  const res = await deferredPrompt.userChoice;
  if (res.outcome === 'accepted') {
    deferredPrompt = null;
    notify();
  }
  return res.outcome;
}
