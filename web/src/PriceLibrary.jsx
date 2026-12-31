import { useEffect, useState } from "react";
import { API_BASE, KIGALI_AREAS } from "./config";

function PriceCard({ item, onSelectForCheck }) {
  const [hovered, setHovered] = useState(false);

  const formattedDate = item.last_confirmed_at
    ? new Date(item.last_confirmed_at).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
    : "Recently";

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: "#fff",
        borderRadius: 16,
        padding: 22,
        boxShadow: hovered
          ? "0 10px 25px -5px rgba(0, 0, 0, 0.08), 0 8px 10px -6px rgba(0, 0, 0, 0.04)"
          : "0 2px 10px rgba(0, 0, 0, 0.04)",
        transform: hovered ? "translateY(-3px)" : "translateY(0)",
        transition: "all 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
        display: "flex",
        flexDirection: "column",
        gap: 14,
        border: hovered ? "1px solid #1a6a3a40" : "1px solid #eef2f6",
        position: "relative",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span
          style={{
            fontSize: "12px",
            fontWeight: 700,
            padding: "4px 10px",
            borderRadius: 9999,
            background: item.outdated ? "#fef3c7" : "#dcfce7",
            color: item.outdated ? "#92400e" : "#166534",
            display: "inline-flex",
            alignItems: "center",
            gap: 4,
          }}
        >
          {item.outdated ? "⚠️ May be outdated" : "✓ Verified"}
        </span>

        {onSelectForCheck && (
          <button
            type="button"
            onClick={() => onSelectForCheck(item)}
            style={{
              background: "transparent",
              border: "none",
              color: "#1a6a3a",
              fontSize: "12px",
              fontWeight: 600,
              cursor: "pointer",
              padding: "4px 8px",
              borderRadius: 6,
            }}
            title="Check if a price you got is fair"
          >
            Check Fairness →
          </button>
        )}
      </div>

      <h3
        style={{
          margin: 0,
          fontSize: "17px",
          fontWeight: 700,
          color: "#111827",
          lineHeight: 1.35,
          wordBreak: "break-word",
        }}
      >
        {item.item}
      </h3>

      <div
        style={{
          fontSize: "26px",
          fontWeight: 800,
          color: "#d97706",
          letterSpacing: "-0.02em",
          lineHeight: 1.1,
        }}
      >
        {Number(item.price_rwf || 0).toLocaleString()}{" "}
        <span style={{ fontSize: "14px", fontWeight: 700, color: "#92400e" }}>RWF</span>
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderTop: "1px solid #f1f5f9",
          paddingTop: 12,
          marginTop: "auto",
          fontSize: "13px",
          color: "#64748b",
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontWeight: 600, color: "#334155" }}>
          <span>📍</span> {item.area || "Kigali-wide"}
        </span>
        <span style={{ fontWeight: 500, fontSize: "12px" }}>{formattedDate}</span>
      </div>
    </div>
  );
}

