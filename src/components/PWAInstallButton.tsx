import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

function isRunningStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    nav.standalone === true
  );
}

function isCapacitorNative(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as Window & { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return Boolean(cap?.isNativePlatform?.());
}

export function PWAInstallButton() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    setIsInstalled(isRunningStandalone() || isCapacitorNative());
    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  if (isInstalled) return null;

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
    }
  };

  if (deferredPrompt) {
    return (
      <button
        type="button"
        onClick={() => void handleInstall()}
        className="ui-transition touch-manipulation flex min-h-[46px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#ffcf54]/35 bg-[#302218] px-4 py-2.5 text-sm font-semibold leading-snug text-[#ffcf54] active:scale-[0.98] hover:bg-[#3b2a1e] cursor-pointer"
      >
        <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>অ্যাপ ইনস্টল করুন</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="ui-transition touch-manipulation flex min-h-[46px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#ffcf54]/30 bg-[#302218] px-4 py-2.5 text-sm font-semibold leading-snug text-[#ffcf54] active:scale-[0.98] hover:bg-[#3b2a1e] cursor-pointer"
        >
          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>হোম স্ক্রিনে যোগ করুন</span>
        </button>

        {showIOSGuide && (
          <div
            className="hud-safe-inset fixed inset-0 z-50 flex items-center justify-center bg-[#18100b]/72"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-xs rounded-2xl border border-[#fdf3e3]/20 bg-[#231812] p-5 text-left text-[#fff6e6] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display py-0.5 text-lg font-bold leading-snug text-[#ffcf54]">
                  হোম স্ক্রিনে যোগ করুন
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="বন্ধ করুন"
                  className="touch-manipulation flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#fdf3e3]/15 bg-[#2e2018] text-[#fdf3e3] cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#fdf3e3]/85">
                ১. Safari-এর নিচে <strong>Share</strong> বাটনে চাপ দাও।
                <br />
                ২. নিচে স্ক্রোল করে <strong>Add to Home Screen</strong> নির্বাচন করো।
              </p>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
