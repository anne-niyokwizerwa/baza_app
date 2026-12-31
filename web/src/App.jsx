import { useEffect, useState, useRef } from "react";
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
  API_BASE,
  ASK_CATEGORIES,
  QUESTION_CATEGORIES,
  KIGALI_AREAS,
  HOME_CATEGORIES,
  HOME_AREAS,
  LANGUAGES,
  authHeaders,
  whatsappLink,
} from "./config";
import { useLanguage } from "./LanguageContext";


function App() {
  const path = window.location.pathname;

  const renderContent = () => {
    if (path === "/register") return <Register />;
    if (path === "/login") return <Login />;
    if (path.startsWith("/reset-password/")) return <ResetPassword />;
    if (path === "/profile") return <Profile />;
    if (path === "/vendor-profile") return <VendorProfile />;
    if (path === "/vendor-dashboard") return <VendorDashboard />;
    if (path === "/admin" || path === "/admin/dashboard" || path === "/moderator/dashboard") return <AdminDashboard />;
    if (path === "/moderator") return <ModeratorVendorVerification />;
    if (path === "/moderator/payments") return <ModeratorPayments />;
    if (path === "/moderator/users" || path === "/admin/users") return <ModeratorUsers />;
    if (path === "/prices") return <PriceLibrary />;
    if (path === "/my-questions") return <HomePage myQuestionsOnly />;
    if (path === "/my-answers") return <MyAnswers />;
    if (path === "/for-vendors") return <ForVendors />;

    const publicVendorMatch = path.match(/^\/vendors(?:\/(\d+))?\/?$/);
    if (publicVendorMatch) {
      return <PublicVendors vendorId={publicVendorMatch[1]} />;
    }

    return <HomePage />;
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
  const count = question.answer_count ?? (question.answers ? question.answers.length : 0);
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
  const [userPoints, setUserPoints] = useState(12);

  // Sync question language when global language changes
  useEffect(() => {
    setQuestionLanguage(lang);
  }, [lang]);
  // Listen for the global Navbar's Ask button or URL ?ask=true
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

  // Smart-search state inside the Ask modal
  const [modalSearchResults, setModalSearchResults] = useState([]);
  const [modalSearchLoading, setModalSearchLoading] = useState(false);

  const username = localStorage.getItem("baza_username");
  const token = localStorage.getItem("baza_token");

  useEffect(() => {
    if (token) {
      fetch(`${API_BASE}/profile/`, {
        headers: { Authorization: `Token ${token}` },
      })
        .then((res) => res.json())
        .then((data) => {
          if (data && data.points != null) {
            setUserPoints(data.points);
          }
          setIsModerator(Boolean(data.is_moderator));
        })
        .catch(() => { });
    }
  }, [token]);

  const visibleQuestions = myQuestionsOnly
    ? questions.filter((item) => item.is_asker)
    : questions;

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
        setQuestions(data);
      }
    } catch {
      console.log("Could not load questions.");
    }
  };

  useEffect(() => {
    loadQuestions();
  }, []);

  // Smart search inside the Ask modal (debounced 400ms)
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
      setResponse("Please login before asking a question.");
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
          question: question,
          category: questionCategory,
          area: questionArea,
          language: questionLanguage,
          offers_allowed: offersAllowed,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setResponse("Question posted successfully to the Kigali community.");
        setQuestion("");
        setShowAskModal(false);
        setModalSearchResults([]);
        loadQuestions();
      } else {
        setResponse(data.error || "Something went wrong.");
      }
    } catch {
      setResponse("Could not connect to the Bazaa server.");
    }

    setLoading(false);
  };

  const logout = () => {
    localStorage.removeItem("baza_token");
    localStorage.removeItem("baza_username");
    window.location.href = "/";
  };

  return (
    <div className="app">

      {/* HERO */}
      {/* HERO */}
      <section className="hero-wrapper">
        <div className="hero-card">
          <h1>{t("heroTitle")}</h1>
          <p>{t("heroSubtitle")}</p>
          <button
            type="button"
            className="hero-ask-btn"
            onClick={() => setShowAskModal(true)}
          >
            {t("heroAskBtn")}
          </button>
        </div>
      </section>

      {/* SEARCH BAR */}
      <div
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          padding: "0 24px 20px",
        }}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadQuestions();
          }}
          style={{
            display: "flex",
            gap: 8,
            alignItems: "center",
            background: "#fff",
            borderRadius: 50,
            padding: "4px 4px 4px 20px",
            border: "1px solid #e0d8cc",
            boxShadow: "0 2px 8px rgba(0,0,0,.04)",
          }}
        >
          <span style={{ fontSize: 18, color: "#888" }}>🔍</span>
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder={t("searchPlaceholder")}
            style={{
              flex: 1,
              border: "none",
              outline: "none",
              padding: "12px 8px",
              fontSize: 15,
              fontFamily: "inherit",
              background: "transparent",
            }}
          />
          {searchText && (
            <button
              type="button"
              onClick={() => {
                setSearchText("");
                loadQuestions({ search: "" });
              }}
              style={{
                background: "transparent",
                border: "none",
                color: "#888",
                fontSize: 20,
                cursor: "pointer",
                padding: "0 8px",
                lineHeight: 1,
              }}
            >
              ✕
            </button>
          )}
          <button
            type="submit"
            style={{
              background: "#1a6a3a",
              color: "#fff",
              border: "none",
              borderRadius: 50,
              padding: "10px 24px",
              fontWeight: 700,
              cursor: "pointer",
              fontSize: 14,
            }}
          >
            {t("searchBtn")}
          </button>
        </form>
      </div>

      {/* FILTER PILLS */}
      <section className="filter-pills-container">
        <div className="pills-row">
          <button
            type="button"
            className={`pill-button ${!categoryFilter ? "active" : "inactive"}`}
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
            return (
              <button
                key={cat}
                type="button"
                className={`pill-button ${categoryFilter === cat ? "active" : "inactive"}`}
                onClick={() => {
                  const next = categoryFilter === cat ? "" : cat;
                  setCategoryFilter(next);
                  loadQuestions({ category: next });
                }}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="pills-row">
          <button
            type="button"
            className={`pill-button ${!areaFilter ? "active" : "inactive"}`}
            onClick={() => {
              setAreaFilter("");
              loadQuestions({ area: "" });
            }}
          >
            {t("filterAllAreas")}
          </button>
          {HOME_AREAS.map((area) => (
            <button
              key={area}
              type="button"
              className={`pill-button ${areaFilter === area ? "active" : "inactive"}`}
              onClick={() => {
                const next = areaFilter === area ? "" : area;
                setAreaFilter(next);
                loadQuestions({ area: next });
              }}
            >
              {area}
            </button>
          ))}
        </div>
      </section>

      {/* FOLLOW-UP PROMPT */}
      {!myQuestionsOnly && <FollowUpPrompt />}

      {/* QUESTIONS FEED */}
      <section id="questions-section" className="questions-feed-container">
        {(categoryFilter || areaFilter || searchText) && (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
            <p style={{ margin: 0, color: "var(--text-muted)", fontSize: "14px" }}>
              {t("showingFilter")} <strong>{categoryFilter || t("filterAll")}</strong> {t("inLocation")} <strong>{areaFilter || t("filterAllAreas")}</strong>
              {searchText && ` ${t("matching")} "${searchText}"`}
            </p>
            <button
              type="button"
              onClick={clearQuestionFilters}
              style={{ background: "transparent", border: "none", color: "var(--brand-green)", fontWeight: 600, cursor: "pointer", fontSize: "13px" }}
            >
              {t("resetFilters")}
            </button>
          </div>
        )}

        {response && (
          <div style={{ background: "#ecfdf5", border: "1px solid #a7f3d0", color: "#065f46", padding: "12px 18px", borderRadius: "12px", marginBottom: "1rem" }}>
            {response}
          </div>
        )}

        {myQuestionsOnly && !token ? (
          <div style={{ background: "#ffffff", border: "1px solid #efeae1", borderRadius: "20px", padding: "3rem", textAlign: "center" }}>
            <p style={{ color: "#6b7280", margin: "0 0 1rem 0", fontSize: "16px" }}>
              {t("emptyLoginPrompt")}
            </p>
            <a href="/login" className="hero-ask-btn" style={{ textDecoration: "none", display: "inline-block" }}>
              {t("emptyLoginBtn")}
            </a>
          </div>
        ) : visibleQuestions.length === 0 ? (
          <div style={{ background: "#ffffff", border: "1px solid #efeae1", borderRadius: "20px", padding: "3rem", textAlign: "center" }}>
            <p style={{ color: "#6b7280", margin: "0 0 1rem 0", fontSize: "16px" }}>
              {myQuestionsOnly
                ? t("emptyNoQuestionsYet")
                : searchText
                  ? `No questions found matching "${searchText}".`
                  : t("emptyNoMatches")}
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
        <div className="modal-overlay" onClick={() => setShowAskModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2>{t("askTitle")}</h2>
                <p>{t("askSubtitle")}</p>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setShowAskModal(false)}
              >
                ✕
              </button>
            </div>

            <form onSubmit={(e) => { e.preventDefault(); askBaza(); }}>
              <div className="modal-form-group">
                <label htmlFor="modal-question">{t("askTitle")}</label>
                <textarea
                  id="modal-question"
                  rows="3"
                  placeholder={t("askPlaceholder")}
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  required
                />
              </div>

              {/* Smart search: show similar answered questions */}
              {modalSearchResults.length > 0 && (
                <div
                  style={{
                    background: "#f0fdf4",
                    border: "1px solid #a7f3d0",
                    borderRadius: 10,
                    padding: "12px 14px",
                    marginBottom: 16,
                  }}
                >
                  <p
                    style={{
                      margin: "0 0 8px",
                      fontSize: 13,
                      fontWeight: 700,
                      color: "#065f46",
                    }}
                  >
                    💡 Similar questions already answered:
                  </p>
                  {modalSearchResults.map((q) => (
                    <div
                      key={q.id}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 10,
                        padding: "8px 0",
                        borderTop: "1px solid #d1fae5",
                      }}
                    >
                      <div style={{ flex: 1 }}>
                        <p
                          style={{
                            margin: 0,
                            fontSize: 14,
                            color: "#1a1a1a",
                            fontWeight: 600,
                          }}
                        >
                          {q.question}
                        </p>
                        <small style={{ color: "#666", fontSize: 12 }}>
                          {q.answer_count}{" "}
                          {q.answer_count === 1 ? "answer" : "answers"} ·{" "}
                          {q.area}
                        </small>
                      </div>
                      <button
                        type="button"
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
                              el.style.transition = "box-shadow 0.4s";
                              el.style.boxShadow =
                                "0 0 0 4px rgba(217, 119, 6, 0.4)";
                              setTimeout(() => {
                                el.style.boxShadow = "";
                              }, 2000);
                            }
                          }, 100);
                        }}
                        style={{
                          background: "#1a6a3a",
                          color: "#fff",
                          border: "none",
                          borderRadius: 20,
                          padding: "6px 14px",
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: "pointer",
                          whiteSpace: "nowrap",
                        }}
                      >
                        This answers me →
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {modalSearchLoading && (
                <p
                  style={{
                    fontSize: 12,
                    color: "#888",
                    marginBottom: 12,
                  }}
                >
                  Searching…
                </p>
              )}

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "10px" }}>
                <div className="modal-form-group">
                  <label htmlFor="modal-category">{t("askCategory")}</label>
                  <select
                    id="modal-category"
                    value={questionCategory}
                    onChange={(e) => setQuestionCategory(e.target.value)}
                  >
                    {QUESTION_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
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
                      <option key={a} value={a}>{a}</option>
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
                      <option key={l} value={l}>{l}</option>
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
                <p style={{ fontSize: "13px", color: "#b45309", background: "#fef3c7", padding: "8px 12px", borderRadius: "8px" }}>
                  {t("askLoginNotice")}
                </p>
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

      {/* FOOTER */}
      <footer className="baza-footer">
        <p style={{ margin: "0 0 10px" }}>
          Bazaa · "ask" in Kinyarwanda · Vendors reach you only if you say yes.
        </p>
        <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 12, flexWrap: "wrap", fontSize: 13 }}>
          <span>Need help or have questions?</span>
          <a href="mailto:contact@bazaa.tech">
            contact@bazaa.tech
          </a>
          <span style={{ color: "#cbd5e1" }}>·</span>
          <span>Partnerships:</span>
          <a href="mailto:partners@bazaa.tech">
            partners@bazaa.tech
          </a>
        </div>
      </footer>

      {/* PWA Install Banner */}
      <InstallPrompt />
    </div>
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
          <option value="5">5 - Excellent</option>
          <option value="4">4 - Good</option>
          <option value="3">3 - Fair</option>
          <option value="2">2 - Poor</option>
          <option value="1">1 - Very poor</option>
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
        {submitting ? "Submitting..." : "Submit rating"}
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
  const vendorOffer = submittedOffer || question.vendor_offer;

  if (deleted) return null;

  const openOfferModal = async () => {
    if (!token) {
      setOfferMessage("Please login as a verified vendor first.");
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
      setOfferMessage("Please login as a verified vendor first.");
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
        setOfferMessage("Offer sent successfully with product details.");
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
      setAskerOfferMessage("Please login to respond to offers.");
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
      setAskerOfferMessage("Please login to rate this vendor.");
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
            offer.id === offerId
              ? { ...offer, vendor_rating: data }
              : offer
          )
        );
      } else {
        setAskerOfferMessage(data.error || "Could not submit your rating.");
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
        setAnswers(data);
      }
    } catch (error) {
      console.log("Could not load answers.");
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
      setAnswerMessage("Please login before answering.");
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
        setAnswerMessage("Answer added successfully.");
        setAnswerText("");
        setCanOfferHelp(Boolean(data.can_offer_help));
        loadAnswers();
      } else {
        setAnswerMessage(data.error || "Could not add answer.");
      }
    } catch (error) {
      setAnswerMessage("Could not connect to the Bazaa server.");
    }
  };

  const upvoteAnswer = async (answerId) => {
    if (!token) {
      setAnswerMessage("Please login before upvoting.");
      return;
    }

    try {
      const res = await fetch(
        `${API_BASE}/answers/${answerId}/upvote/`,
        {
          method: "POST",
          headers: { Authorization: `Token ${token}` },
        }
      );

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
    } catch (error) {
      setAnswerMessage("Could not connect to the Bazaa server.");
    }
  };

  const markBestAnswer = async (answerId) => {
    if (!token) {
      setAnswerMessage("Please login before choosing a Best Answer.");
      return;
    }

    try {
      const res = await fetch(
        `${API_BASE}/answers/${answerId}/best/`,
        {
          method: "POST",
          headers: { Authorization: `Token ${token}` },
        }
      );

      const data = await res.json();

      if (res.ok) {
        setAnswers((currentAnswers) =>
          currentAnswers.map((answer) => ({
            ...answer,
            is_best: answer.id === answerId,
            can_mark_best: false,
          }))
        );
        setAnswerMessage("Best Answer selected successfully.");
      } else {
        setAnswerMessage(data.error || "Could not mark Best Answer.");
      }
    } catch (error) {
      setAnswerMessage("Could not connect to the Bazaa server.");
    }
  };

  const confirmPrice = async (answerId) => {
    if (!token) {
      setAnswerMessage("Please login to confirm a price.");
      return;
    }

    try {
      const res = await fetch(
        `${API_BASE}/answers/${answerId}/confirm/`,
        {
          method: "POST",
          headers: { Authorization: `Token ${token}` },
        }
      );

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
        setAnswerMessage("Thank you for confirming this price.");
      } else {
        setAnswerMessage(data.error || "Could not confirm this price.");
      }
    } catch (error) {
      setAnswerMessage("Could not connect to the Bazaa server.");
    }
  };

  return (
    <div
      id={`question-${question.id}`}
      className="question-card baza-card"
      onClick={() => {
        if (!showAnswers) toggleAnswers();
      }}
    >
      {/* Top Meta Bar */}
      <div className="card-top-meta">
        <span className="card-category-pill">
          {localQuestion.category || t("cardGeneral")}
        </span>
        <span className="card-location-time">
          📍 {localQuestion.area || t("cardKigaliWide")} · {timeAgo(localQuestion.created_at)}
        </span>
        {(localQuestion.status === "Resolved" || localQuestion.status === "resolved") && (
          <span className="card-status-badge badge-resolved">{t("cardResolved")}</span>
        )}
        {!localQuestion.offers_allowed && (
          <span className="card-status-badge badge-advice-only">{t("cardAdviceOnly")}</span>
        )}
      </div>

      {/* Main Question Title */}
      <h3 className="card-question-title">
        {localQuestion.question}
      </h3>

      {/* Edit / Delete buttons — asker only */}
      {localQuestion.is_asker && (
        <div style={{ marginTop: 8, display: "flex", gap: 10, alignItems: "center" }}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowEdit(true);
            }}
            style={{
              background: "transparent",
              border: "1px solid #ddd",
              borderRadius: 20,
              padding: "4px 12px",
              fontSize: 12,
              color: "#666",
              cursor: "pointer",
            }}
          >
            {t("cardEditBtn")}
          </button>
          <span style={{ fontSize: 12, color: "#888" }}>{t("cardYouAskedThis")}</span>
        </div>
      )}

      {/* Answers summary row */}
      <div className="card-answers-summary-row">
        <span className="card-answers-count">
          {getAnswerSummary(localQuestion, t)}
        </span>
        <button
          type="button"
          className="card-expand-toggle-btn"
          onClick={(e) => {
            e.stopPropagation();
            toggleAnswers();
          }}
        >
          {showAnswers ? t("cardHideAnswers") : t("cardViewAnswers")}
        </button>
      </div>

      {/* Expanded Interactive Section */}
      {showAnswers && (
        <div
          className="card-expanded-content"
          onClick={(e) => e.stopPropagation()}
          style={{
            marginTop: "1.25rem",
            paddingTop: "1.25rem",
            borderTop: "1px solid var(--border-light)",
          }}
        >
          {localQuestion.username && (
            <small style={{ color: "#6b7280", display: "block", marginBottom: "8px" }}>
              Asked by <strong>{localQuestion.username}</strong> on{" "}
              {new Date(localQuestion.created_at).toLocaleDateString()}
            </small>
          )}

          {canOfferHelp && !localQuestion.is_asker && !vendorOffer && (
            <>
              <button
                className="offer-help-button"
                onClick={openOfferModal}
              >
                Offer Help & Deal Quote
              </button>

              {showOfferForm && (
                <div className="offer-form-modal">
                  <h4>Send Deal Quote to Asker</h4>
                  {vendorProducts.length > 0 && (
                    <label className="offer-form-field">
                      Attach Product from Catalog (Optional)
                      <select
                        value={selectedProductId}
                        onChange={(e) => setSelectedProductId(e.target.value)}
                      >
                        <option value="">No product selected</option>
                        {vendorProducts.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} {p.price_rwf != null ? `(${Number(p.price_rwf).toLocaleString()} RWF)` : ""}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}

                  <label className="offer-form-field">
                    Custom Deal Note / Price Quote
                    <textarea
                      placeholder="Example: We have this item in stock for 350,000 RWF with free delivery to Remera!"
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
                      {offerLoading ? "Sending deal..." : "Send Deal Offer"}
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
              <p><strong>Vendor:</strong> {vendorOffer.vendor_name}</p>
              <p><strong>Status:</strong> {vendorOffer.status}</p>
              {vendorOffer.product && (
                <div className="offer-product-badge">
                  🏷️ <strong>Attached Item:</strong> {vendorOffer.product.name}
                  {vendorOffer.product.price_rwf != null && (
                    <span className="offer-price-tag">
                      {Number(vendorOffer.product.price_rwf).toLocaleString()} RWF
                    </span>
                  )}
                </div>
              )}
              {vendorOffer.note && (
                <p className="offer-note-quote">
                  💬 <em>"{vendorOffer.note}"</em>
                </p>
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
                  💬 Direct Chat with Asker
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
            <section className="asker-offers" aria-label="Offers for your question">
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
                      {isOfferExpanded ? "Hide Offer" : "Get Offer"}
                    </button>

                    {isOfferExpanded && (
                      <div id={`vendor-offer-${offer.id}`} className="asker-offer-content">
                        <div className="asker-offer-heading">
                          <strong>{offer.vendor_name}</strong>
                          <span className="verified-offer-label">Verified Vendor</span>
                        </div>

                        {offer.product && (
                          <div className="offer-product-badge">
                            🏷️ <strong>{offer.product.name}</strong>
                            {offer.product.price_rwf != null && (
                              <span className="offer-price-tag">
                                {Number(offer.product.price_rwf).toLocaleString()} RWF
                              </span>
                            )}
                          </div>
                        )}

                        {offer.note && (
                          <p className="offer-note-quote">
                            💬 <em>"{offer.note}"</em>
                          </p>
                        )}

                        <p>
                          {offer.vendor_description || "This vendor has not added a description yet."}
                        </p>
                        <small>
                          Sent {new Date(offer.created_at).toLocaleString()} · Expires {new Date(offer.expires_at).toLocaleString()}
                        </small>
                        <p className="asker-offer-status">Status: {offer.status}</p>

                        {offer.status === "Pending" && (
                          <div className="asker-offer-actions">
                            <button
                              type="button"
                              onClick={() => respondToOffer(offer.id, "accept")}
                              disabled={respondingOfferId === offer.id}
                            >
                              Accept
                            </button>
                            <button
                              type="button"
                              className="ignore-offer-button"
                              onClick={() => respondToOffer(offer.id, "ignore")}
                              disabled={respondingOfferId === offer.id}
                            >
                              Ignore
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
                              💬 Direct Chat with Vendor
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
                            <strong>Your rating: {offer.vendor_rating.rating}/5</strong>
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
            <h3>Answers</h3>

            {answers.length === 0 ? (
              <p>No answers yet.</p>
            ) : (
              answers.map((item) => (
                <div className="answer-card" key={item.id}>
                  {item.is_best && (
                    <div className="best-answer">✓ Best Answer</div>
                  )}

                  <p>{item.answer}</p>

                  {/* Price answer box with "Still correct?" button */}
                  {item.price_rwf != null && (
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        background: item.is_outdated ? "#fef3c7" : "#f9fafb",
                        border: `1px solid ${item.is_outdated ? "#fcd34d" : "#e5e7eb"}`,
                        borderRadius: 8,
                        padding: "10px 14px",
                        marginTop: 8,
                        marginBottom: 8,
                        fontSize: 13,
                        gap: 12,
                      }}
                    >
                      <div>
                        <span style={{ color: "#333" }}>
                          💰 <b>{item.price_rwf.toLocaleString()} RWF</b>
                          {item.place_seen && (
                            <> · 📍 {item.place_seen}</>
                          )}
                        </span>
                        <br />
                        <small style={{ color: "#888" }}>
                          {item.is_outdated
                            ? `⚠ May be outdated — last confirmed ${item.price_date}`
                            : `✓ Confirmed ${item.price_date}`}
                        </small>
                      </div>

                      {item.is_outdated && !item.is_my_confirmation && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            confirmPrice(item.id);
                          }}
                          style={{
                            background: "#d97706",
                            color: "#fff",
                            border: "none",
                            borderRadius: 20,
                            padding: "6px 14px",
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: "pointer",
                            whiteSpace: "nowrap",
                          }}
                        >
                          Still correct?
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
                      </div>

                      {item.is_vendor ? (
                        <div
                          className={
                            item.is_verified_vendor
                              ? "vendor-answer-badge verified"
                              : "vendor-answer-badge"
                          }
                        >
                          {item.is_verified_vendor && "✓ "}
                          {item.vendor_badge}
                        </div>
                      ) : (
                        <div className="helper-badge">
                          ⭐ Helper — {item.helper_level}
                        </div>
                      )}

                      {/* Helper points visible only to the author */}
                      {item.username && item.username === (userProfile?.username || storedUsername) && (
                        <div className="helper-points" title="Only you see your points">
                          🏆 {item.points} your points
                        </div>
                      )}
                    </div>
                  )}

                  <br />

                  <small>{new Date(item.created_at).toLocaleString()}</small>

                  <div className="answer-actions">
                    <button onClick={() => upvoteAnswer(item.id)}>
                      {t("upvoteBtn")} ({item.upvotes})
                    </button>

                    {item.can_mark_best && !item.is_best && (
                      <button onClick={() => markBestAnswer(item.id)}>
                        {t("markBestBtn")}
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}

            <div className="answer-form">
              <textarea
                placeholder={
                  token ? t("addAnswerPlaceholderLoggedIn") : t("addAnswerPlaceholderLoggedOut")
                }
                value={answerText}
                onChange={(e) => setAnswerText(e.target.value)}
              />

              <button onClick={submitAnswer}>{t("addAnswerBtn")}</button>
            </div>

            {answerMessage && (
              <p className="answer-message">{answerMessage}</p>
            )}
          </div>
        </div>
      )}

      {/* EDIT MODAL */}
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
    </div>
  );
}


export default App;