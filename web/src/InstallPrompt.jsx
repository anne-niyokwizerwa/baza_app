import { useState, useEffect } from "react";

export default function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);

  useEffect(() => {
    // Check if user already dismissed install banner in this session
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

    // Also check if already running in standalone mode (installed app)
    const isStandalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone;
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
    <div style={{
      position: "fixed",
      bottom: "20px",
      left: "50%",
      transform: "translateX(-50%)",
      zIndex: 9999,
      width: "calc(100% - 32px)",
      maxWidth: "460px",
      backgroundColor: "#ffffff",
      borderRadius: "16px",
      boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.15), 0 8px 10px -6px rgba(0, 0, 0, 0.1)",
      border: "1px solid #e2e8f0",
      padding: "14px 18px",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: "14px",
      animation: "slideUp 0.3s ease-out"
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
        <img 
          src="/pwa-icon.svg" 
          alt="Bazaa App" 
          style={{ width: "42px", height: "42px", borderRadius: "10px", flexShrink: 0 }}
        />
        <div>
          <div style={{ fontWeight: 700, fontSize: "14px", color: "#0f172a" }}>
            Install Bazaa
          </div>
          <div style={{ fontSize: "12px", color: "#64748b" }}>
            Install for quick mobile access in Kigali
          </div>
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>
        <button
          onClick={handleInstallClick}
          style={{
            backgroundColor: "#166534",
            color: "#ffffff",
            border: "none",
            borderRadius: "10px",
            padding: "8px 14px",
            fontSize: "13px",
            fontWeight: 600,
            cursor: "pointer",
            transition: "background 0.2s"
          }}
          onMouseOver={(e) => e.currentTarget.style.backgroundColor = "#14532d"}
          onMouseOut={(e) => e.currentTarget.style.backgroundColor = "#166534"}
        >
          Install
        </button>
        <button
          onClick={handleDismiss}
          style={{
            background: "none",
            border: "none",
            color: "#94a3b8",
            fontSize: "18px",
            lineHeight: 1,
            cursor: "pointer",
            padding: "4px"
          }}
          aria-label="Close install prompt"
        >
          ×
        </button>
      </div>
    </div>
  );
}