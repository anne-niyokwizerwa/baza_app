import { useEffect, useState, useRef } from "react";
import { API_BASE } from "./config";
import { useLanguage } from "./LanguageContext";
import { useTheme } from "./ThemeContext";

export default function Navbar() {
  const { lang, setLang, t } = useLanguage();
  const { theme, toggleTheme, isDark } = useTheme();
  const [profile, setProfile] = useState(null);
  const [userPoints, setUserPoints] = useState(12);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  const token = localStorage.getItem("baza_token");
  const storedUsername = localStorage.getItem("baza_username");

  useEffect(() => {
    if (token) {
      fetch(`${API_BASE}/profile/`, {
        headers: { Authorization: `Token ${token}` },
      })
        .then((res) => {
          if (!res.ok) throw new Error("Failed to fetch profile");
          return res.json();
        })
        .then((data) => {
          if (data) {
            setProfile(data);
            if (data.points != null) {
              setUserPoints(data.points);
            }
          }
        })
        .catch(() => {});
    }
  }, [token]);

  // Click-outside listener for profile dropdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setProfileDropdownOpen(false);
      }
    };

    if (profileDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [profileDropdownOpen]);

  const username = profile?.username || storedUsername || "";
  const points = profile?.points ?? userPoints;
  const isVendor = Boolean(profile?.vendor || profile?.role === "Vendor" || localStorage.getItem("baza_role") === "Vendor");
  const isModerator = Boolean(
    profile?.is_moderator ||
    profile?.role === "Moderator" ||
    localStorage.getItem("baza_is_moderator") === "true" ||
    localStorage.getItem("baza_role") === "Moderator"
  );

  const logout = () => {
    localStorage.removeItem("baza_token");
    localStorage.removeItem("baza_username");
    localStorage.removeItem("baza_is_moderator");
    localStorage.removeItem("baza_role");
    window.location.href = "/";
  };

  const handleQuestionsClick = (e) => {
    e.preventDefault();
    if (window.location.pathname === "/" || window.location.pathname === "/my-questions") {
      const el = document.getElementById("questions-section");
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
        return;
      }
    }
    window.location.href = "/#questions-section";
  };

  const handleAskClick = () => {
    if (window.location.pathname === "/" || window.location.pathname === "/my-questions") {
      window.dispatchEvent(new CustomEvent("baza:open-ask-modal"));
      const el = document.getElementById("questions-section");
      if (el) el.scrollIntoView({ behavior: "smooth" });
    } else {
      window.location.href = "/?ask=true";
    }
  };

  return (
    <nav className="navbar">
      {/* LEFT SIDE: Always show Logo, Questions, Prices, Vendors, For vendors */}
      <div className="nav-left">
        <div className="nav-brand">
          <a href="/" className="logo">
            Bazaa
          </a>
        </div>

        <div className="nav-main-links">
          <a
            href="/#questions-section"
            className="nav-link"
            onClick={handleQuestionsClick}
          >
            {t("navQuestions")}
          </a>

          <a href="/prices" className="nav-link">
            {t("navPrices")}
          </a>

          <a href="/vendors" className="nav-link">
            {t("navVendors")}
          </a>

          <a href="/for-vendors" className="nav-link">
            {t("navForVendors")}
          </a>
        </div>
      </div>

      {/* RIGHT SIDE: [Language Toggle] | [Profile Dropdown ▾] | Ask (or Login if logged out) */}
      <div className="nav-links">
        {/* Language selector toggle */}
        <div className="nav-lang-toggle" style={{ display: "inline-flex", alignItems: "center", background: "var(--toggle-bg, #f1ede6)", borderRadius: "20px", padding: "2px", border: "1px solid var(--toggle-border, #e2dbcf)", marginRight: "6px" }}>
          <button
            type="button"
            onClick={() => setLang("English")}
            style={{
              border: "none",
              borderRadius: "16px",
              padding: "4px 9px",
              fontSize: "12px",
              fontWeight: 600,
              cursor: "pointer",
              background: lang === "English" ? "#065f46" : "transparent",
              color: lang === "English" ? "#ffffff" : "var(--text-muted, #4b5563)",
              transition: "all 0.15s ease",
            }}
            title="English"
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => setLang("Kinyarwanda")}
            style={{
              border: "none",
              borderRadius: "16px",
              padding: "4px 9px",
              fontSize: "12px",
              fontWeight: 600,
              cursor: "pointer",
              background: lang === "Kinyarwanda" ? "#065f46" : "transparent",
              color: lang === "Kinyarwanda" ? "#ffffff" : "var(--text-muted, #4b5563)",
              transition: "all 0.15s ease",
            }}
            title="Ikinyarwanda"
          >
            RW
          </button>
        </div>

        {/* Theme Toggle Button (Sun for Light / Moon for Dark) */}
        <button
          type="button"
          onClick={toggleTheme}
          className="theme-toggle-btn"
          aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
          title={isDark ? "Light mode (Sun)" : "Dark mode (Moon)"}
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: "36px",
            height: "36px",
            borderRadius: "50%",
            border: "1px solid var(--border-light, #e2dbcf)",
            background: "var(--toggle-bg, #f1ede6)",
            color: "var(--text-main, #0f291e)",
            cursor: "pointer",
            fontSize: "17px",
            transition: "all 0.2s ease",
            padding: 0,
            marginRight: "6px"
          }}
        >
          {isDark ? (
            <span role="img" aria-label="Sun">☀️</span>
          ) : (
            <span role="img" aria-label="Moon">🌙</span>
          )}
        </button>

        {token ? (
          <>
            <div className="nav-profile-dropdown" ref={dropdownRef}>
              <button
                type="button"
                className="nav-profile-trigger"
                onClick={() => setProfileDropdownOpen((prev) => !prev)}
                aria-expanded={profileDropdownOpen}
                aria-haspopup="true"
              >
                <span className="nav-profile-avatar">
                  {(username ? username.charAt(0) : "U").toUpperCase()}
                </span>
                <span className="nav-profile-name">{username || "Account"}</span>
                <span
                  className={`nav-profile-caret ${
                    profileDropdownOpen ? "open" : ""
                  }`}
                >
                  ▾
                </span>
              </button>

              {profileDropdownOpen && (
                <div className="nav-dropdown-menu">
                  <div className="nav-dropdown-header">
                    <span className="nav-dropdown-user-label">
                      {t("navSignedInAs")} {isModerator && <span style={{ color: "#7c3aed", fontWeight: 800 }}>• ADMIN</span>}
                    </span>
                    <strong className="nav-dropdown-username">
                      {username || "User"}
                    </strong>
                    <span className="nav-dropdown-points" style={{ fontSize: 12, color: "var(--brand-green)", fontWeight: 600, marginTop: 2 }}>
                      {points} {t("navCommunityPts")}
                    </span>
                  </div>
                  <div className="nav-dropdown-divider" />

                  <a href="/profile" className="nav-dropdown-item">
                    {t("navProfile")}
                  </a>

                  <a href="/my-questions" className="nav-dropdown-item">
                    {t("navMyQuestions")}
                  </a>

                  <a href="/my-answers" className="nav-dropdown-item">
                    {t("navMyAnswers")}
                  </a>

                  {isVendor && (
                    <a href="/vendor-dashboard" className="nav-dropdown-item">
                      {t("navVendorDashboard")}
                    </a>
                  )}

                  {isModerator && (
                    <>
                      <div className="nav-dropdown-divider" />
                      <a
                        href="/admin"
                        className="nav-dropdown-item"
                        style={{ color: "#22c55e", fontWeight: 800 }}
                      >
                        {t("navAdminDashboard")}
                      </a>
                    </>
                  )}

                  <div className="nav-dropdown-divider" />
                  <button
                    type="button"
                    className="nav-dropdown-item nav-dropdown-logout"
                    onClick={() => {
                      setProfileDropdownOpen(false);
                      logout();
                    }}
                  >
                    {t("navLogout")}
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              className="nav-ask-btn"
              onClick={handleAskClick}
            >
              {t("navAsk")}
            </button>
          </>
        ) : (
          <a href="/login" className="nav-login-btn">
            {t("navLogin")}
          </a>
        )}
      </div>
    </nav>
  );
}
