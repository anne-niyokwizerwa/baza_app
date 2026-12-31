import { useEffect, useState } from "react";
import ModeratorPayments from "./ModeratorPayments";
import EditQuestionModal from "./EditQuestionModal";
import FollowUpPrompt from "./FollowUpPrompt";
import MyAnswers from "./MyAnswers";
import ResetPassword from "./ResetPassword";
import Navbar from "./Navbar";
import "./App.css";
import "./enhancements.css";

import Register from "./Register";
import Login from "./Login";
import Profile from "./Profile";
import VendorProfile from "./VendorProfile";
import VendorDashboard from "./VendorDashboard";
import ModeratorVendorVerification from "./ModeratorVendorVerification";
import ModeratorUsers from "./ModeratorUsers";
import AdminDashboard from "./AdminDashboard";
import ForVendors from "./ForVendors";
import PublicVendors from "./PublicVendors";
import ChatDrawer from "./ChatDrawer";
import PriceLibrary from "./PriceLibrary";
import InstallPrompt from "./InstallPrompt";

import {
  SearchIcon,
  CloseIcon,
  PinIcon,
  CheckIcon,
  EditIcon,
  ChevronDownIcon,
  ThumbUpIcon,
  StarIcon,
  ChatIcon,
  TagIcon,
  ArrowRightIcon,
  ShieldCheckIcon,
  InkHighlight,
} from "./Icons";

import {
  API_BASE,
  QUESTION_CATEGORIES,
  KIGALI_AREAS,
  HOME_CATEGORIES,
  HOME_AREAS,
  LANGUAGES,
} from "./config";
import { useLanguage } from "./LanguageContext";

function NotFoundPage() {
  return (
    <main className="notfound-page">
      <span className="notfound-code">404 — Page not found</span>
      <h1>That Kigali address does not exist.</h1>
      <p>
        The page you followed may have moved or been removed. Head back to the
        neighbourhood question board or browse verified market prices.
      </p>
      <div className="hero-actions">
        <a href="/" className="hero-ask-btn">
          Go to questions
        </a>
        <a href="/prices" className="hero-secondary-link">
          Browse Kigali prices
          <ArrowRightIcon size={16} />
        </a>
      </div>
    </main>
  );
}

function App() {
  const path = window.location.pathname;

  const renderContent = () => {
    if (path === "/" || path === "") return <HomePage />;
    if (path === "/register") return <Register />;
    if (path === "/login") return <Login />;
    if (path.startsWith("/reset-password/")) return <ResetPassword />;
    if (path === "/profile") return <Profile />;
    if (path === "/vendor-profile") return <VendorProfile />;
    if (path === "/vendor-dashboard") return <VendorDashboard />;
    if (
      path === "/admin" ||
      path === "/admin/dashboard" ||
      path === "/moderator/dashboard"
    )
      return <AdminDashboard />;
    if (path === "/moderator") return <ModeratorVendorVerification />;
    if (path === "/moderator/payments") return <ModeratorPayments />;
    if (path === "/moderator/users" || path === "/admin/users")
      return <ModeratorUsers />;
    if (path === "/prices") return <PriceLibrary />;
    if (path === "/my-questions") return <HomePage myQuestionsOnly />;
    if (path === "/my-answers") return <MyAnswers />;
    if (path === "/for-vendors") return <ForVendors />;

    const publicVendorMatch = path.match(/^\/vendors(?:\/(\d+))?\/?$/);
    if (publicVendorMatch) {
      return <PublicVendors vendorId={publicVendorMatch[1]} />;
    }

    return <NotFoundPage />;
  };

  return (
    <>
      <Navbar />
      {renderContent()}
    </>
  );
}

// =========================================================
// HELPERS
// =========================================================

