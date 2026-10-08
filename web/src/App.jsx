import { useEffect, useState } from "react";
import "./App.css";

import Register from "./Register";
import Login from "./Login";
import Profile from "./Profile";
import VendorProfile from "./VendorProfile";
import ModeratorVendorVerification from "./ModeratorVendorVerification";
import PublicVendors from "./PublicVendors";
import ChatDrawer from "./ChatDrawer";

const QUESTION_CATEGORIES = [
  "General",
  "Electronics",
  "Furniture",
  "Clothing",
  "Food",
  "Transport",
  "Housing",
  "Services",
  "Other",
];

const KIGALI_AREAS = [
  "Kigali-wide",
  "Remera",
  "Kimironko",
  "Kacyiru",
  "Kimihurura",
  "Nyarutarama",
  "Kibagabaga",
  "Gacuriro",
  "Gisozi",
  "Kinyinya",
  "Nyabugogo",
  "Nyamirambo",
  "Kiyovu",
  "Muhima",
  "Gikondo",
  "Kicukiro",
  "Kanombe",
  "Other",
];


function App() {

  const path = window.location.pathname;

  if (path === "/register") {
    return <Register />;
  }

  if (path === "/login") {
    return <Login />;
  }

  if (path === "/profile") {
    return <Profile />;

  }
  if (path === "/vendor-profile") {
    return <VendorProfile />;
  }

  if (path === "/moderator") {
    return <ModeratorVendorVerification />;
  }

  if (path === "/my-questions") {
    return <HomePage myQuestionsOnly />;
  }

  const publicVendorMatch = path.match(/^\/vendors(?:\/(\d+))?\/?$/);
  if (publicVendorMatch) {
    return <PublicVendors vendorId={publicVendorMatch[1]} />;
  }

  return <HomePage />;
}


// =========================================================
// HOME PAGE
// =========================================================

