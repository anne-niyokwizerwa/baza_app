import { useEffect, useState } from "react";
import { API_BASE, KIGALI_AREAS } from "./config";
import {
  SearchIcon,
  CloseIcon,
  PinIcon,
  CheckIcon,
  PlusIcon,
  ScaleIcon,
  ArrowRightIcon,
  AlertIcon,
} from "./Icons";

function PriceCard({ item, onSelectForCheck }) {
  const formattedDate = item.last_confirmed_at
    ? new Date(item.last_confirmed_at).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
    : "Recently";

  return (
    <article className="price-entry-card">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "var(--s-2)",
        }}
      >
        <span
          className={`card-status-badge ${
            item.outdated ? "badge-advice-only" : "badge-resolved"
          }`}
        >
          {item.outdated ? (
            <>
              <AlertIcon size={13} />
              <span>May be outdated</span>
            </>
          ) : (
            <>
              <CheckIcon size={13} />
              <span>Verified</span>
            </>
          )}
        </span>

        {onSelectForCheck && (
          <button
            type="button"
            onClick={() => onSelectForCheck(item)}
            className="card-edit-btn"
            title="Check if a quote you received is fair"
          >
            <span>Check fairness</span>
            <ArrowRightIcon size={13} />
          </button>
        )}
      </div>

      <h3
        style={{
          margin: 0,
          fontSize: "var(--text-lg)",
          fontWeight: 600,
          color: "var(--text)",
          wordBreak: "break-word",
        }}
      >
        {item.item}
      </h3>

      <div className="price-figure">
        {Number(item.price_rwf || 0).toLocaleString()}{" "}
        <span
          style={{
            fontSize: "var(--text-sm)",
            fontWeight: 600,
            color: "var(--text-muted)",
          }}
        >
          RWF
        </span>
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderTop: "1px solid var(--line)",
          paddingTop: "var(--s-3)",
          marginTop: "auto",
          fontSize: "var(--text-xs)",
          color: "var(--text-muted)",
        }}
      >
        <span className="card-meta-item">
          <PinIcon size={14} />
          <span>{item.area || "Kigali-wide"}</span>
        </span>
        <span className="tabular-nums">{formattedDate}</span>
      </div>
    </article>
  );
}

