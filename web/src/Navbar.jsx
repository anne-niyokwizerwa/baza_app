import { useEffect, useState, useRef } from "react";
import { API_BASE } from "./config";
import { useLanguage } from "./LanguageContext";
import { useTheme } from "./ThemeContext";
import {
  SunIcon,
  MoonIcon,
  ChevronDownIcon,
  UserIcon,
  QuestionIcon,
  ChatIcon,
  StoreIcon,
  ChartIcon,
} from "./Icons";

export default function Navbar() {
  const { lang, setLang, t } = useLanguage();
  const { toggleTheme, isDark } = useTheme();
  const [profile, setProfile] = useState(null);
  const [userPoints, setUserPoints] = useState(0);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  const token = localStorage.getItem("baza_token");
  const storedUsername = localStorage.getItem("baza_username");
  const currentPath = window.location.pathname;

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

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setProfileDropdownOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") setProfileDropdownOpen(false);
    };

    if (profileDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleEscape);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [profileDropdownOpen]);

  const username = profile?.username || storedUsername || "";
  const points = profile?.points ?? userPoints;
  const isVendor = Boolean(
    profile?.vendor ||
      profile?.role === "Vendor" ||
      localStorage.getItem("baza_role") === "Vendor"
  );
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
    if (currentPath === "/" || currentPath === "/my-questions") {
      const el = document.getElementById("questions-section");
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
        return;
      }
    }
    window.location.href = "/#questions-section";
  };

  const handleAskClick = () => {
    if (currentPath === "/" || currentPath === "/my-questions") {
      window.dispatchEvent(new CustomEvent("baza:open-ask-modal"));
    } else {
      window.location.href = "/?ask=true";
    }
  };

  const isQuestionsPage = currentPath === "/" || currentPath === "/my-questions";
  const isPricesPage = currentPath === "/prices";
  const isVendorsPage = currentPath.startsWith("/vendors");
  const isForVendorsPage = currentPath === "/for-vendors";

  const navItems = (
    <>
      <a
        href="/#questions-section"
        className="nav-link"
        aria-current={isQuestionsPage ? "page" : undefined}
        onClick={handleQuestionsClick}
      >
        {t("navQuestions")}
      </a>

      <a
        href="/prices"
        className="nav-link"
        aria-current={isPricesPage ? "page" : undefined}
      >
        {t("navPrices")}
      </a>

      <a
        href="/vendors"
        className="nav-link"
        aria-current={isVendorsPage ? "page" : undefined}
      >
        {t("navVendors")}
      </a>

      <a
        href="/for-vendors"
        className="nav-link"
        aria-current={isForVendorsPage ? "page" : undefined}
      >
        {t("navForVendors")}
      </a>
    </>
  );

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="nav-left">
          <div className="nav-brand">
            <a href="/" className="logo" aria-label="Bazaa Home">
              Bazaa
              <span className="logo-dot" aria-hidden="true" />
            </a>
          </div>

          <nav className="nav-main-links" aria-label="Primary">
            {navItems}
          </nav>
        </div>

        <div className="nav-links">
          <div className="nav-lang-toggle" role="group" aria-label="Language">
            <button
              type="button"
              onClick={() => setLang("English")}
              className={`nav-lang-btn ${lang === "English" ? "active" : ""}`}
              aria-pressed={lang === "English"}
              title="English"
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang("Kinyarwanda")}
              className={`nav-lang-btn ${lang === "Kinyarwanda" ? "active" : ""}`}
              aria-pressed={lang === "Kinyarwanda"}
              title="Ikinyarwanda"
            >
              RW
            </button>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            className="theme-toggle-btn"
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            title={isDark ? "Switch to light mode" : "Switch to dark mode"}
          >
            {isDark ? <SunIcon size={18} /> : <MoonIcon size={18} />}
          </button>

          {token ? (
            <>
              <div className="nav-profile-dropdown" ref={dropdownRef}>
                <button
                  type="button"
                  className="nav-profile-trigger"
                  onClick={() => setProfileDropdownOpen((prev) => !prev)}
                  aria-expanded={profileDropdownOpen}
                  aria-haspopup="menu"
                  aria-label="Account menu"
                >
                  <span className="nav-profile-avatar" aria-hidden="true">
                    {(username ? username.charAt(0) : "U").toUpperCase()}
                  </span>
                  <span className="nav-profile-name">{username || "Account"}</span>
                  <span
                    className={`nav-profile-caret ${
                      profileDropdownOpen ? "open" : ""
                    }`}
                  >
                    <ChevronDownIcon size={15} />
                  </span>
                </button>

                {profileDropdownOpen && (
                  <div className="nav-dropdown-menu" role="menu">
                    <div className="nav-dropdown-header">
                      <span className="nav-dropdown-user-label">
                        <span>{t("navSignedInAs")}</span>
                        {isModerator && (
                          <span className="nav-admin-tag">Admin</span>
                        )}
                      </span>
                      <strong className="nav-dropdown-username">
                        {username || "User"}
                      </strong>
                      <span className="nav-dropdown-points">
                        {points} {t("navCommunityPts")}
                      </span>
                    </div>

                    <div className="nav-dropdown-divider" />

                    <a href="/profile" className="nav-dropdown-item" role="menuitem">
                      <UserIcon size={16} />
                      <span>{t("navProfile")}</span>
                    </a>

                    <a href="/my-questions" className="nav-dropdown-item" role="menuitem">
                      <QuestionIcon size={16} />
                      <span>{t("navMyQuestions")}</span>
                    </a>

                    <a href="/my-answers" className="nav-dropdown-item" role="menuitem">
                      <ChatIcon size={16} />
                      <span>{t("navMyAnswers")}</span>
                    </a>

                    {isVendor && (
                      <a href="/vendor-dashboard" className="nav-dropdown-item" role="menuitem">
                        <StoreIcon size={16} />
                        <span>{t("navVendorDashboard")}</span>
                      </a>
                    )}

                    {isModerator && (
                      <>
                        <div className="nav-dropdown-divider" />
                        <a
                          href="/admin"
                          className="nav-dropdown-item nav-dropdown-item-admin"
                          role="menuitem"
                        >
                          <ChartIcon size={16} />
                          <span>{t("navAdminDashboard")}</span>
                        </a>
                      </>
                    )}

                    <div className="nav-dropdown-divider" />
                    <button
                      type="button"
                      className="nav-dropdown-item nav-dropdown-logout"
                      role="menuitem"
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
      </div>

      {/* Mobile horizontal nav row (no cramped wrapping at 390px) */}
      <nav className="nav-mobile-strip" aria-label="Mobile navigation">
        {navItems}
      </nav>
    </header>
  );
}