function HomePage({ myQuestionsOnly = false }) {

  const [question, setQuestion] = useState("");
  const [response, setResponse] = useState("");
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [questionCategory, setQuestionCategory] = useState("General");
  const [questionArea, setQuestionArea] = useState("Kigali-wide");
  const [searchText, setSearchText] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [areaFilter, setAreaFilter] = useState("");

  const username = localStorage.getItem(
    "baza_username"
  );

  const token = localStorage.getItem(
    "baza_token"
  );

  const visibleQuestions = myQuestionsOnly
    ? questions.filter((item) => item.is_asker)
    : questions;


  // =======================================================
  // LOAD QUESTIONS
  // =======================================================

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
        `http://127.0.0.1:8000/api/questions/${queryString ? `?${queryString}` : ""}`,
        {
          headers: token
            ? { Authorization: `Token ${token}` }
            : {},
        }
      );

      const data = await res.json();

      if (res.ok) {
        setQuestions(data);
      }

    } catch (error) {

      console.log(
        "Could not load questions."
      );

    }
  };


  useEffect(() => {
    loadQuestions();
  }, []);

  const searchQuestions = (event) => {
    event.preventDefault();
    loadQuestions();
  };

  const clearQuestionFilters = () => {
    setSearchText("");
    setCategoryFilter("");
    setAreaFilter("");
    loadQuestions({ search: "", category: "", area: "" });
  };


  // =======================================================
  // ASK BAZA
  // =======================================================

  const askBaza = async () => {

    if (!token) {

      setResponse(
        "Please login before asking a question."
      );

      return;
    }

    if (!question.trim()) {

      setResponse(
        "Please enter a question."
      );

      return;
    }

    setLoading(true);
    setResponse("");

    try {

      const res = await fetch(
        "http://127.0.0.1:8000/api/questions/",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
            "Authorization": `Token ${token}`,
          },

          body: JSON.stringify({
            question: question,
            category: questionCategory,
            area: questionArea,
          }),
        }
      );

      const data = await res.json();

      if (res.ok) {

        setResponse(
          "Question saved successfully."
        );

        setQuestion("");
        setQuestionCategory("General");
        setQuestionArea("Kigali-wide");

        loadQuestions();

      } else {

        setResponse(
          data.error ||
          "Something went wrong."
        );
      }

    } catch (error) {

      setResponse(
        "Could not connect to the Baza server."
      );

    }

    setLoading(false);
  };


  // =======================================================
  // LOGOUT
  // =======================================================

  const logout = () => {

    localStorage.removeItem(
      "baza_token"
    );

    localStorage.removeItem(
      "baza_username"
    );

    window.location.href = "/";
  };


  return (
    <div className="app">

      {/* =================================================
          NAVBAR
          ================================================= */}

      <nav className="navbar">

        <div className="logo">
          Baza
        </div>

        <div className="nav-links">

          <a href="/">
            Home
          </a>

          <a href="/vendors">
            Verified Vendors
          </a>

          {username ? (

            <>
              <span>
                Hello, {username}
              </span>

              <a href="/profile">
                Profile
              </a>

              <a
                href="/my-questions"
                aria-current={myQuestionsOnly ? "page" : undefined}
              >
                My Questions
              </a>

              <a href="/vendor-profile">
                Vendor Profile
              </a>

              <a href="/moderator">
                Moderator
              </a>

              <button
                onClick={logout}
              >
                Logout
              </button>
            </>

          ) : (

            <>
              <a href="/login">
                Login
              </a>

              <a href="/register">
                Register
              </a>
            </>

          )}

        </div>

      </nav>


      {/* =================================================
          HERO
          ================================================= */}

      <section className="hero">

        <h1>
          Ask anything about life in Kigali.
        </h1>

        <p>
          Get answers from people who know Kigali.
          Vendors reach you only if you say yes.
        </p>


        <div className="question-box">

          <label className="visually-hidden" htmlFor="new-question">
            Your question
          </label>

          <input
            id="new-question"
            type="text"
            placeholder={
              token
                ? "Ask about prices, places, transport..."
                : "Login to ask a question..."
            }
            value={question}
            onChange={(e) =>
              setQuestion(e.target.value)
            }
          />

          <label className="visually-hidden" htmlFor="question-category">
            Question category
          </label>
          <select
            id="question-category"
            value={questionCategory}
            onChange={(event) => setQuestionCategory(event.target.value)}
          >
            {QUESTION_CATEGORIES.map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>

          <label className="visually-hidden" htmlFor="question-area">
            Kigali area
          </label>
          <select
            id="question-area"
            value={questionArea}
            onChange={(event) => setQuestionArea(event.target.value)}
          >
            {KIGALI_AREAS.map((area) => (
              <option key={area} value={area}>{area}</option>
            ))}
          </select>

          <button
            onClick={askBaza}
            disabled={loading}
          >
            {loading
              ? "Sending..."
              : "Ask Baza"}
          </button>

        </div>


        {response && (

          <div className="response-box">
            {response}
          </div>

        )}

      </section>


      {/* =================================================
          QUESTIONS
          ================================================= */}

      <section className="popular">

        <h2>
          {myQuestionsOnly
            ? "My Questions"
            : "Questions from the Baza community"}
        </h2>

        <form className="question-filters" onSubmit={searchQuestions}>
          <label className="visually-hidden" htmlFor="question-search">
            Search questions
          </label>
          <input
            id="question-search"
            type="search"
            placeholder="Search questions"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
          />
          <label className="visually-hidden" htmlFor="filter-category">
            Filter by category
          </label>
          <select
            id="filter-category"
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
          >
            <option value="">All categories</option>
            {QUESTION_CATEGORIES.map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
          <label className="visually-hidden" htmlFor="filter-area">
            Filter by Kigali area
          </label>
          <select
            id="filter-area"
            value={areaFilter}
            onChange={(event) => setAreaFilter(event.target.value)}
          >
            <option value="">All Kigali areas</option>
            {KIGALI_AREAS.map((area) => (
              <option key={area} value={area}>{area}</option>
            ))}
          </select>
          <button type="submit">Search</button>
          <button
            type="button"
            className="clear-filters-button"
            onClick={clearQuestionFilters}
          >
            Clear
          </button>
        </form>


        {myQuestionsOnly && !token ? (
          <p className="my-questions-empty">
            Log in to see questions you have asked.
          </p>
        ) : visibleQuestions.length === 0 ? (

          <p>
            {myQuestionsOnly
              ? "You have not asked any questions yet."
              : "No questions yet. Be the first to ask!"}
          </p>

        ) : (

          visibleQuestions.map((item) => (

            <QuestionCard
              key={item.id}
              question={item}
            />

          ))

        )}

      </section>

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

function QuestionCard({ question }) {

  const [answers, setAnswers] = useState([]);

  const [answerText, setAnswerText] =
    useState("");

  const [showAnswers, setShowAnswers] =
    useState(false);

  const [answerMessage, setAnswerMessage] =
    useState("");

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

  const token = localStorage.getItem(
    "baza_token"
  );

  const vendorOffer = submittedOffer || question.vendor_offer;


  const openOfferModal = async () => {
    if (!token) {
      setOfferMessage("Please login as a verified vendor first.");
      return;
    }
    setShowOfferForm(true);
    try {
      const res = await fetch("http://127.0.0.1:8000/api/vendor/products/", {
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
        `http://127.0.0.1:8000/api/questions/${question.id}/offers/`,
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
      setOfferMessage("Could not connect to the Baza server.");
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
        `http://127.0.0.1:8000/api/offers/${offerId}/respond/`,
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
      setAskerOfferMessage("Could not connect to the Baza server.");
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
        `http://127.0.0.1:8000/api/offers/${offerId}/rating/`,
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
      setAskerOfferMessage("Could not connect to the Baza server.");
    } finally {
      setRatingOfferId(null);
    }
  };


  // =======================================================
  // LOAD ANSWERS
  // =======================================================

  const loadAnswers = async () => {

    try {

      const res = await fetch(
        `http://127.0.0.1:8000/api/questions/${question.id}/answers/`,
        {
          headers: token
            ? {
                "Authorization": `Token ${token}`,
              }
            : {},
        }
      );

      const data = await res.json();

      if (res.ok) {

        setAnswers(data);

      }

    } catch (error) {

      console.log(
        "Could not load answers."
      );

    }
  };


  // =======================================================
  // SHOW / HIDE ANSWERS
  // =======================================================

  const toggleAnswers = () => {

    if (!showAnswers) {
      loadAnswers();
    }

    setShowAnswers(!showAnswers);
  };


  // =======================================================
  // SUBMIT ANSWER
  // =======================================================

  const submitAnswer = async () => {

    if (!token) {

      setAnswerMessage(
        "Please login before answering."
      );

      return;
    }

    if (!answerText.trim()) {

      setAnswerMessage(
        "Please write an answer."
      );

      return;
    }

    try {

      const res = await fetch(
        `http://127.0.0.1:8000/api/questions/${question.id}/answers/`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
            "Authorization": `Token ${token}`,
          },

          body: JSON.stringify({
            answer: answerText,
          }),
        }
      );

      const data = await res.json();

      if (res.ok) {

        setAnswerMessage(
          "Answer added successfully."
        );

        setAnswerText("");
        setCanOfferHelp(Boolean(data.can_offer_help));

        loadAnswers();

      } else {

        setAnswerMessage(
          data.error ||
          "Could not add answer."
        );
      }

    } catch (error) {

      setAnswerMessage(
        "Could not connect to the Baza server."
      );
    }
  };


  // =======================================================
  // UPVOTE ANSWER
  // =======================================================

  const upvoteAnswer = async (answerId) => {

    if (!token) {

      setAnswerMessage(
        "Please login before upvoting."
      );

      return;
    }

    try {

      const res = await fetch(
        `http://127.0.0.1:8000/api/answers/${answerId}/upvote/`,
        {
          method: "POST",

          headers: {
            "Authorization": `Token ${token}`,
          },
        }
      );

      const data = await res.json();

      if (res.ok) {

        setAnswers(
          (currentAnswers) =>
            currentAnswers.map(
              (answer) =>
                answer.id === answerId
                  ? {
                      ...answer,
                      upvotes:
                        data.upvotes,
                    }
                  : answer
            )
        );

      } else {

        setAnswerMessage(
          data.error ||
          "Could not upvote answer."
        );
      }

    } catch (error) {

      setAnswerMessage(
        "Could not connect to the Baza server."
      );
    }
  };


  // =======================================================
  // MARK BEST ANSWER
  // =======================================================

  const markBestAnswer = async (answerId) => {

    if (!token) {

      setAnswerMessage(
        "Please login before choosing a Best Answer."
      );

      return;
    }

    try {

      const res = await fetch(
        `http://127.0.0.1:8000/api/answers/${answerId}/best/`,
        {
          method: "POST",

          headers: {
            "Authorization": `Token ${token}`,
          },
        }
      );

      const data = await res.json();

      if (res.ok) {

        setAnswers(
          (currentAnswers) =>
            currentAnswers.map(
              (answer) => ({
                ...answer,

                is_best:
                  answer.id === answerId,

                can_mark_best:
                  false,
              })
            )
        );

        setAnswerMessage(
          "Best Answer selected successfully."
        );

      } else {

        setAnswerMessage(
          data.error ||
          "Could not mark Best Answer."
        );
      }

    } catch (error) {

      setAnswerMessage(
        "Could not connect to the Baza server."
      );
    }
  };


  return (
    <div className="question-card">

      {/* =================================================
          QUESTION
          ================================================= */}

      <p className="question-text">
        {question.question}
      </p>

      <div className="question-tags">
        <span>{question.category || "General"}</span>
        <span>{question.area || "Kigali-wide"}</span>
      </div>


      {question.username && (

        <small>
          Asked by{" "}

          <strong>
            {question.username}
          </strong>
        </small>

      )}

      <br />


      <small>
        Asked on{" "}

        {new Date(
          question.created_at
        ).toLocaleString()}
      </small>

      <br />

      {canOfferHelp && !question.is_asker && !vendorOffer && (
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

      {vendorOffer && !question.is_asker && (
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
                  title: `Chat regarding: ${question.question}`,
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
              `Hello, I found your offer on Baza. I asked about: ${question.question}`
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


      {/* =================================================
          ANSWER BUTTON
          ================================================= */}

      <button
        className="answer-button"
        onClick={toggleAnswers}
      >
        {showAnswers
          ? "Hide answers"
          : "View answers"}
      </button>


      {/* =================================================
          ANSWERS SECTION
          ================================================= */}

      {showAnswers && (

        <div className="answers-section">

          <h3>
            Answers
          </h3>


          {answers.length === 0 ? (

            <p>
              No answers yet.
            </p>

          ) : (

            answers.map((item) => (

              <div
                className="answer-card"
                key={item.id}
              >

                {/* =====================================
                    BEST ANSWER LABEL
                    ===================================== */}

                {item.is_best && (

                  <div className="best-answer">
                    ✓ Best Answer
                  </div>

                )}


                {/* =====================================
                    ANSWER TEXT
                    ===================================== */}

                <p>
                  {item.answer}
                </p>


                {/* =====================================
                    HELPER INFORMATION
                    ===================================== */}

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
                        ⭐ Helper —{" "}
                        {item.helper_level}
                      </div>
                    )}


                    <div className="helper-points">
                      🏆{" "}
                      {item.points} points
                    </div>

                  </div>

                )}


                <br />


                {/* =====================================
                    DATE
                    ===================================== */}

                <small>
                  {new Date(
                    item.created_at
                  ).toLocaleString()}
                </small>


                {/* =====================================
                    ACTIONS
                    ===================================== */}

                <div className="answer-actions">

                  {/* UPVOTE */}

                  <button
                    onClick={() =>
                      upvoteAnswer(
                        item.id
                      )
                    }
                  >
                    👍 Upvote (
                    {item.upvotes}
                    )
                  </button>


                  {/* BEST ANSWER */}

                  {item.can_mark_best &&
                    !item.is_best && (

                    <button
                      onClick={() =>
                        markBestAnswer(
                          item.id
                        )
                      }
                    >
                      ⭐ Best Answer
                    </button>

                  )}

                </div>

              </div>

            ))

          )}


          {/* =================================================
              ANSWER FORM
              ================================================= */}

          <div className="answer-form">

            <textarea
              placeholder={
                token
                  ? "Share your answer..."
                  : "Login to answer..."
              }

              value={answerText}

              onChange={(e) =>
                setAnswerText(
                  e.target.value
                )
              }
            />


            <button
              onClick={submitAnswer}
            >
              Add Answer
            </button>

          </div>


          {/* =================================================
              ANSWER MESSAGE
              ================================================= */}

          {answerMessage && (

            <p className="answer-message">
              {answerMessage}
            </p>

          )}

        </div>

      )}

    </div>
  );
}


export default App;