function timeAgo(dateString) {
  if (!dateString) return "";
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.max(0, Math.floor((now - date) / 1000));
  if (diffInSeconds < 60) return "just now";
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours}h ago`;
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) return `${diffInDays}d ago`;
  const diffInWeeks = Math.floor(diffInDays / 7);
  if (diffInWeeks < 4) return `${diffInWeeks}w ago`;
  const diffInMonths = Math.floor(diffInDays / 30);
  return `${diffInMonths}mo ago`;
}

function getAnswerSummary(question, t) {
  const count =
    question.answer_count ?? (question.answers ? question.answers.length : 0);
  if (count === 0) return t ? t("cardAnswersSummaryNone") : "0 answers";
  if (count === 1) return t ? `1 ${t("cardAnswersSummaryMultiple")}` : "1 answer";
  return `${count} ${t ? t("cardAnswersSummaryMultiple") : "answers"}`;
}

// =========================================================
// HOME PAGE
// =========================================================

function HomePage({ myQuestionsOnly = false }) {
  const { lang, t } = useLanguage();
  const [question, setQuestion] = useState("");
  const [response, setResponse] = useState("");
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [questionCategory, setQuestionCategory] = useState("Prices");
  const [questionArea, setQuestionArea] = useState("Kimironko");
  const [questionLanguage, setQuestionLanguage] = useState(lang || "English");
  const [offersAllowed, setOffersAllowed] = useState(true);
  const [searchText, setSearchText] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [areaFilter, setAreaFilter] = useState("");
  const [showAskModal, setShowAskModal] = useState(false);

  const [modalSearchResults, setModalSearchResults] = useState([]);
  const [modalSearchLoading, setModalSearchLoading] = useState(false);

  const token = localStorage.getItem("baza_token");

  useEffect(() => {
    setQuestionLanguage(lang);
  }, [lang]);

  useEffect(() => {
    const handleOpenAsk = () => setShowAskModal(true);
    window.addEventListener("baza:open-ask-modal", handleOpenAsk);

    const params = new URLSearchParams(window.location.search);
    if (params.get("ask") === "true") {
      setShowAskModal(true);
      window.history.replaceState({}, document.title, window.location.pathname);
    }

    return () => {
      window.removeEventListener("baza:open-ask-modal", handleOpenAsk);
    };
  }, []);

  const visibleQuestions = myQuestionsOnly
    ? questions.filter((item) => item.is_asker)
    : questions;

  const answeredCount = questions.filter(
    (q) => (q.answer_count ?? 0) > 0
  ).length;
  const activeAreasCount = new Set(
    questions.map((q) => q.area).filter(Boolean)
  ).size;

  const loadQuestions = async ({
    search = searchText,
    category = categoryFilter,
    area = areaFilter,
  } = {}) => {
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (category) params.set("category", category);
      if (area) params.set("area", area);
      const queryString = params.toString();

      const res = await fetch(
        `${API_BASE}/questions/${queryString ? `?${queryString}` : ""}`,
        {
          headers: token ? { Authorization: `Token ${token}` } : {},
        }
      );

      const data = await res.json();
      if (res.ok) {
        setQuestions(Array.isArray(data) ? data : []);
      }
    } catch {
      // network error handled silently in feed
    }
  };

  useEffect(() => {
    loadQuestions();
  }, []);

  useEffect(() => {
    if (!showAskModal) return;
    if (!question.trim() || question.trim().length < 4) {
      setModalSearchResults([]);
      return;
    }

    const timeout = setTimeout(async () => {
      setModalSearchLoading(true);
      try {
        const res = await fetch(
          `${API_BASE}/questions/?search=${encodeURIComponent(
            question.trim()
          )}&similar=1`,
          {
            headers: token ? { Authorization: `Token ${token}` } : {},
          }
        );
        const data = await res.json();
        if (res.ok) {
          setModalSearchResults(Array.isArray(data) ? data.slice(0, 3) : []);
        }
      } catch {
        // ignore
      } finally {
        setModalSearchLoading(false);
      }
    }, 400);

    return () => clearTimeout(timeout);
  }, [question, showAskModal, token]);

  const clearQuestionFilters = () => {
    setSearchText("");
    setCategoryFilter("");
    setAreaFilter("");
    loadQuestions({ search: "", category: "", area: "" });
  };

  const askBaza = async () => {
    if (!token) {
      setResponse("Please sign in before asking a question.");
      return;
    }

    if (!question.trim()) {
      setResponse("Please enter a question.");
      return;
    }

    setLoading(true);
    setResponse("");

    try {
      const res = await fetch(`${API_BASE}/questions/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Token ${token}`,
        },
        body: JSON.stringify({
          question,
          category: questionCategory,
          area: questionArea,
          language: questionLanguage,
          offers_allowed: offersAllowed,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setResponse("Question posted to the Kigali community.");
        setQuestion("");
        setShowAskModal(false);
        setModalSearchResults([]);
        loadQuestions();
      } else {
        setResponse(data.error || "Could not post your question.");
      }
    } catch {
      setResponse("Could not connect to the Bazaa server.");
    }

    setLoading(false);
  };

  return (
    <main className="app">
      {/* HERO — Editorial 2-Column Kigali Noticeboard */}
      <section className="hero-wrapper">
        <div className="hero-grid">
          <div className="hero-copy">
            <h1>
              {t("heroTitlePrefix")}{" "}
              <InkHighlight>{t("heroTitleHighlight")}</InkHighlight>.
            </h1>
            <p>{t("heroSubtitle")}</p>
            <div className="hero-actions">
              <button
                type="button"
                className="hero-ask-btn"
                onClick={() => setShowAskModal(true)}
              >
                {t("heroAskBtn")}
              </button>
              <a href="/prices" className="hero-secondary-link">
                {t("heroSecondaryBtn")}
                <ArrowRightIcon size={16} />
              </a>
            </div>
          </div>

          <aside className="hero-ledger" aria-label="Kigali community overview">
            <div className="hero-ledger-head">
              <h2 className="hero-ledger-title">Kigali board ledger</h2>
              <span className="hero-ledger-city">Live in RWF</span>
            </div>

            <div className="hero-stats-grid">
              <div className="hero-stat">
                <span className="hero-stat-value">{questions.length}</span>
                <span className="hero-stat-label">Questions</span>
              </div>
              <div className="hero-stat">
                <span className="hero-stat-value">{answeredCount}</span>
                <span className="hero-stat-label">Answered</span>
              </div>
              <div className="hero-stat">
                <span className="hero-stat-value">
                  {activeAreasCount || HOME_AREAS.length}
                </span>
                <span className="hero-stat-label">Kigali areas</span>
              </div>
            </div>

            <div className="hero-ledger-links">
              <a href="/prices" className="hero-ledger-link">
                <span>Check fair street prices</span>
                <ArrowRightIcon size={15} />
              </a>
              <a href="/vendors" className="hero-ledger-link">
                <span>Browse verified local shops</span>
                <ArrowRightIcon size={15} />
              </a>
              <a href="/for-vendors" className="hero-ledger-link">
                <span>Sell to active Kigali buyers</span>
                <ArrowRightIcon size={15} />
              </a>
            </div>
          </aside>
        </div>
      </section>

      {/* SEARCH & FILTERS */}
      <section className="feed-controls-section" aria-label="Search and filter questions">
        <form
          className="home-search-form"
          onSubmit={(e) => {
            e.preventDefault();
            loadQuestions();
          }}
        >
          <label htmlFor="home-search" className="sr-only">
            Search Kigali questions
          </label>
          <span className="home-search-icon">
            <SearchIcon size={18} />
          </span>
          <input
            id="home-search"
            type="search"
            className="home-search-input"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder={t("searchPlaceholder")}
          />
          {searchText && (
            <button
              type="button"
              className="home-search-clear"
              aria-label="Clear search"
              onClick={() => {
                setSearchText("");
                loadQuestions({ search: "" });
              }}
            >
              <CloseIcon size={16} />
            </button>
          )}
          <button type="submit" className="home-search-submit">
            {t("searchBtn")}
          </button>
        </form>

        <div className="filter-pills-container">
          <div className="filter-group">
            <span className="filter-group-label">{t("filterCategoryLabel")}</span>
            <div className="pills-row">
              <button
                type="button"
                className={`pill-button ${!categoryFilter ? "active" : ""}`}
                aria-pressed={!categoryFilter}
                onClick={() => {
                  setCategoryFilter("");
                  loadQuestions({ category: "" });
                }}
              >
                {t("filterAll")}
              </button>
              {HOME_CATEGORIES.map((cat) => {
                const catTranslationKey =
                  cat === "Prices"
                    ? "catPrices"
                    : cat === "Where to buy"
                    ? "catWhereToBuy"
                    : cat === "Transport"
                    ? "catTransport"
                    : cat === "Housing"
                    ? "catHousing"
                    : cat === "Services"
                    ? "catServices"
                    : cat === "How to…"
                    ? "catHowTo"
                    : null;
                const label = catTranslationKey ? t(catTranslationKey) : cat;
                const active = categoryFilter === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    className={`pill-button ${active ? "active" : ""}`}
                    aria-pressed={active}
                    onClick={() => {
                      const next = active ? "" : cat;
                      setCategoryFilter(next);
                      loadQuestions({ category: next });
                    }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="filter-group">
            <span className="filter-group-label">{t("filterAreaLabel")}</span>
            <div className="pills-row">
              <button
                type="button"
                className={`pill-button ${!areaFilter ? "active" : ""}`}
                aria-pressed={!areaFilter}
                onClick={() => {
                  setAreaFilter("");
                  loadQuestions({ area: "" });
                }}
              >
                {t("filterAllAreas")}
              </button>
              {HOME_AREAS.map((area) => {
                const active = areaFilter === area;
                return (
                  <button
                    key={area}
                    type="button"
                    className={`pill-button ${active ? "active" : ""}`}
                    aria-pressed={active}
                    onClick={() => {
                      const next = active ? "" : area;
                      setAreaFilter(next);
                      loadQuestions({ area: next });
                    }}
                  >
                    {area}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* FOLLOW-UP PROMPT */}
      {!myQuestionsOnly && <FollowUpPrompt />}

      {/* QUESTIONS FEED */}
      <section id="questions-section" className="questions-feed-container">
        {(categoryFilter || areaFilter || searchText) && (
          <div className="feed-active-bar">
            <p style={{ margin: 0 }}>
              {t("showingFilter")}{" "}
              <strong>{categoryFilter || t("filterAll")}</strong>{" "}
              {t("inLocation")}{" "}
              <strong>{areaFilter || t("filterAllAreas")}</strong>
              {searchText && ` ${t("matching")} “${searchText}”`}
            </p>
            <button
              type="button"
              className="feed-reset-btn"
              onClick={clearQuestionFilters}
            >
              <CloseIcon size={14} />
              <span>{t("resetFilters")}</span>
            </button>
          </div>
        )}

        {response && (
          <div className="feed-feedback-banner" role="status">
            {response}
          </div>
        )}

        {myQuestionsOnly && !token ? (
          <div className="empty-state-panel">
            <h3>Sign in to view your questions</h3>
            <p>{t("emptyLoginPrompt")}</p>
            <a href="/login" className="hero-ask-btn">
              {t("emptyLoginBtn")}
            </a>
          </div>
        ) : visibleQuestions.length === 0 ? (
          <div className="empty-state-panel">
            <h3>
              {myQuestionsOnly
                ? t("emptyNoQuestionsYet")
                : searchText
                ? `No questions matching “${searchText}”`
                : t("emptyNoMatches")}
            </h3>
            <p>
              Ask the Kigali community directly and get honest answers from
              neighbours in your area.
            </p>
            <button
              type="button"
              className="hero-ask-btn"
              onClick={() => setShowAskModal(true)}
            >
              {t("emptyAskFirst")}
            </button>
          </div>
        ) : (
          visibleQuestions.map((item) => (
            <QuestionCard
              key={item.id}
              question={item}
              onQuestionChanged={loadQuestions}
            />
          ))
        )}
      </section>

      {/* ASK MODAL */}
      {showAskModal && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ask-modal-heading"
          onClick={() => setShowAskModal(false)}
        >
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2 id="ask-modal-heading">{t("askTitle")}</h2>
                <p>{t("askSubtitle")}</p>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                aria-label="Close modal"
                onClick={() => setShowAskModal(false)}
              >
                <CloseIcon size={18} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                askBaza();
              }}
            >
              <div className="modal-form-group">
                <label htmlFor="modal-question">Your question</label>
                <textarea
                  id="modal-question"
                  rows="3"
                  placeholder={t("askPlaceholder")}
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  required
                />
              </div>

              {modalSearchResults.length > 0 && (
                <div className="modal-similar-box">
                  <p className="modal-similar-title">
                    Similar questions already answered
                  </p>
                  {modalSearchResults.map((q) => (
                    <div key={q.id} className="modal-similar-item">
                      <div style={{ flex: 1 }}>
                        <p
                          style={{
                            margin: 0,
                            fontSize: "var(--text-sm)",
                            fontWeight: 600,
                            color: "var(--text)",
                          }}
                        >
                          {q.question}
                        </p>
                        <small
                          style={{
                            color: "var(--text-muted)",
                            fontSize: "var(--text-xs)",
                          }}
                        >
                          {q.answer_count}{" "}
                          {q.answer_count === 1 ? "answer" : "answers"} in{" "}
                          {q.area}
                        </small>
                      </div>
                      <button
                        type="button"
                        className="card-expand-toggle-btn"
                        onClick={() => {
                          setShowAskModal(false);
                          setQuestion("");
                          setModalSearchResults([]);
                          setTimeout(() => {
                            const el = document.getElementById(
                              `question-${q.id}`
                            );
                            if (el) {
                              el.scrollIntoView({
                                behavior: "smooth",
                                block: "center",
                              });
                            }
                          }, 100);
                        }}
                      >
                        Read this
                        <ArrowRightIcon size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {modalSearchLoading && (
                <p
                  style={{
                    fontSize: "var(--text-xs)",
                    color: "var(--text-muted)",
                    marginBottom: "var(--s-3)",
                  }}
                >
                  Checking existing answers…
                </p>
              )}

              <div className="modal-select-grid">
                <div className="modal-form-group">
                  <label htmlFor="modal-category">{t("askCategory")}</label>
                  <select
                    id="modal-category"
                    value={questionCategory}
                    onChange={(e) => setQuestionCategory(e.target.value)}
                  >
                    {QUESTION_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="modal-form-group">
                  <label htmlFor="modal-area">{t("askArea")}</label>
                  <select
                    id="modal-area"
                    value={questionArea}
                    onChange={(e) => setQuestionArea(e.target.value)}
                  >
                    {KIGALI_AREAS.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="modal-form-group">
                  <label htmlFor="modal-language">{t("askLanguage")}</label>
                  <select
                    id="modal-language"
                    value={questionLanguage}
                    onChange={(e) => setQuestionLanguage(e.target.value)}
                  >
                    {LANGUAGES.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="modal-form-group">
                <label className="modal-checkbox-row">
                  <input
                    type="checkbox"
                    checked={offersAllowed}
                    onChange={(e) => setOffersAllowed(e.target.checked)}
                  />
                  <span>{t("askVendorQuotes")}</span>
                </label>
              </div>

              {!token && (
                <p className="modal-notice-banner">{t("askLoginNotice")}</p>
              )}

              <div className="modal-actions">
                <button
                  type="button"
                  className="modal-cancel-btn"
                  onClick={() => setShowAskModal(false)}
                >
                  {t("askCancel")}
                </button>
                <button
                  type="submit"
                  className="modal-submit-btn"
                  disabled={loading}
                >
                  {loading ? t("askPosting") : t("askPostBtn")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDITORIAL FOOTER */}
      <footer className="baza-footer">
        <div className="footer-grid">
          <div>
            <p className="footer-brand-name">Bazaa</p>
            <p className="footer-brand-desc">{t("footerText")}</p>
          </div>

          <div>
            <p className="footer-col-title">Explore Kigali</p>
            <ul className="footer-col-links">
              <li>
                <a href="/#questions-section">{t("navQuestions")}</a>
              </li>
              <li>
                <a href="/prices">{t("navPrices")}</a>
              </li>
              <li>
                <a href="/vendors">{t("navVendors")}</a>
              </li>
              <li>
                <a href="/for-vendors">{t("navForVendors")}</a>
              </li>
            </ul>
          </div>

          <div>
            <p className="footer-col-title">Contact</p>
            <ul className="footer-col-links">
              <li>
                <a href="mailto:contact@bazaa.tech">contact@bazaa.tech</a>
              </li>
              <li>
                <a href="mailto:partners@bazaa.tech">partners@bazaa.tech</a>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Bazaa Kigali</span>
          <span>Vendors reach you only when you accept an offer.</span>
        </div>
      </footer>

      <InstallPrompt />
    </main>
  );
}

// =========================================================
// QUESTION CARD
// =========================================================

function VendorRatingForm({ offerId, onSubmit, submitting }) {
  const [rating, setRating] = useState("5");
  const [review, setReview] = useState("");

  const submitRating = (event) => {
    event.preventDefault();
    onSubmit(offerId, Number(rating), review);
  };

  return (
    <form className="vendor-rating-form" onSubmit={submitRating}>
      <h4>Rate your experience</h4>
      <label>
        Rating
        <select
          value={rating}
          onChange={(event) => setRating(event.target.value)}
        >
          <option value="5">5 — Excellent</option>
          <option value="4">4 — Good</option>
          <option value="3">3 — Fair</option>
          <option value="2">2 — Poor</option>
          <option value="1">1 — Very poor</option>
        </select>
      </label>
      <label>
        Review
        <textarea
          value={review}
          onChange={(event) => setReview(event.target.value)}
          placeholder="Share a short review (optional)"
          rows="3"
        />
      </label>
      <button type="submit" disabled={submitting}>
        {submitting ? "Saving rating…" : "Save rating"}
      </button>
    </form>
  );
}

function QuestionCard({ question, onQuestionChanged }) {
  const { t } = useLanguage();
  const [answers, setAnswers] = useState([]);
  const [answerText, setAnswerText] = useState("");
  const [showAnswers, setShowAnswers] = useState(false);
  const [answerMessage, setAnswerMessage] = useState("");
  const [canOfferHelp, setCanOfferHelp] = useState(
    Boolean(question.can_offer_help)
  );
  const [submittedOffer, setSubmittedOffer] = useState(null);
  const [offerLoading, setOfferLoading] = useState(false);
  const [offerMessage, setOfferMessage] = useState("");
  const [askerOffers, setAskerOffers] = useState(question.offers || []);
  const [expandedOfferIds, setExpandedOfferIds] = useState(() =>
    (question.offers || [])
      .filter((offer) => offer.status === "Accepted")
      .map((offer) => offer.id)
  );
  const [respondingOfferId, setRespondingOfferId] = useState(null);
  const [ratingOfferId, setRatingOfferId] = useState(null);
  const [askerOfferMessage, setAskerOfferMessage] = useState("");
  const [activeChatOffer, setActiveChatOffer] = useState(null);
  const [showOfferForm, setShowOfferForm] = useState(false);
  const [vendorProducts, setVendorProducts] = useState([]);
  const [selectedProductId, setSelectedProductId] = useState("");
  const [offerNote, setOfferNote] = useState("");

  const [showEdit, setShowEdit] = useState(false);
  const [localQuestion, setLocalQuestion] = useState(question);
  const [deleted, setDeleted] = useState(false);

  const token = localStorage.getItem("baza_token");
  const storedUsername = localStorage.getItem("baza_username");
  const vendorOffer = submittedOffer || question.vendor_offer;

  if (deleted) return null;

  const openOfferModal = async () => {
    if (!token) {
      setOfferMessage("Please sign in as a verified vendor first.");
      return;
    }
    setShowOfferForm(true);
    try {
      const res = await fetch(`${API_BASE}/vendor/products/`, {
        headers: { Authorization: `Token ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setVendorProducts(data);
      }
    } catch {
      // ignore
    }
  };

  const offerHelp = async (event) => {
    if (event) event.preventDefault();
    if (!token) {
      setOfferMessage("Please sign in as a verified vendor first.");
      return;
    }

    setOfferLoading(true);
    setOfferMessage("");

    try {
      const response = await fetch(
        `${API_BASE}/questions/${question.id}/offers/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Token ${token}`,
          },
          body: JSON.stringify({
            product_id: selectedProductId ? Number(selectedProductId) : null,
            note: offerNote.trim(),
          }),
        }
      );
      const data = await response.json();

      if (response.ok) {
        setSubmittedOffer(data);
        setCanOfferHelp(false);
        setShowOfferForm(false);
        setOfferMessage("Offer sent with product details.");
      } else {
        setOfferMessage(data.error || "Could not send your offer.");
      }
    } catch {
      setOfferMessage("Could not connect to the Bazaa server.");
    } finally {
      setOfferLoading(false);
    }
  };

  const respondToOffer = async (offerId, action) => {
    if (!token) {
      setAskerOfferMessage("Please sign in to respond to offers.");
      return;
    }

    setRespondingOfferId(offerId);
    setAskerOfferMessage("");

    try {
      const response = await fetch(
        `${API_BASE}/offers/${offerId}/respond/`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Token ${token}`,
          },
          body: JSON.stringify({ action }),
        }
      );
      const data = await response.json();

      if (response.ok) {
        if (action === "ignore") {
          setAskerOffers((currentOffers) =>
            currentOffers.filter((offer) => offer.id !== offerId)
          );
        } else {
          setAskerOffers((currentOffers) =>
            currentOffers.map((offer) =>
              offer.id === offerId ? data : offer
            )
          );
        }
      } else {
        setAskerOfferMessage(data.error || "Could not update this offer.");
      }
    } catch {
      setAskerOfferMessage("Could not connect to the Bazaa server.");
    } finally {
      setRespondingOfferId(null);
    }
  };

  const toggleOfferDetails = (offerId) => {
    setExpandedOfferIds((currentIds) =>
      currentIds.includes(offerId)
        ? currentIds.filter((currentId) => currentId !== offerId)
        : [...currentIds, offerId]
    );
  };

  const submitVendorRating = async (offerId, rating, review) => {
    if (!token) {
      setAskerOfferMessage("Please sign in to rate this vendor.");
      return;
    }

    setRatingOfferId(offerId);
    setAskerOfferMessage("");

    try {
      const response = await fetch(
        `${API_BASE}/offers/${offerId}/rating/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Token ${token}`,
          },
          body: JSON.stringify({ rating, review }),
        }
      );
      const data = await response.json();

      if (response.ok) {
        setAskerOffers((currentOffers) =>
          currentOffers.map((offer) =>
            offer.id === offerId ? { ...offer, vendor_rating: data } : offer
          )
        );
      } else {
        setAskerOfferMessage(data.error || "Could not save your rating.");
      }
    } catch {
      setAskerOfferMessage("Could not connect to the Bazaa server.");
    } finally {
      setRatingOfferId(null);
    }
  };

  const loadAnswers = async () => {
    try {
      const res = await fetch(
        `${API_BASE}/questions/${question.id}/answers/`,
        {
          headers: token ? { Authorization: `Token ${token}` } : {},
        }
      );

      const data = await res.json();
      if (res.ok) {
        setAnswers(Array.isArray(data) ? data : []);
      }
    } catch {
      // ignore
    }
  };

  const toggleAnswers = () => {
    if (!showAnswers) {
      loadAnswers();
    }
    setShowAnswers(!showAnswers);
  };

  const submitAnswer = async () => {
    if (!token) {
      setAnswerMessage("Please sign in before answering.");
      return;
    }

    if (!answerText.trim()) {
      setAnswerMessage("Please write an answer.");
      return;
    }

    try {
      const res = await fetch(
        `${API_BASE}/questions/${question.id}/answers/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Token ${token}`,
          },
          body: JSON.stringify({ answer: answerText }),
        }
      );

      const data = await res.json();

      if (res.ok) {
        setAnswerMessage("Answer posted.");
        setAnswerText("");
        setCanOfferHelp(Boolean(data.can_offer_help));
        loadAnswers();
      } else {
        setAnswerMessage(data.error || "Could not add answer.");
      }
    } catch {
      setAnswerMessage("Could not connect to the Bazaa server.");
    }
  };

  const upvoteAnswer = async (answerId) => {
    if (!token) {
      setAnswerMessage("Please sign in before upvoting.");
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/answers/${answerId}/upvote/`, {
        method: "POST",
        headers: { Authorization: `Token ${token}` },
      });

      const data = await res.json();

      if (res.ok) {
        setAnswers((currentAnswers) =>
          currentAnswers.map((answer) =>
            answer.id === answerId
              ? { ...answer, upvotes: data.upvotes }
              : answer
          )
        );
      } else {
        setAnswerMessage(data.error || "Could not upvote answer.");
      }
    } catch {
      setAnswerMessage("Could not connect to the Bazaa server.");
    }
  };

  const markBestAnswer = async (answerId) => {
    if (!token) {
      setAnswerMessage("Please sign in before choosing a best answer.");
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/answers/${answerId}/best/`, {
        method: "POST",
        headers: { Authorization: `Token ${token}` },
      });

      const data = await res.json();

      if (res.ok) {
        setAnswers((currentAnswers) =>
          currentAnswers.map((answer) => ({
            ...answer,
            is_best: answer.id === answerId,
            can_mark_best: false,
          }))
        );
        setAnswerMessage("Best answer selected.");
      } else {
        setAnswerMessage(data.error || "Could not mark best answer.");
      }
    } catch {
      setAnswerMessage("Could not connect to the Bazaa server.");
    }
  };

  const confirmPrice = async (answerId) => {
    if (!token) {
      setAnswerMessage("Please sign in to confirm a price.");
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/answers/${answerId}/confirm/`, {
        method: "POST",
        headers: { Authorization: `Token ${token}` },
      });

      const data = await res.json();

      if (res.ok) {
        setAnswers((currentAnswers) =>
          currentAnswers.map((answer) =>
            answer.id === answerId
              ? {
                  ...answer,
                  is_outdated: false,
                  confirmations: data.confirmations,
                  price_date: data.price_date,
                  is_my_confirmation: true,
                }
              : answer
          )
        );
        setAnswerMessage("Price confirmed for today.");
      } else {
        setAnswerMessage(data.error || "Could not confirm this price.");
      }
    } catch {
      setAnswerMessage("Could not connect to the Bazaa server.");
    }
  };

  return (
    <article id={`question-${question.id}`} className="question-card baza-card">
      <div className="card-top-meta">
        <span className="card-category-pill">
          {localQuestion.category || t("cardGeneral")}
        </span>
        <span className="card-meta-item">
          <PinIcon size={14} />
          <span>{localQuestion.area || t("cardKigaliWide")}</span>
        </span>
        <span className="card-meta-item">
          {timeAgo(localQuestion.created_at)}
        </span>
        {(localQuestion.status === "Resolved" ||
          localQuestion.status === "resolved") && (
          <span className="card-status-badge badge-resolved">
            <CheckIcon size={13} />
            <span>{t("cardResolved")}</span>
          </span>
        )}
        {!localQuestion.offers_allowed && (
          <span className="card-status-badge badge-advice-only">
            {t("cardAdviceOnly")}
          </span>
        )}
      </div>

      <h3 className="card-question-title">{localQuestion.question}</h3>

      {localQuestion.is_asker && (
        <div className="card-asker-row">
          <button
            type="button"
            className="card-edit-btn"
            onClick={() => setShowEdit(true)}
          >
            <EditIcon size={14} />
            <span>{t("cardEditBtn")}</span>
          </button>
          <span className="card-asker-note">{t("cardYouAskedThis")}</span>
        </div>
      )}

      <div className="card-answers-summary-row">
        <span className="card-answers-count">
          {getAnswerSummary(localQuestion, t)}
        </span>
        <button
          type="button"
          className="card-expand-toggle-btn"
          aria-expanded={showAnswers}
          onClick={toggleAnswers}
        >
          <span>
            {showAnswers ? t("cardHideAnswers") : t("cardViewAnswers")}
          </span>
          <span
            style={{
              display: "inline-flex",
              transform: showAnswers ? "rotate(180deg)" : "none",
              transition: "transform var(--t-fast) var(--ease)",
            }}
          >
            <ChevronDownIcon size={15} />
          </span>
        </button>
      </div>

      {showAnswers && (
        <div className="card-expanded-content">
          {localQuestion.username && (
            <small className="card-author-line">
              Asked by <strong>{localQuestion.username}</strong> on{" "}
              {new Date(localQuestion.created_at).toLocaleDateString()}
            </small>
          )}

          {canOfferHelp && !localQuestion.is_asker && !vendorOffer && (
            <>
              <button
                type="button"
                className="offer-help-button"
                onClick={openOfferModal}
              >
                Send deal quote
              </button>

              {showOfferForm && (
                <div className="offer-form-modal">
                  <h4>Send deal quote to asker</h4>
                  {vendorProducts.length > 0 && (
                    <label className="offer-form-field">
                      Attach product from catalog (optional)
                      <select
                        value={selectedProductId}
                        onChange={(e) => setSelectedProductId(e.target.value)}
                      >
                        <option value="">No product selected</option>
                        {vendorProducts.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}{" "}
                            {p.price_rwf != null
                              ? `(${Number(p.price_rwf).toLocaleString()} RWF)`
                              : ""}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}

                  <label className="offer-form-field">
                    Price quote and details
                    <textarea
                      placeholder="Example: In stock at 350,000 RWF with same-day delivery in Remera."
                      value={offerNote}
                      onChange={(e) => setOfferNote(e.target.value)}
                      rows="3"
                    />
                  </label>

                  <div className="offer-modal-actions">
                    <button
                      type="button"
                      onClick={offerHelp}
                      disabled={offerLoading}
                    >
                      {offerLoading ? "Sending…" : "Send quote"}
                    </button>
                    <button
                      type="button"
                      className="cancel-button"
                      onClick={() => setShowOfferForm(false)}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {vendorOffer && !localQuestion.is_asker && (
            <div className="vendor-offer-details" role="status">
              <p>
                <strong>Vendor:</strong> {vendorOffer.vendor_name}
              </p>
              <p>
                <strong>Status:</strong> {vendorOffer.status}
              </p>
              {vendorOffer.product && (
                <div className="offer-product-badge">
                  <TagIcon size={14} />
                  <strong>{vendorOffer.product.name}</strong>
                  {vendorOffer.product.price_rwf != null && (
                    <span className="offer-price-tag">
                      {Number(vendorOffer.product.price_rwf).toLocaleString()} RWF
                    </span>
                  )}
                </div>
              )}
              {vendorOffer.note && (
                <p className="offer-note-quote">“{vendorOffer.note}”</p>
              )}
              <p>
                <strong>Created:</strong>{" "}
                {new Date(vendorOffer.created_at).toLocaleString()}
              </p>
              <p>
                <strong>Expires:</strong>{" "}
                {new Date(vendorOffer.expires_at).toLocaleString()}
              </p>
              {vendorOffer.status === "Accepted" && (
                <button
                  type="button"
                  className="chat-open-button"
                  onClick={() =>
                    setActiveChatOffer({
                      id: vendorOffer.id,
                      title: `Chat regarding: ${localQuestion.question}`,
                    })
                  }
                >
                  <ChatIcon size={15} />
                  <span>Direct chat with asker</span>
                </button>
              )}
            </div>
          )}

          {offerMessage && (
            <p className="offer-message" role="status" aria-live="polite">
              {offerMessage}
            </p>
          )}

          {askerOffers.length > 0 && (
            <section
              className="asker-offers"
              aria-label="Offers for your question"
            >
              <h3>Offers for your question</h3>
              {askerOffers.map((offer) => {
                const phoneDigits = offer.vendor_phone?.replace(/\D/g, "");
                const whatsappNumber = phoneDigits?.startsWith("0")
                  ? `250${phoneDigits.slice(1)}`
                  : phoneDigits;
                const whatsappMessage = encodeURIComponent(
                  `Hello, I found your offer on Bazaa. I asked about: ${localQuestion.question}`
                );
                const isOfferExpanded = expandedOfferIds.includes(offer.id);

                return (
                  <article className="asker-offer" key={offer.id}>
                    <button
                      type="button"
                      className="get-offer-button"
                      aria-expanded={isOfferExpanded}
                      aria-controls={`vendor-offer-${offer.id}`}
                      onClick={() => toggleOfferDetails(offer.id)}
                    >
                      {isOfferExpanded ? "Hide offer" : "View offer"}
                    </button>

                    {isOfferExpanded && (
                      <div
                        id={`vendor-offer-${offer.id}`}
                        className="asker-offer-content"
                      >
                        <div className="asker-offer-heading">
                          <strong>{offer.vendor_name}</strong>
                          <span className="verified-offer-label">
                            <ShieldCheckIcon size={14} />
                            <span>Verified vendor</span>
                          </span>
                        </div>

                        {offer.product && (
                          <div className="offer-product-badge">
                            <TagIcon size={14} />
                            <strong>{offer.product.name}</strong>
                            {offer.product.price_rwf != null && (
                              <span className="offer-price-tag">
                                {Number(offer.product.price_rwf).toLocaleString()}{" "}
                                RWF
                              </span>
                            )}
                          </div>
                        )}

                        {offer.note && (
                          <p className="offer-note-quote">“{offer.note}”</p>
                        )}

                        <p>
                          {offer.vendor_description ||
                            "No business description added yet."}
                        </p>
                        <small style={{ color: "var(--text-muted)" }}>
                          Sent {new Date(offer.created_at).toLocaleString()},
                          expires {new Date(offer.expires_at).toLocaleString()}
                        </small>
                        <p className="asker-offer-status">
                          Status: {offer.status}
                        </p>

                        {offer.status === "Pending" && (
                          <div className="asker-offer-actions">
                            <button
                              type="button"
                              onClick={() => respondToOffer(offer.id, "accept")}
                              disabled={respondingOfferId === offer.id}
                            >
                              Accept offer
                            </button>
                            <button
                              type="button"
                              className="ignore-offer-button"
                              onClick={() => respondToOffer(offer.id, "ignore")}
                              disabled={respondingOfferId === offer.id}
                            >
                              Decline
                            </button>
                          </div>
                        )}

                        {offer.status === "Accepted" && (
                          <div className="accepted-offer-actions">
                            <button
                              type="button"
                              className="chat-open-button"
                              onClick={() =>
                                setActiveChatOffer({
                                  id: offer.id,
                                  title: `Chat with ${offer.vendor_name}`,
                                })
                              }
                            >
                              <ChatIcon size={15} />
                              <span>Direct chat</span>
                            </button>
                            {whatsappNumber && (
                              <a
                                className="whatsapp-offer-link"
                                href={`https://wa.me/${whatsappNumber}?text=${whatsappMessage}`}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                Continue on WhatsApp
                              </a>
                            )}
                          </div>
                        )}

                        {offer.status === "Accepted" && offer.vendor_rating && (
                          <div className="vendor-rating-result" role="status">
                            <strong>
                              Your rating: {offer.vendor_rating.rating}/5
                            </strong>
                            {offer.vendor_rating.review && (
                              <p>{offer.vendor_rating.review}</p>
                            )}
                          </div>
                        )}

                        {offer.status === "Accepted" && !offer.vendor_rating && (
                          <VendorRatingForm
                            offerId={offer.id}
                            onSubmit={submitVendorRating}
                            submitting={ratingOfferId === offer.id}
                          />
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </section>
          )}

          {activeChatOffer && (
            <ChatDrawer
              offerId={activeChatOffer.id}
              offerTitle={activeChatOffer.title}
              onClose={() => setActiveChatOffer(null)}
            />
          )}

          {askerOfferMessage && (
            <p className="offer-message" role="status" aria-live="polite">
              {askerOfferMessage}
            </p>
          )}

          {/* ANSWERS SECTION */}
          <div className="answers-section">
            <h3>{t("answersTitle")}</h3>

            {answers.length === 0 ? (
              <p style={{ color: "var(--text-muted)", fontSize: "var(--text-sm)" }}>
                {t("noAnswersYet")}
              </p>
            ) : (
              answers.map((item) => (
                <div className="answer-card" key={item.id}>
                  {item.is_best && (
                    <div className="best-answer">
                      <CheckIcon size={13} />
                      <span>{t("bestAnswerBadge")}</span>
                    </div>
                  )}

                  <p>{item.answer}</p>

                  {item.price_rwf != null && (
                    <div
                      className={`answer-price-box ${
                        item.is_outdated ? "outdated" : ""
                      }`}
                    >
                      <div>
                        <span className="answer-price-amount">
                          {item.price_rwf.toLocaleString()} RWF
                        </span>
                        {item.place_seen && (
                          <span
                            style={{
                              marginLeft: "var(--s-2)",
                              color: "var(--text-muted)",
                            }}
                          >
                            at {item.place_seen}
                          </span>
                        )}
                        <span className="answer-price-meta">
                          {item.is_outdated
                            ? `May be outdated — last confirmed ${item.price_date}`
                            : `Confirmed ${item.price_date}`}
                        </span>
                      </div>

                      {item.is_outdated && !item.is_my_confirmation && (
                        <button
                          type="button"
                          className="confirm-price-btn"
                          onClick={() => confirmPrice(item.id)}
                        >
                          Still current
                        </button>
                      )}
                    </div>
                  )}

                  {item.username && (
                    <div className="helper-info">
                      <div>
                        Answered by{" "}
                        <strong>
                          {item.is_vendor
                            ? item.vendor_name || item.username
                            : item.username}
                        </strong>
                        {item.is_vendor ? (
                          <span className="vendor-answer-badge">
                            {item.is_verified_vendor && <CheckIcon size={12} />}
                            <span>{item.vendor_badge}</span>
                          </span>
                        ) : (
                          item.helper_level && (
                            <span className="helper-level">
                              {item.helper_level}
                            </span>
                          )
                        )}
                      </div>

                      <span>
                        {new Date(item.created_at).toLocaleDateString()}
                        {item.username === storedUsername && item.points != null
                          ? ` (${item.points} pts)`
                          : ""}
                      </span>
                    </div>
                  )}

                  <div className="answer-actions">
                    <button
                      type="button"
                      onClick={() => upvoteAnswer(item.id)}
                    >
                      <ThumbUpIcon size={14} />
                      <span>
                        {t("upvoteBtn")} ({item.upvotes})
                      </span>
                    </button>

                    {item.can_mark_best && !item.is_best && (
                      <button
                        type="button"
                        onClick={() => markBestAnswer(item.id)}
                      >
                        <StarIcon size={14} />
                        <span>{t("markBestBtn")}</span>
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}

            <div className="answer-form">
              <label htmlFor={`answer-input-${question.id}`} className="sr-only">
                Write your answer
              </label>
              <textarea
                id={`answer-input-${question.id}`}
                placeholder={
                  token
                    ? t("addAnswerPlaceholderLoggedIn")
                    : t("addAnswerPlaceholderLoggedOut")
                }
                value={answerText}
                onChange={(e) => setAnswerText(e.target.value)}
              />

              <button
                type="button"
                className="answer-button"
                onClick={submitAnswer}
              >
                {t("addAnswerBtn")}
              </button>
            </div>

            {answerMessage && (
              <p className="answer-message" role="status">
                {answerMessage}
              </p>
            )}
          </div>
        </div>
      )}

      {showEdit && (
        <EditQuestionModal
          question={localQuestion}
          onClose={() => setShowEdit(false)}
          onSaved={(updated) => {
            if (updated) {
              setLocalQuestion((q) => ({ ...q, ...updated }));
            } else {
              setDeleted(true);
            }
            if (onQuestionChanged) onQuestionChanged();
          }}
        />
      )}
    </article>
  );
}

export default App;