export default function PriceLibrary() {
  const [prices, setPrices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [areaFilter, setAreaFilter] = useState("");

  // Fair price checker state
  const [fairCheckItem, setFairCheckItem] = useState("");
  const [fairCheckPrice, setFairCheckPrice] = useState("");
  const [fairCheckArea, setFairCheckArea] = useState("");
  const [fairCheckResult, setFairCheckResult] = useState(null);
  const [fairCheckLoading, setFairCheckLoading] = useState(false);

  // Quick Price Submission modal / inline form state
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [newItemName, setNewItemName] = useState("");
  const [newItemPrice, setNewItemPrice] = useState("");
  const [newItemArea, setNewItemArea] = useState("Kimironko");
  const [submitLoading, setSubmitLoading] = useState(false);
  const [submitMessage, setSubmitMessage] = useState({ text: "", type: "" });

  // Popular insights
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
      const response = await fetch(`${API_BASE}/prices/insights/?item=${encodeURIComponent(itemName)}`);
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
        verdict_label: "Service Unavailable",
        explanation: "Unable to calculate fairness score right now. Try again in a moment.",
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
        text: "Please log in to Bazaa to contribute prices and earn helper points!",
        type: "error",
      });
      return;
    }

    if (!newItemName.trim() || !newItemPrice) {
      setSubmitMessage({ text: "Please enter an item name and price.", type: "error" });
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
          text: "Price added successfully! +5 Helper points awarded 🌟",
          type: "success",
        });
        setNewItemName("");
        setNewItemPrice("");
        fetchPrices();
        fetchPopularInsights();
        setTimeout(() => setShowSubmitModal(false), 2000);
      } else {
        setSubmitMessage({
          text: data?.error || "Could not save price. Please check your inputs.",
          type: "error",
        });
      }
    } catch {
      setSubmitMessage({ text: "Failed to connect to the server.", type: "error" });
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
    <div
      style={{
        fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
        minHeight: "100vh",
        background: "#faf6f0",
        padding: "36px 20px 80px",
        color: "#1e293b",
      }}
    >
      <div style={{ maxWidth: 1180, margin: "0 auto" }}>
        {/* Header Section */}
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 16,
            marginBottom: 28,
            position: "relative",
            zIndex: 1,
          }}
        >
          <div style={{ flex: "1 1 500px" }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "#e8f5e9", color: "#1a6a3a", padding: "4px 12px", borderRadius: 9999, fontSize: 13, fontWeight: 700, marginBottom: 10 }}>
              <span>🇷🇼</span> Kigali Market Price Index
            </div>
            <h1
              style={{
                fontSize: "2.4rem",
                fontWeight: 800,
                color: "#0f172a",
                margin: "0 0 6px 0",
                letterSpacing: "-0.025em",
              }}
            >
              Price Library & Fair Price Checker
            </h1>
            <p style={{ fontSize: "1.05rem", color: "#64748b", margin: 0, maxWidth: 650 }}>
              Live, community-verified market prices across Kigali neighborhoods. Never overpay again.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowSubmitModal(true)}
            style={{
              background: "#1a6a3a",
              color: "#fff",
              border: "none",
              padding: "12px 22px",
              borderRadius: 12,
              fontWeight: 700,
              fontSize: "14px",
              cursor: "pointer",
              boxShadow: "0 4px 14px rgba(26, 106, 58, 0.25)",
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              transition: "transform 0.15s ease",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.transform = "translateY(-2px)")}
            onMouseLeave={(e) => (e.currentTarget.style.transform = "translateY(0)")}
          >
            <span>+</span> Contribute a Price (+5 pts)
          </button>
        </header>

        {/* INTERACTIVE "FAIR PRICE" TOOL CARD */}
        <section
          style={{
            background: "linear-gradient(135deg, #ffffff 0%, #fbfcfe 100%)",
            borderRadius: 20,
            padding: "28px 32px",
            border: "1px solid #e2e8f0",
            boxShadow: "0 10px 30px -10px rgba(0,0,0,0.06)",
            marginBottom: 36,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
            <span style={{ fontSize: 24 }}>⚖️</span>
            <div>
              <h2 style={{ margin: 0, fontSize: "1.35rem", fontWeight: 800, color: "#0f172a" }}>
                "Is This a Fair Price?" Instant Checker
              </h2>
              <p style={{ margin: 0, fontSize: "0.9rem", color: "#64748b" }}>
                Got a price quote in Kigali? Test it against recent verified transactions.
              </p>
            </div>
          </div>

          <form
            onSubmit={handleCheckFairPrice}
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr)) 140px",
              gap: 12,
              alignItems: "center",
            }}
          >
            <input
              type="text"
              placeholder="Item (e.g. Avocado, Fuel, Eggs)"
              value={fairCheckItem}
              onChange={(e) => setFairCheckItem(e.target.value)}
              required
              style={{
                padding: "13px 16px",
                borderRadius: 12,
                border: "1px solid #cbd5e1",
                fontSize: "15px",
                fontFamily: "inherit",
                background: "#fff",
                outline: "none",
              }}
            />

            <input
              type="number"
              placeholder="Price in RWF (e.g. 500)"
              value={fairCheckPrice}
              onChange={(e) => setFairCheckPrice(e.target.value)}
              required
              min="1"
              style={{
                padding: "13px 16px",
                borderRadius: 12,
                border: "1px solid #cbd5e1",
                fontSize: "15px",
                fontFamily: "inherit",
                background: "#fff",
                outline: "none",
              }}
            />

            <select
              value={fairCheckArea}
              onChange={(e) => setFairCheckArea(e.target.value)}
              style={{
                padding: "13px 16px",
                borderRadius: 12,
                border: "1px solid #cbd5e1",
                fontSize: "15px",
                fontFamily: "inherit",
                background: "#fff",
                outline: "none",
                cursor: "pointer",
              }}
            >
              <option value="">Any Kigali Area</option>
              {KIGALI_AREAS.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>

            <button
              type="submit"
              disabled={fairCheckLoading}
              style={{
                background: "#d97706",
                color: "#fff",
                border: "none",
                borderRadius: 12,
                padding: "13px 18px",
                fontWeight: 700,
                fontSize: "15px",
                cursor: "pointer",
                boxShadow: "0 4px 12px rgba(217, 119, 6, 0.25)",
              }}
            >
              {fairCheckLoading ? "Checking..." : "Analyze Price"}
            </button>
          </form>

          {/* Quick popular tags */}
          {popularItems.length > 0 && (
            <div style={{ marginTop: 14, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Try popular:</span>
              {popularItems.slice(0, 6).map((pop) => (
                <button
                  key={pop.item}
                  type="button"
                  onClick={() => {
                    setFairCheckItem(pop.item);
                    setFairCheckPrice(pop.avg_price_rwf);
                    handleInspectItem(pop.item);
                  }}
                  style={{
                    background: "#f1f5f9",
                    border: "1px solid #e2e8f0",
                    borderRadius: 9999,
                    padding: "3px 10px",
                    fontSize: 12,
                    fontWeight: 600,
                    color: "#334155",
                    cursor: "pointer",
                  }}
                >
                  {pop.item} (~{pop.avg_price_rwf.toLocaleString()} RWF)
                </button>
              ))}
            </div>
          )}

          {/* FAIR CHECK RESULT BOX */}
          {fairCheckResult && (
            <div
              style={{
                marginTop: 20,
                padding: 20,
                borderRadius: 14,
                background:
                  fairCheckResult.verdict === "great_deal"
                    ? "#ecfdf5"
                    : fairCheckResult.verdict === "fair"
                    ? "#f0fdf4"
                    : fairCheckResult.verdict === "slightly_high"
                    ? "#fffbeb"
                    : fairCheckResult.verdict === "overpriced"
                    ? "#fef2f2"
                    : "#f8fafc",
                border:
                  fairCheckResult.verdict === "great_deal" || fairCheckResult.verdict === "fair"
                    ? "1px solid #bbf7d0"
                    : fairCheckResult.verdict === "slightly_high"
                    ? "1px solid #fde68a"
                    : fairCheckResult.verdict === "overpriced"
                    ? "1px solid #fecaca"
                    : "1px solid #e2e8f0",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                <div>
                  <h3
                    style={{
                      margin: "0 0 4px",
                      fontSize: "1.15rem",
                      fontWeight: 800,
                      color:
                        fairCheckResult.verdict === "overpriced"
                          ? "#b91c1c"
                          : fairCheckResult.verdict === "slightly_high"
                          ? "#b45309"
                          : "#15803d",
                    }}
                  >
                    Verdict: {fairCheckResult.verdict_label}
                  </h3>
                  <p style={{ margin: 0, fontSize: "0.95rem", color: "#334155" }}>
                    {fairCheckResult.explanation || fairCheckResult.message}
                  </p>
                </div>

                {fairCheckResult.avg_price_rwf && (
                  <div style={{ display: "flex", gap: 20, textAlign: "right" }}>
                    <div>
                      <div style={{ fontSize: 11, color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>Avg Kigali Price</div>
                      <div style={{ fontSize: 18, fontWeight: 800, color: "#0f172a" }}>
                        {fairCheckResult.avg_price_rwf.toLocaleString()} RWF
                      </div>
                    </div>
                    {fairCheckResult.lowest_price_rwf && (
                      <div>
                        <div style={{ fontSize: 11, color: "#16a34a", fontWeight: 700, textTransform: "uppercase" }}>Best Deal Recorded</div>
                        <div style={{ fontSize: 18, fontWeight: 800, color: "#16a34a" }}>
                          {fairCheckResult.lowest_price_rwf.toLocaleString()} RWF
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Neighborhood Breakdown matrix */}
              {activeItemInsights?.area_breakdown && activeItemInsights.area_breakdown.length > 0 && (
                <div style={{ marginTop: 16, paddingTop: 16, borderTop: "1px dashed rgba(0,0,0,0.1)" }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: "#475569", marginBottom: 8, textTransform: "uppercase", letterSpacing: "0.03em" }}>
                    📍 Neighborhood Price Comparison:
                  </div>
                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                    {activeItemInsights.area_breakdown.map((areaData) => (
                      <div
                        key={areaData.area}
                        style={{
                          background: "#fff",
                          padding: "8px 12px",
                          borderRadius: 10,
                          border: "1px solid #e2e8f0",
                          fontSize: 13,
                        }}
                      >
                        <span style={{ fontWeight: 700, color: "#0f172a" }}>{areaData.area}: </span>
                        <span style={{ color: "#d97706", fontWeight: 800 }}>
                          ~{areaData.avg_price_rwf.toLocaleString()} RWF
                        </span>
                        <span style={{ color: "#94a3b8", fontSize: 11, marginLeft: 4 }}>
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

        {/* SEARCH & NEIGHBORHOOD FILTER */}
        <div
          style={{
            display: "flex",
            gap: 12,
            flexWrap: "wrap",
            marginBottom: 28,
            alignItems: "center",
          }}
        >
          <div
            style={{
              flex: "1 1 320px",
              display: "flex",
              alignItems: "center",
              background: "#fff",
              borderRadius: 12,
              padding: "0 16px",
              border: "1px solid #e2e8f0",
              boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
            }}
          >
            <span style={{ fontSize: 16, color: "#94a3b8", marginRight: 10 }}>🔍</span>
            <input
              type="text"
              placeholder="Search items in Kigali (e.g. Fuel, Avocado, Eggs)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                width: "100%",
                padding: "13px 0",
                border: "none",
                outline: "none",
                fontSize: "15px",
                fontFamily: "inherit",
                color: "#1e293b",
                background: "transparent",
              }}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#94a3b8",
                  cursor: "pointer",
                  fontSize: 16,
                  padding: "4px 8px",
                }}
              >
                ✕
              </button>
            )}
          </div>

          <div style={{ flex: "0 0 auto", minWidth: 200 }}>
            <select
              value={areaFilter}
              onChange={(e) => setAreaFilter(e.target.value)}
              style={{
                width: "100%",
                padding: "13px 16px",
                borderRadius: 12,
                border: "1px solid #e2e8f0",
                background: "#fff",
                fontSize: "15px",
                fontFamily: "inherit",
                color: "#334155",
                cursor: "pointer",
                outline: "none",
                boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
              }}
            >
              <option value="">All Neighborhoods</option>
              {KIGALI_AREAS.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* LOADING & ERROR STATES */}
        {loading && (
          <div style={{ textAlign: "center", padding: "60px 20px", color: "#64748b", fontSize: "16px" }}>
            Updating confirmed Kigali prices...
          </div>
        )}

        {error && (
          <div
            style={{
              background: "#fef2f2",
              border: "1px solid #fecaca",
              color: "#b91c1c",
              padding: "16px 20px",
              borderRadius: 12,
              marginBottom: 24,
              fontSize: "15px",
            }}
          >
            {error}
          </div>
        )}

        {/* EMPTY STATE */}
        {!loading && !error && filteredPrices.length === 0 && (
          <div
            style={{
              background: "#fff",
              borderRadius: 16,
              padding: "48px 24px",
              textAlign: "center",
              boxShadow: "0 2px 12px rgba(0,0,0,.04)",
              border: "1px solid #f1f5f9",
            }}
          >
            <div style={{ fontSize: 36, marginBottom: 12 }}>🏷️</div>
            <h3 style={{ fontSize: 18, fontWeight: 700, margin: "0 0 6px", color: "#1e293b" }}>
              No prices found for this filter
            </h3>
            <p style={{ color: "#64748b", margin: "0 0 16px", fontSize: 14 }}>
              Be the first to record what this costs in Kigali!
            </p>
            <button
              type="button"
              onClick={() => {
                setNewItemName(search);
                setNewItemArea(areaFilter || "Kimironko");
                setShowSubmitModal(true);
              }}
              style={{
                background: "#1a6a3a",
                color: "#fff",
                border: "none",
                padding: "10px 18px",
                borderRadius: 10,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              + Add Price for "{search || "New Item"}"
            </button>
          </div>
        )}

        {/* GRID OF PRICE CARDS */}
        {!loading && !error && filteredPrices.length > 0 && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
              gap: 20,
            }}
          >
            {filteredPrices.map((item) => (
              <PriceCard
                key={item.id}
                item={item}
                onSelectForCheck={(selected) => {
                  setFairCheckItem(selected.item);
                  setFairCheckPrice(selected.price_rwf);
                  setFairCheckArea(selected.area);
                  window.scrollTo({ top: 120, behavior: "smooth" });
                  handleInspectItem(selected.item);
                }}
              />
            ))}
          </div>
        )}

        {/* CONTRIBUTE PRICE MODAL */}
        {showSubmitModal && (
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: "rgba(15, 23, 42, 0.6)",
              backdropFilter: "blur(4px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 20,
              zIndex: 9999,
            }}
            onClick={() => setShowSubmitModal(false)}
          >
            <div
              style={{
                background: "#fff",
                borderRadius: 20,
                maxWidth: 480,
                width: "100%",
                padding: 30,
                boxShadow: "0 20px 40px rgba(0,0,0,0.2)",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <h3 style={{ margin: 0, fontSize: "1.3rem", fontWeight: 800, color: "#0f172a" }}>
                  Contribute a Kigali Price
                </h3>
                <button
                  type="button"
                  onClick={() => setShowSubmitModal(false)}
                  style={{ background: "transparent", border: "none", fontSize: 20, cursor: "pointer", color: "#64748b" }}
                >
                  ✕
                </button>
              </div>

              <p style={{ margin: "0 0 20px", fontSize: "0.9rem", color: "#64748b" }}>
                Help your neighbors avoid being overcharged! You'll earn <strong>5 Helper points</strong> for each confirmed price.
              </p>

              {submitMessage.text && (
                <div
                  style={{
                    padding: "12px 14px",
                    borderRadius: 10,
                    marginBottom: 16,
                    fontSize: 14,
                    background: submitMessage.type === "success" ? "#ecfdf5" : "#fef2f2",
                    color: submitMessage.type === "success" ? "#166534" : "#991b1b",
                    border: submitMessage.type === "success" ? "1px solid #bbf7d0" : "1px solid #fecaca",
                  }}
                >
                  {submitMessage.text}
                </div>
              )}

              <form onSubmit={handleSubmitPrice} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div>
                  <label style={{ display: "block", fontSize: 13, fontWeight: 700, marginBottom: 5, color: "#334155" }}>
                    Item Name:
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 1kg Irish Potatoes, Moto Remera to Town"
                    value={newItemName}
                    onChange={(e) => setNewItemName(e.target.value)}
                    required
                    style={{
                      width: "100%",
                      padding: "11px 14px",
                      borderRadius: 10,
                      border: "1px solid #cbd5e1",
                      fontSize: 15,
                      boxSizing: "border-box",
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 13, fontWeight: 700, marginBottom: 5, color: "#334155" }}>
                    Price in RWF:
                  </label>
                  <input
                    type="number"
                    placeholder="e.g. 1200"
                    value={newItemPrice}
                    onChange={(e) => setNewItemPrice(e.target.value)}
                    required
                    min="1"
                    style={{
                      width: "100%",
                      padding: "11px 14px",
                      borderRadius: 10,
                      border: "1px solid #cbd5e1",
                      fontSize: 15,
                      boxSizing: "border-box",
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 13, fontWeight: 700, marginBottom: 5, color: "#334155" }}>
                    Neighborhood / Area:
                  </label>
                  <select
                    value={newItemArea}
                    onChange={(e) => setNewItemArea(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "11px 14px",
                      borderRadius: 10,
                      border: "1px solid #cbd5e1",
                      fontSize: 15,
                      boxSizing: "border-box",
                      background: "#fff",
                    }}
                  >
                    {KIGALI_AREAS.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
                  <button
                    type="button"
                    onClick={() => setShowSubmitModal(false)}
                    style={{
                      flex: 1,
                      padding: "12px",
                      borderRadius: 10,
                      border: "1px solid #cbd5e1",
                      background: "#fff",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitLoading}
                    style={{
                      flex: 2,
                      padding: "12px",
                      borderRadius: 10,
                      border: "none",
                      background: "#1a6a3a",
                      color: "#fff",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    {submitLoading ? "Submitting..." : "Save & Earn 5 Points"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
