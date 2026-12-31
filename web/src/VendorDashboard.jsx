import { useEffect, useState } from "react";
import PaymentModal from "./PaymentModal";
import { API_BASE } from "./config";

export default function VendorDashboard() {
  const token = localStorage.getItem("baza_token");

  const [questions, setQuestions] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [vendorName, setVendorName] = useState("");
  const [planActive, setPlanActive] = useState(true);

  const [offerQuestion, setOfferQuestion] = useState(null);
  const [offerNote, setOfferNote] = useState("");
  const [selectedProductId, setSelectedProductId] = useState("");
  const [sending, setSending] = useState(false);
  const [offerMessage, setOfferMessage] = useState("");

  useEffect(() => {
    if (!token) {
      window.location.href = "/login";
      return;
    }

    let active = true;

    async function loadAll() {
      try {
        // 1. Vendor profile
        const pRes = await fetch(`${API_BASE}/vendor/profile/`, {
          headers: { Authorization: `Token ${token}` },
        });
        const pData = await pRes.json();

        if (!pRes.ok) {
          if (active) {
            setError(
              pData.error ||
              "You are not a vendor yet. Create your profile first."
            );
            setLoading(false);
          }
          return;
        }

        if (active) {
          setVendorName(pData.business_name || "");
          const expires = pData.plan_expires_at;
          const activePlan = expires && new Date(expires) > new Date();
          setPlanActive(Boolean(activePlan));
        }

        // 2. Products
        const prRes = await fetch(`${API_BASE}/vendor/products/`, {
          headers: { Authorization: `Token ${token}` },
        });
        if (prRes.ok) {
          const prData = await prRes.json();
          if (active) setProducts(Array.isArray(prData) ? prData : []);
        }

        // 3. Matching questions
        const qRes = await fetch(`${API_BASE}/vendor/questions/`, {
          headers: { Authorization: `Token ${token}` },
        });
        const qData = await qRes.json();

        if (!qRes.ok) {
          if (active) {
            setError(
              qData.error ||
              "Could not load questions. Are you verified by a moderator?"
            );
          }
        } else {
          if (active) setQuestions(Array.isArray(qData) ? qData : []);
        }
      } catch {
        if (active) setError("Could not connect to the Bazaa server.");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadAll();
    return () => {
      active = false;
    };
  }, [token]);

  const openOfferModal = (q) => {
    setOfferQuestion(q);
    setOfferNote("");
    setSelectedProductId("");
    setOfferMessage("");
  };

  const closeOfferModal = () => {
    setOfferQuestion(null);
    setOfferMessage("");
  };

  const sendOffer = async (e) => {
    e.preventDefault();
    if (!offerQuestion) return;

    setSending(true);
    setOfferMessage("");

    try {
      const res = await fetch(
        `${API_BASE}/vendor/questions/${offerQuestion.id}/offers/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Token ${token}`,
          },
          body: JSON.stringify({
            note: offerNote.trim(),
            product_id: selectedProductId ? Number(selectedProductId) : null,
          }),
        }
      );

      const data = await res.json();

      if (res.ok) {
        setOfferMessage("Offer sent successfully.");
        setQuestions((qs) => qs.filter((q) => q.id !== offerQuestion.id));
        setTimeout(closeOfferModal, 800);
      } else {
        setOfferMessage(data.error || "Could not send offer.");
      }
    } catch {
      setOfferMessage("Could not connect to the Bazaa server.");
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: 40, fontFamily: "var(--font-body)" }}>
        Loading dashboard…
      </div>
    );
  }

  return (
    <div
      style={{
        fontFamily: "var(--font-body)",
        background: "var(--bg)",
        minHeight: "100vh",
        padding: "40px 24px",
      }}
    >
      <div style={{ maxWidth: 900, margin: "0 auto" }}>
        <div style={{ marginBottom: 32 }}>
          <h1 style={{ fontSize: "2rem", fontWeight: 900, margin: "0 0 8px" }}>
            Vendor Dashboard
          </h1>
          <p style={{ color: "#666", margin: 0 }}>
            {vendorName ? `Welcome back, ${vendorName}. ` : ""}
            Questions below match your category and area.
          </p>
        </div>

        <BillingBanner />
        <VendorStats vendorName={vendorName} />
        <VendorOffers />

        {error && (
          <div
            style={{
              background: "var(--info-soft)",
              border: "1px solid #fcd34d",
              color: "#92400e",
              padding: "16px 20px",
              borderRadius: 12,
              marginBottom: 24,
              fontSize: 15,
              lineHeight: 1.6,
            }}
          >
            <strong>Heads up:</strong> {error}
            <br />
            <a
              href="/vendor-profile"
              style={{ color: "#92400e", textDecoration: "underline" }}
            >
              Go to your vendor profile →
            </a>
          </div>
        )}

        {!error && !planActive && (
          <div
            style={{
              background: "#fff",
              border: "2px solid #fca5a5",
              borderRadius: 16,
              padding: "48px 24px",
              textAlign: "center",
              color: "#666",
            }}
          >
            <p
              style={{
                fontSize: 20,
                margin: "0 0 8px",
                fontWeight: 800,
                color: "#991b1b",
              }}
            >
              🔒 Questions locked
            </p>
            <p style={{ fontSize: 15, margin: "0 0 16px" }}>
              Your plan has expired. Renew your subscription above to see buyer
              questions again.
            </p>
            <p style={{ fontSize: 13, color: "#888", margin: 0 }}>
              All questions will be visible again as soon as your payment is
              approved.
            </p>
          </div>
        )}

        {!error && planActive && questions.length === 0 && (
          <div
            style={{
              background: "#fff",
              border: "1px solid #eee",
              borderRadius: 16,
              padding: "48px 24px",
              textAlign: "center",
              color: "#666",
            }}
          >
            <p style={{ fontSize: 17, margin: "0 0 8px", fontWeight: 700 }}>
              No matching questions right now.
            </p>
            <p style={{ fontSize: 14, margin: 0 }}>
              New questions appear here as soon as askers post them in your
              category and area.
            </p>
          </div>
        )}

        {!error &&
          planActive &&
          questions.map((q) => (
            <div
              key={q.id}
              style={{
                background: "#fff",
                borderRadius: 16,
                padding: "20px 24px",
                marginBottom: 14,
                boxShadow: "0 2px 8px rgba(0,0,0,.05)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 16,
              }}
            >
              <div style={{ flex: 1 }}>
                <div
                  style={{
                    display: "flex",
                    gap: 10,
                    fontSize: 12,
                    color: "#888",
                    marginBottom: 6,
                  }}
                >
                  <span
                    style={{
                      background: "#e8f5e9",
                      color: "#1a6a3a",
                      padding: "2px 10px",
                      borderRadius: 20,
                      fontWeight: 700,
                    }}
                  >
                    {q.category}
                  </span>
                  <span>📍 {q.area}</span>
                </div>
                <p
                  style={{
                    fontSize: 16,
                    fontWeight: 600,
                    margin: "0 0 4px",
                    color: "#1a1a1a",
                  }}
                >
                  {q.question}
                </p>
                <small style={{ color: "#888" }}>
                  {new Date(q.created_at).toLocaleString()}
                </small>
              </div>

              <button
                onClick={() => openOfferModal(q)}
                style={{
                  background: "var(--accent)",
                  color: "#fff",
                  border: "none",
                  borderRadius: 50,
                  padding: "12px 24px",
                  fontWeight: 700,
                  fontSize: 14,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                Send Offer
              </button>
            </div>
          ))}

        <a
          href="/vendor-profile"
          style={{
            display: "inline-block",
            marginTop: 24,
            color: "#1a6a3a",
            textDecoration: "none",
            fontWeight: 600,
          }}
        >
          ← Back to vendor profile
        </a>
      </div>

      {offerQuestion && (
        <div
          onClick={closeOfferModal}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,.4)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
            padding: 20,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#fff",
              borderRadius: 16,
              padding: 28,
              maxWidth: 520,
              width: "100%",
            }}
          >
            <h2 style={{ margin: "0 0 8px", fontSize: 20 }}>Send an offer</h2>
            <p style={{ color: "#666", fontSize: 14, margin: "0 0 20px" }}>
              {offerQuestion.question}
            </p>

            <form onSubmit={sendOffer}>
              {products.length > 0 && (
                <div style={{ marginBottom: 16 }}>
                  <label
                    style={{
                      display: "block",
                      fontWeight: 600,
                      fontSize: 14,
                      marginBottom: 6,
                    }}
                  >
                    Attach a product (optional)
                  </label>
                  <select
                    value={selectedProductId}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    style={{
                      width: "100%",
                      padding: 10,
                      borderRadius: 8,
                      border: "1px solid #ddd",
                    }}
                  >
                    <option value="">— None —</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                        {p.price_rwf
                          ? ` (${Number(p.price_rwf).toLocaleString()} RWF)`
                          : ""}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div style={{ marginBottom: 20 }}>
                <label
                  style={{
                    display: "block",
                    fontWeight: 600,
                    fontSize: 14,
                    marginBottom: 6,
                  }}
                >
                  Your message / price quote
                </label>
                <textarea
                  value={offerNote}
                  onChange={(e) => setOfferNote(e.target.value)}
                  rows={3}
                  placeholder="Example: We have this in stock for 90,000 RWF with free delivery."
                  style={{
                    width: "100%",
                    padding: 10,
                    borderRadius: 8,
                    border: "1px solid #ddd",
                    fontFamily: "inherit",
                  }}
                />
              </div>

              {offerMessage && (
                <p
                  style={{
                    fontSize: 13,
                    color: offerMessage.includes("success")
                      ? "#1a6a3a"
                      : "#b91c1c",
                    marginBottom: 12,
                  }}
                >
                  {offerMessage}
                </p>
              )}

              <div
                style={{
                  display: "flex",
                  gap: 10,
                  justifyContent: "flex-end",
                }}
              >
                <button
                  type="button"
                  onClick={closeOfferModal}
                  style={{
                    background: "#f3f4f6",
                    border: "none",
                    borderRadius: 50,
                    padding: "10px 20px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sending}
                  style={{
                    background: "var(--accent)",
                    color: "#fff",
                    border: "none",
                    borderRadius: 50,
                    padding: "10px 24px",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  {sending ? "Sending…" : "Send Offer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────
   BillingBanner
   ───────────────────────────────────────────── */
function BillingBanner() {
  const token = localStorage.getItem("baza_token");
  const [billing, setBilling] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);
  const [showPay, setShowPay] = useState(false);

  const loadBilling = async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const res = await fetch(`${API_BASE}/vendor/billing/`, {
        headers: { Authorization: `Token ${token}` },
      });
      const data = await res.json();

      if (!res.ok) {
        setFetchError(data.error || `Server returned ${res.status}`);
        setBilling(null);
      } else {
        setBilling(data);
      }
    } catch (err) {
      setFetchError(err.message || "Network error");
      setBilling(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBilling();
  }, []);

  const handleCancel = async () => {
    if (!window.confirm("Are you sure you want to cancel? You will lose access to new buyer questions when your current plan expires.")) return;

    try {
      const res = await fetch(`${API_BASE}/vendor/cancel/`, {
        method: "POST",
        headers: { Authorization: `Token ${token}` },
      });
      if (res.ok) {
        alert("Plan cancelled. You will keep access until expiry.");
        window.location.reload();
      } else {
        alert("Could not cancel plan.");
      }
    } catch {
      alert("Could not connect to the server.");
    }
  };

  const handleReactivate = async () => {
    try {
      const res = await fetch(`${API_BASE}/vendor/reactivate/`, {
        method: "POST",
        headers: { Authorization: `Token ${token}` },
      });
      if (res.ok) {
        alert("Plan reactivated! You are back on the Basic plan.");
        window.location.reload();
      } else {
        alert("Could not reactivate plan.");
      }
    } catch {
      alert("Could not connect to the server.");
    }
  };

  if (loading) {
    return (
      <div
        style={{
          background: "#f3f4f6",
          border: "1px solid #e5e7eb",
          color: "#6b7280",
          padding: "10px 16px",
          borderRadius: 12,
          marginBottom: 20,
          fontSize: 13,
        }}
      >
        Loading billing info…
      </div>
    );
  }

  if (fetchError) {
    return (
      <div
        style={{
          background: "#fef2f2",
          border: "1px solid #fecaca",
          color: "#991b1b",
          padding: "12px 16px",
          borderRadius: 12,
          marginBottom: 20,
          fontSize: 13,
        }}
      >
        ⚠ Could not load billing info: {fetchError}
      </div>
    );
  }

  if (!billing) {
    return (
      <div
        style={{
          background: "#f3f4f6",
          border: "1px solid #e5e7eb",
          color: "#6b7280",
          padding: "10px 16px",
          borderRadius: 12,
          marginBottom: 20,
          fontSize: 13,
        }}
      >
        No billing info available.
      </div>
    );
  }

  const { days_remaining, is_active, pending_payment } = billing;

  if (pending_payment) {
    return (
      <div
        style={{
          background: "#eff6ff",
          border: "1px solid #93c5fd",
          color: "#1e40af",
          padding: "14px 18px",
          borderRadius: 12,
          marginBottom: 20,
          fontSize: 14,
        }}
      >
        ⏳ Your payment is waiting for moderator approval. This usually takes a
        few hours.
      </div>
    );
  }

  if (!is_active) {
    return (
      <div
        style={{
          background: "#fee2e2",
          border: "1px solid #fca5a5",
          color: "#991b1b",
          padding: "14px 18px",
          borderRadius: 12,
          marginBottom: 20,
          fontSize: 14,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
        }}
      >
        <span>
          ⚠ Your plan has expired. Send a MoMo payment to keep receiving buyer
          alerts.
        </span>
        <button
          onClick={() => setShowPay(true)}
          style={{
            background: "#991b1b",
            color: "#fff",
            border: "none",
            borderRadius: 50,
            padding: "8px 18px",
            fontWeight: 700,
            cursor: "pointer",
            whiteSpace: "nowrap",
          }}
        >
          Pay now
        </button>
        {showPay && (
          <PaymentModal
            currentPlan={billing.plan}
            onClose={() => setShowPay(false)}
            onSuccess={loadBilling}
          />
        )}
      </div>
    );
  }

  if (days_remaining != null && days_remaining <= 7) {
    return (
      <div
        style={{
          background: "var(--info-soft)",
          border: "1px solid #fcd34d",
          color: "#92400e",
          padding: "14px 18px",
          borderRadius: 12,
          marginBottom: 20,
          fontSize: 14,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
        }}
      >
        <span>
          ⏰ Your plan ends in <b>{days_remaining} {days_remaining === 1 ? "day" : "days"}</b>. Pay{" "}
          {(billing.monthly_price_rwf || 0).toLocaleString()} RWF to stay visible.
        </span>
        <button
          onClick={() => setShowPay(true)}
          style={{
            background: "var(--accent)",
            color: "#fff",
            border: "none",
            borderRadius: 50,
            padding: "8px 18px",
            fontWeight: 700,
            cursor: "pointer",
            whiteSpace: "nowrap",
          }}
        >
          Pay now
        </button>
        {showPay && (
          <PaymentModal
            currentPlan={billing.plan}
            onClose={() => setShowPay(false)}
            onSuccess={loadBilling}
          />
        )}
      </div>
    );
  }

  return (
    <div
      style={{
        background: "#ecfdf5",
        border: "1px solid #a7f3d0",
        color: "#065f46",
        padding: "10px 16px",
        borderRadius: 12,
        marginBottom: 20,
        fontSize: 13,
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
      }}
    >
      <span>
        ✓ {(billing.plan || "free").toUpperCase()} plan active · {days_remaining} days remaining
      </span>

      {billing.plan === "cancelled" ? (
        <button
          onClick={handleReactivate}
          style={{
            background: "#1a6a3a",
            color: "#fff",
            border: "none",
            borderRadius: 50,
            padding: "6px 14px",
            fontSize: 12,
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          Reactivate plan
        </button>
      ) : (
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button
            onClick={() => setShowPay(true)}
            style={{
              background: "#166534",
              color: "#fff",
              border: "none",
              borderRadius: 50,
              padding: "6px 14px",
              fontSize: 12,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Upgrade / Renew
          </button>
          <button
            onClick={handleCancel}
            style={{
              background: "transparent",
              border: "none",
              color: "#991b1b",
              textDecoration: "underline",
              fontSize: 12,
              cursor: "pointer",
            }}
          >
            Cancel plan
          </button>
        </div>
      )}
      {showPay && (
        <PaymentModal
          currentPlan={billing.plan}
          onClose={() => setShowPay(false)}
          onSuccess={loadBilling}
        />
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────
   VendorStats
   ───────────────────────────────────────────── */
function VendorStats({ vendorName }) {
  const token = localStorage.getItem("baza_token");
  const [stats, setStats] = useState(null);
  const [billingPlan, setBillingPlan] = useState("basic");

  useEffect(() => {
    fetch(`${API_BASE}/vendor/stats/`, {
      headers: { Authorization: `Token ${token}` },
    })
      .then((r) => r.json())
      .then((d) => setStats(d))
      .catch(() => { });

    fetch(`${API_BASE}/vendor/billing/`, {
      headers: { Authorization: `Token ${token}` },
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.plan) setBillingPlan(d.plan);
      })
      .catch(() => { });
  }, []);

  if (!stats) return null;

  const m = stats.this_month;
  const e = stats.eligibility;

  return (
    <div style={{ marginBottom: 20 }}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
          gap: 12,
          marginBottom: 12,
        }}
      >
        <StatCard label="🎯 Buyers this month" value={m.buyer_points} big />
        <StatCard label="📨 Offers sent" value={m.offers_sent} />
        <StatCard label="✅ Offers accepted" value={m.offers_accepted} />
        <StatCard label="🛒 Purchases confirmed" value={m.purchases_reported} />
        <StatCard
          label="⭐ Average rating"
          value={m.rating ? `${m.rating} (${m.rating_count})` : "No ratings yet"}
          big
        />
      </div>

      {/* Pro Plan Weekly Demand Report */}
      {m.demand_report && m.demand_report.length > 0 && billingPlan === "pro" && (
        <div style={{
          background: "#fdf4ff",
          border: "1px solid #f0abfc",
          borderRadius: 12,
          padding: "16px 20px",
          marginBottom: 12,
        }}>
          <p style={{ margin: "0 0 8px", fontWeight: 800, fontSize: 14, color: "#86198f" }}>
            📈 Pro Weekly Demand Report
          </p>
          <p style={{ margin: "0 0 12px", fontSize: 13, color: "#a21caf" }}>
            Here is where people are asking for {vendorName}'s products the most this week:
          </p>
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
            {m.demand_report.map((area, idx) => (
              <div key={idx} style={{ background: "#fff", padding: "8px 12px", borderRadius: 8, border: "1px solid #f5d0fe" }}>
                <span style={{ fontSize: 16, fontWeight: 800, color: "#701a75" }}>{area.count}</span>
                <span style={{ fontSize: 13, color: "#a21caf", marginLeft: 4 }}>asks in {area.area}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {m.estimated_revenue_rwf > 0 && (
        <div
          style={{
            background: "var(--accent-soft)",
            border: "1px solid #6ee7b7",
            borderRadius: 12,
            padding: "16px 20px",
            marginBottom: 12,
          }}
        >
          <p
            style={{
              margin: "0 0 10px",
              fontWeight: 800,
              fontSize: 15,
              color: "#065f46",
            }}
          >
            💰 Your ROI this month
            <span
              style={{
                fontWeight: 400,
                fontSize: 11,
                opacity: 0.7,
                marginLeft: 8,
              }}
            >
              (estimated)
            </span>
          </p>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
              gap: 10,
              fontSize: 14,
              color: "#065f46",
            }}
          >
            <div>
              <span style={{ opacity: 0.7 }}>Est. profit from Bazaa</span>
              <br />
              <strong style={{ fontSize: 20 }}>
                {m.estimated_revenue_rwf.toLocaleString()} RWF
              </strong>
            </div>
            <div>
              <span style={{ opacity: 0.7 }}>Your subscription</span>
              <br />
              <strong style={{ fontSize: 20 }}>
                {m.subscription_cost_rwf.toLocaleString()} RWF
              </strong>
            </div>
            <div>
              <span style={{ opacity: 0.7 }}>Return</span>
              <br />
              <strong style={{ fontSize: 24, color: "#047857" }}>
                {m.roi_multiple}×
              </strong>
            </div>
          </div>
        </div>
      )}

      <div
        style={{
          background: e.is_eligible ? "var(--accent-soft)" : "var(--info-soft)",
          border: `1px solid ${e.is_eligible ? "#a7f3d0" : "#fcd34d"}`,
          color: e.is_eligible ? "#065f46" : "#92400e",
          padding: "12px 16px",
          borderRadius: 12,
          fontSize: 14,
        }}
      >
        {e.is_eligible ? (
          <>
            ✓ You've received <b>{e.current} buyers</b> this month. You qualify
            for the Basic plan — {m.price_comparison}.
          </>
        ) : (
          <>
            🎯 You've received <b>{e.current}</b> of {e.threshold} buyers needed
            this month. <b>{e.remaining_to_unlock}</b> more to unlock Basic.
          </>
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value, big }) {
  return (
    <div
      style={{
        background: "#fff",
        border: "1px solid #eee",
        borderRadius: 12,
        padding: "14px 16px",
      }}
    >
      <p style={{ margin: 0, fontSize: 12, color: "#888" }}>{label}</p>
      <p
        style={{
          margin: "4px 0 0",
          fontSize: big ? 32 : 22,
          fontWeight: 800,
          color: "#1a1a1a",
          lineHeight: 1.1,
        }}
      >
        {value}
      </p>
    </div>
  );
}

/* ─────────────────────────────────────────────
   VendorOffers
   ───────────────────────────────────────────── */
function VendorOffers() {
  const token = localStorage.getItem("baza_token");
  const [offers, setOffers] = useState([]);

  useEffect(() => {
    fetch(`${API_BASE}/vendor/offers/`, {
      headers: { Authorization: `Token ${token}` },
    })
      .then((r) => r.json())
      .then((d) => setOffers(Array.isArray(d) ? d : []))
      .catch(() => { });
  }, []);

  if (offers.length === 0) return null;

  const statusColor = (status) => {
    switch (status) {
      case "Accepted":
        return { bg: "#ecfdf5", border: "#a7f3d0", color: "#065f46", icon: "✓" };
      case "Ignored":
        return { bg: "#f3f4f6", border: "#e5e7eb", color: "#4b5563", icon: "✕" };
      case "Expired":
        return { bg: "var(--info-soft)", border: "var(--line)", color: "var(--info-ink)", icon: "" };
      default:
        return { bg: "#eff6ff", border: "#93c5fd", color: "#1e40af", icon: "⏳" };
    }
  };

  return (
    <div
      style={{
        background: "#fff",
        border: "1px solid #eee",
        borderRadius: 16,
        padding: 20,
        marginBottom: 20,
      }}
    >
      <p style={{ margin: "0 0 12px", fontWeight: 800, fontSize: 15 }}>
        📨 Your recent offers
      </p>
      {offers.map((o) => {
        const s = statusColor(o.status);
        return (
          <div
            key={o.id}
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              gap: 12,
              padding: "10px 0",
              borderTop: "1px solid #f0f0f0",
              fontSize: 13,
            }}
          >
            <div style={{ flex: 1 }}>
              <p style={{ margin: "0 0 4px", fontWeight: 600, color: "#1a1a1a" }}>
                {o.question}
              </p>
              <small style={{ color: "#888" }}>
                📍 {o.area} · {new Date(o.created_at).toLocaleDateString()}
              </small>
            </div>
            <span
              style={{
                background: s.bg,
                border: `1px solid ${s.border}`,
                color: s.color,
                padding: "2px 10px",
                borderRadius: 20,
                fontWeight: 700,
                fontSize: 11,
                whiteSpace: "nowrap",
              }}
            >
              {s.icon} {o.status}
            </span>
          </div>
        );
      })}
    </div>
  );
}