export default function PriceLibrary() {
  const [prices, setPrices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [areaFilter, setAreaFilter] = useState("");

  const [fairCheckItem, setFairCheckItem] = useState("");
  const [fairCheckPrice, setFairCheckPrice] = useState("");
  const [fairCheckArea, setFairCheckArea] = useState("");
  const [fairCheckResult, setFairCheckResult] = useState(null);
  const [fairCheckLoading, setFairCheckLoading] = useState(false);

  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [newItemName, setNewItemName] = useState("");
  const [newItemPrice, setNewItemPrice] = useState("");
  const [newItemArea, setNewItemArea] = useState("Kimironko");
  const [submitLoading, setSubmitLoading] = useState(false);
  const [submitMessage, setSubmitMessage] = useState({ text: "", type: "" });

  const [popularItems, setPopularItems] = useState([]);
  const [activeItemInsights, setActiveItemInsights] = useState(null);

  useEffect(() => {
    fetchPrices();
    fetchPopularInsights();
  }, [areaFilter]);

  const fetchPrices = async () => {
    setLoading(true);
    try {
      const url = new URL(`${API_BASE}/prices/`);
      if (areaFilter) url.searchParams.set("area", areaFilter);
      if (search) url.searchParams.set("search", search);

      const response = await fetch(url.toString());
      const data = await response.json();
      if (response.ok && Array.isArray(data)) {
        setPrices(data);
      } else {
        setError(data?.error || "Failed to load prices.");
      }
    } catch {
      setError("Could not connect to the Bazaa server.");
    } finally {
      setLoading(false);
    }
  };

  const fetchPopularInsights = async () => {
    try {
      const response = await fetch(`${API_BASE}/prices/insights/`);
      const data = await response.json();
      if (data?.popular_items) {
        setPopularItems(data.popular_items);
      }
    } catch {
      // non-blocking
    }
  };

  const handleInspectItem = async (itemName) => {
    setFairCheckItem(itemName);
    try {
      const response = await fetch(
        `${API_BASE}/prices/insights/?item=${encodeURIComponent(itemName)}`
      );
      const data = await response.json();
      if (data?.found) {
        setActiveItemInsights(data);
      }
    } catch {
      // ignore
    }
  };

  const handleCheckFairPrice = async (e) => {
    if (e) e.preventDefault();
    if (!fairCheckItem.trim() || !fairCheckPrice) return;

    setFairCheckLoading(true);
    setFairCheckResult(null);

    try {
      const response = await fetch(`${API_BASE}/prices/check-fairness/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          item: fairCheckItem.trim(),
          price_rwf: Number(fairCheckPrice),
          area: fairCheckArea,
        }),
      });
      const data = await response.json();
      setFairCheckResult(data);
      if (data.verdict !== "unknown") {
        handleInspectItem(fairCheckItem.trim());
      }
    } catch {
      setFairCheckResult({
        verdict: "error",
        verdict_label: "Service unavailable",
        explanation:
          "Unable to calculate fairness right now. Please try again in a moment.",
      });
    } finally {
      setFairCheckLoading(false);
    }
  };

  const handleSubmitPrice = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem("baza_token");
    if (!token) {
      setSubmitMessage({
        text: "Please sign in to Bazaa to contribute prices and earn helper points.",
        type: "error",
      });
      return;
    }

    if (!newItemName.trim() || !newItemPrice) {
      setSubmitMessage({
        text: "Please enter an item name and price.",
        type: "error",
      });
      return;
    }

    setSubmitLoading(true);
    setSubmitMessage({ text: "", type: "" });

    try {
      const response = await fetch(`${API_BASE}/prices/submit/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Token ${token}`,
        },
        body: JSON.stringify({
          item: newItemName.trim(),
          price_rwf: Number(newItemPrice),
          area: newItemArea,
        }),
      });

      const data = await response.json();
      if (response.ok) {
        setSubmitMessage({
          text: "Price added. 5 helper points awarded.",
          type: "success",
        });
        setNewItemName("");
        setNewItemPrice("");
        fetchPrices();
        fetchPopularInsights();
        setTimeout(() => setShowSubmitModal(false), 1800);
      } else {
        setSubmitMessage({
          text: data?.error || "Could not save price. Please check your inputs.",
          type: "error",
        });
      }
    } catch {
      setSubmitMessage({
        text: "Could not connect to the Bazaa server.",
        type: "error",
      });
    } finally {
      setSubmitLoading(false);
    }
  };

  const filteredPrices = prices.filter((item) => {
    const itemName = item.item || "";
    const matchesSearch =
      search.trim() === "" ||
      itemName.toLowerCase().includes(search.toLowerCase());
    const matchesArea = !areaFilter || item.area === areaFilter;
    return matchesSearch && matchesArea;
  });

  return (
    <main className="prices-page">
      <header className="prices-header">
        <div>
          <h1>Kigali price library</h1>
          <p>
            Community-verified street and market prices in RWF across Kigali
            neighbourhoods.
          </p>
        </div>

        <button
          type="button"
          className="hero-ask-btn"
          onClick={() => setShowSubmitModal(true)}
        >
          <PlusIcon size={16} />
          <span>Contribute a price</span>
        </button>
      </header>

      {/* FAIR PRICE CHECKER */}
      <section className="fair-checker-panel" aria-labelledby="fair-checker-title">
        <div className="fair-checker-head">
          <span className="fair-checker-icon">
            <ScaleIcon size={18} />
          </span>
          <div>
            <h2 id="fair-checker-title">Check whether a price is fair</h2>
            <p>
              Compare any quote you received in Kigali against recent confirmed
              transactions.
            </p>
          </div>
        </div>

        <form className="fair-checker-form" onSubmit={handleCheckFairPrice}>
          <div className="field-stack">
            <label htmlFor="fair-item">Item</label>
            <input
              id="fair-item"
              type="text"
              placeholder="e.g. Avocado, 12kg gas, Eggs"
              value={fairCheckItem}
              onChange={(e) => setFairCheckItem(e.target.value)}
              required
            />
          </div>

          <div className="field-stack">
            <label htmlFor="fair-price">Quoted price (RWF)</label>
            <input
              id="fair-price"
              type="number"
              inputMode="numeric"
              placeholder="e.g. 500"
              value={fairCheckPrice}
              onChange={(e) => setFairCheckPrice(e.target.value)}
              required
              min="1"
            />
          </div>

          <div className="field-stack">
            <label htmlFor="fair-area">Kigali area</label>
            <select
              id="fair-area"
              value={fairCheckArea}
              onChange={(e) => setFairCheckArea(e.target.value)}
            >
              <option value="">Any Kigali area</option>
              {KIGALI_AREAS.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="hero-ask-btn"
            style={{ minHeight: 44 }}
            disabled={fairCheckLoading}
          >
            {fairCheckLoading ? "Checking…" : "Check price"}
          </button>
        </form>

        {popularItems.length > 0 && (
          <div className="prices-popular-row">
            <span className="prices-popular-label">Popular lookups</span>
            {popularItems.slice(0, 6).map((pop) => (
              <button
                key={pop.item}
                type="button"
                className="prices-popular-btn"
                onClick={() => {
                  setFairCheckItem(pop.item);
                  setFairCheckPrice(pop.avg_price_rwf);
                  handleInspectItem(pop.item);
                }}
              >
                {pop.item} ({pop.avg_price_rwf.toLocaleString()} RWF)
              </button>
            ))}
          </div>
        )}

        {fairCheckResult && (
          <div
            style={{
              marginTop: "var(--s-6)",
              padding: "var(--s-4)",
              borderRadius: "var(--r-sm)",
              background:
                fairCheckResult.verdict === "overpriced"
                  ? "var(--danger-soft)"
                  : fairCheckResult.verdict === "great_deal" ||
                    fairCheckResult.verdict === "fair"
                  ? "var(--accent-soft)"
                  : "var(--surface-subtle)",
              border: "1px solid var(--line)",
            }}
            role="status"
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                flexWrap: "wrap",
                gap: "var(--s-4)",
              }}
            >
              <div>
                <h3
                  style={{
                    margin: "0 0 var(--s-1)",
                    fontSize: "var(--text-lg)",
                    color:
                      fairCheckResult.verdict === "overpriced"
                        ? "var(--danger-ink)"
                        : fairCheckResult.verdict === "great_deal" ||
                          fairCheckResult.verdict === "fair"
                        ? "var(--accent-soft-text)"
                        : "var(--text)",
                  }}
                >
                  {fairCheckResult.verdict_label}
                </h3>
                <p
                  style={{
                    margin: 0,
                    fontSize: "var(--text-sm)",
                    color: "var(--text)",
                  }}
                >
                  {fairCheckResult.explanation || fairCheckResult.message}
                </p>
              </div>

              {fairCheckResult.avg_price_rwf && (
                <div style={{ display: "flex", gap: "var(--s-6)" }}>
                  <div>
                    <div
                      style={{
                        fontSize: "var(--text-xs)",
                        color: "var(--text-muted)",
                        fontWeight: 600,
                      }}
                    >
                      Kigali average
                    </div>
                    <div className="price-figure">
                      {fairCheckResult.avg_price_rwf.toLocaleString()} RWF
                    </div>
                  </div>
                  {fairCheckResult.lowest_price_rwf && (
                    <div>
                      <div
                        style={{
                          fontSize: "var(--text-xs)",
                          color: "var(--accent-soft-text)",
                          fontWeight: 600,
                        }}
                      >
                        Lowest recorded
                      </div>
                      <div
                        className="price-figure"
                        style={{ color: "var(--accent-soft-text)" }}
                      >
                        {fairCheckResult.lowest_price_rwf.toLocaleString()} RWF
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {activeItemInsights?.area_breakdown?.length > 0 && (
              <div
                style={{
                  marginTop: "var(--s-4)",
                  paddingTop: "var(--s-4)",
                  borderTop: "1px solid var(--line)",
                }}
              >
                <div
                  style={{
                    fontSize: "var(--text-xs)",
                    fontWeight: 600,
                    color: "var(--text-muted)",
                    marginBottom: "var(--s-2)",
                  }}
                >
                  Neighbourhood breakdown
                </div>
                <div style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap" }}>
                  {activeItemInsights.area_breakdown.map((areaData) => (
                    <div
                      key={areaData.area}
                      style={{
                        background: "var(--surface)",
                        padding: "var(--s-2) var(--s-3)",
                        borderRadius: "var(--r-sm)",
                        border: "1px solid var(--line)",
                        fontSize: "var(--text-xs)",
                      }}
                    >
                      <strong>{areaData.area}:</strong>{" "}
                      <span className="tabular-nums" style={{ fontWeight: 700 }}>
                        {areaData.avg_price_rwf.toLocaleString()} RWF
                      </span>{" "}
                      <span style={{ color: "var(--text-muted)" }}>
                        ({areaData.data_points} confirmed)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* SEARCH & AREA FILTER */}
      <div className="vendors-toolbar">
        <div className="vendors-search-wrap">
          <label htmlFor="price-search" className="sr-only">
            Search Kigali prices
          </label>
          <span className="home-search-icon">
            <SearchIcon size={17} />
          </span>
          <input
            id="price-search"
            type="search"
            placeholder="Search items in Kigali (e.g. Fuel, Avocado, Eggs)"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button
              type="button"
              className="home-search-clear"
              aria-label="Clear item search"
              onClick={() => setSearch("")}
            >
              <CloseIcon size={15} />
            </button>
          )}
        </div>

        <label htmlFor="price-area-filter" className="sr-only">
          Filter by neighbourhood
        </label>
        <select
          id="price-area-filter"
          className="vendors-category-select"
          value={areaFilter}
          onChange={(e) => setAreaFilter(e.target.value)}
        >
          <option value="">All neighbourhoods</option>
          {KIGALI_AREAS.map((area) => (
            <option key={area} value={area}>
              {area}
            </option>
          ))}
        </select>
      </div>

      {loading && (
        <div className="empty-state-panel">
          <p>Loading confirmed Kigali prices…</p>
        </div>
      )}

      {error && (
        <div className="auth-message" role="alert">
          {error}
        </div>
      )}

      {!loading && !error && filteredPrices.length === 0 && (
        <div className="empty-state-panel">
          <h3>No prices found for this filter</h3>
          <p>Record what this costs in Kigali so neighbours can check before buying.</p>
          <button
            type="button"
            className="hero-ask-btn"
            onClick={() => {
              setNewItemName(search);
              setNewItemArea(areaFilter || "Kimironko");
              setShowSubmitModal(true);
            }}
          >
            <PlusIcon size={16} />
            <span>Add price for “{search || "new item"}”</span>
          </button>
        </div>
      )}

      {!loading && !error && filteredPrices.length > 0 && (
        <div className="prices-grid">
          {filteredPrices.map((item) => (
            <PriceCard
              key={item.id}
              item={item}
              onSelectForCheck={(selected) => {
                setFairCheckItem(selected.item);
                setFairCheckPrice(selected.price_rwf);
                setFairCheckArea(selected.area);
                window.scrollTo({ top: 100, behavior: "smooth" });
                handleInspectItem(selected.item);
              }}
            />
          ))}
        </div>
      )}

      {/* CONTRIBUTE PRICE MODAL */}
      {showSubmitModal && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="contribute-price-heading"
          onClick={() => setShowSubmitModal(false)}
        >
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2 id="contribute-price-heading">Contribute a Kigali price</h2>
                <p>
                  Earn 5 helper points for each confirmed street or market price.
                </p>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                aria-label="Close modal"
                onClick={() => setShowSubmitModal(false)}
              >
                <CloseIcon size={18} />
              </button>
            </div>

            {submitMessage.text && (
              <div
                className={
                  submitMessage.type === "success"
                    ? "auth-message success"
                    : "auth-message"
                }
                style={{ marginBottom: "var(--s-4)", marginTop: 0 }}
                role="status"
              >
                {submitMessage.text}
              </div>
            )}

            <form onSubmit={handleSubmitPrice}>
              <div className="modal-form-group">
                <label htmlFor="new-item-name">Item name</label>
                <input
                  id="new-item-name"
                  type="text"
                  placeholder="e.g. 1kg Irish potatoes, Moto Remera to Town"
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                  required
                />
              </div>

              <div className="modal-form-group">
                <label htmlFor="new-item-price">Price in RWF</label>
                <input
                  id="new-item-price"
                  type="number"
                  inputMode="numeric"
                  placeholder="e.g. 1200"
                  value={newItemPrice}
                  onChange={(e) => setNewItemPrice(e.target.value)}
                  required
                  min="1"
                />
              </div>

              <div className="modal-form-group">
                <label htmlFor="new-item-area">Neighbourhood</label>
                <select
                  id="new-item-area"
                  value={newItemArea}
                  onChange={(e) => setNewItemArea(e.target.value)}
                >
                  {KIGALI_AREAS.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="modal-cancel-btn"
                  onClick={() => setShowSubmitModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="modal-submit-btn"
                  disabled={submitLoading}
                >
                  {submitLoading ? "Saving…" : "Save price"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
