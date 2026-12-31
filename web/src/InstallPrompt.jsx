import { useState, useEffect } from "react";
import { CloseIcon } from "./Icons";

export default function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);

  useEffect(() => {
    const dismissed = sessionStorage.getItem("baza_pwa_dismissed");
    if (dismissed) {
      setIsDismissed(true);
      return;
    }

    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowPrompt(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone;
    if (isStandalone) {
      setShowPrompt(false);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setShowPrompt(false);
    }
    setDeferredPrompt(null);
  };

  const handleDismiss = () => {
    setShowPrompt(false);
    setIsDismissed(true);
    sessionStorage.setItem("baza_pwa_dismissed", "true");
  };

  if (!showPrompt || isDismissed) return null;

  return (
    <aside className="install-banner" aria-label="Install Bazaa app">
      <div className="install-banner-info">
        <img
          src="/pwa-icon.svg"
          alt="Bazaa app icon"
          width="42"
          height="42"
          style={{ borderRadius: "var(--r-sm)", flexShrink: 0 }}
        />
        <div>
          <div className="install-banner-title">Install Bazaa</div>
          <div className="install-banner-sub">
            Fast one-handed access across Kigali
          </div>
        </div>
      </div>

      <div className="install-banner-actions">
        <button
          type="button"
          className="install-banner-cta"
          onClick={handleInstallClick}
        >
          Install
        </button>
        <button
          type="button"
          className="install-banner-dismiss"
          onClick={handleDismiss}
          aria-label="Close install prompt"
        >
          <CloseIcon size={16} />
        </button>
      </div>
    </aside>
  );
}
