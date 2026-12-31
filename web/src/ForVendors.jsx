import { useEffect, useState } from "react";
import { API_BASE } from "./config";

/* ─────────────────────────────────────────────
   ForVendors – public landing page
   Route: /for-vendors
   ───────────────────────────────────────────── */
export default function ForVendors() {
  const token = localStorage.getItem("baza_token");
  const [isLoggedIn, setIsLoggedIn] = useState(Boolean(token));
  const [username, setUsername] = useState("");
  const [isVendor, setIsVendor] = useState(false);
  const [currentVendorPlan, setCurrentVendorPlan] = useState(null);

  /* Check user status and pull profile info on mount */
  useEffect(() => {
    if (!token) {
      setIsLoggedIn(false);
      setIsVendor(false);
      setUsername("");
      return;
    }

    setIsLoggedIn(true);

    fetch(`${API_BASE}/profile/`, {
      headers: { Authorization: `Token ${token}` },
    })
      .then((r) => {
        if (!r.ok) throw new Error("Failed to fetch profile");
        return r.json();
      })
      .then((d) => {
        setUsername(d.username || "");
        // Check vendor status based on data.vendor or role === 'Vendor'
        const hasVendor = Boolean(d.vendor || d.role === "Vendor");
        setIsVendor(hasVendor);
        // Extract current plan from vendor profile
        if (d.vendor && d.vendor.plan) {
          setCurrentVendorPlan(d.vendor.plan.toLowerCase());
        }
      })
      .catch(() => {
        // Fallback: still logged in with token
      });
  }, [token]);

  /* Handle clicking on a plan button */
  function handlePlanClick(plan) {
    if (!isLoggedIn) {
      // Not logged in -> go to register with intent
      window.location.href = `/register?plan=${plan}&intent=vendor`;
      return;
    }

    if (!isVendor) {
      // Logged in & NOT isVendor -> go to vendor profile to activate
      window.location.href = `/vendor-profile?plan=${plan}`;
      return;
    }

    // Logged in & IS vendor
    if (currentVendorPlan === plan) {
      // Already on this plan – do nothing (button is disabled)
      return;
    }

    // Upgrade or downgrade -> navigate to vendor profile with new plan
    window.location.href = `/vendor-profile?plan=${plan}`;
  }

  return (
    <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", minHeight: "100vh", background: "#faf6f0" }}>

      {/* ── HERO ── */}
      <section style={{ textAlign: "center", padding: "54px 20px 36px" }}>
        <h1 style={{
          fontSize: "clamp(1.65rem, 3.2vw, 2.25rem)",
          fontWeight: 800,
          lineHeight: 1.25,
          letterSpacing: "-0.02em",
          color: "#111827",
          margin: "0 auto 14px",
          maxWidth: 580,
        }}>
          Reach people who already asked for what you sell.
        </h1>
        <p style={{
          fontSize: 15,
          color: "#4b5563",
          lineHeight: 1.65,
          maxWidth: 520,
          margin: "0 auto",
        }}>
          No cold messaging. Buyers accept your offer, then chat on WhatsApp. Your dashboard shows exactly how many buyers Bazaa sent you.
        </p>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section style={{ padding: "0 24px 64px", maxWidth: 960, margin: "0 auto" }}>
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: 20,
          alignItems: "stretch",
        }}>
          {[
            { num: 1, title: "Get alerted", body: "Only for questions in your categories and areas." },
            { num: 2, title: "Offer to chat", body: "One offer per question: message, price, photo." },
            { num: 3, title: "Asker accepts", body: "WhatsApp opens with the question linked." },
            { num: 4, title: "Get rated", body: "Day 3 follow-up builds your reputation." },
          ].map(({ num, title, body }) => (
            <div key={num} style={{
              background: "#fff", borderRadius: 16, padding: "28px 24px",
              boxShadow: "0 2px 12px rgba(0,0,0,.06)",
              display: "flex", flexDirection: "column",
              justifyContent: "flex-start",
            }}>
              <span style={{ fontSize: 28, fontWeight: 900, color: "#d97706" }}>{num}</span>
              <p style={{ fontWeight: 800, fontSize: 16, color: "#1a1a1a", margin: "10px 0 8px" }}>{title}</p>
              <p style={{ fontSize: 14, color: "#666", margin: 0, lineHeight: 1.6 }}>{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── PRICING ── */}
      <section style={{ padding: "0 24px 80px", maxWidth: 800, margin: "0 auto" }}>
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
          gap: 24,
          alignItems: "stretch",
        }}>
          <PricingCard
            plan="basic"
            name="Basic"
            price="5,000"
            features={[
              "1 category & area",
              "Up to 10 offers a day",
              "Vendor badge",
              "Buyers dashboard",
            ]}
            isLoggedIn={isLoggedIn}
            isVendor={isVendor}
            currentVendorPlan={currentVendorPlan}
            onPlanClick={handlePlanClick}
            dark={false}
          />
          <PricingCard
            plan="pro"
            name="Pro"
            price="15,000"
            features={[
              "3 categories",
              "Up to 40 offers a day",
              "Shop page",
              "Featured slot eligible",
              "Weekly demand report",
            ]}
            isLoggedIn={isLoggedIn}
            isVendor={isVendor}
            currentVendorPlan={currentVendorPlan}
            onPlanClick={handlePlanClick}
            dark={true}
          />
        </div>
        <p style={{ textAlign: "center", fontSize: 13, color: "#888", marginTop: 28 }}>
          Pay by MoMo. Three confirmed reports suspend a vendor.
        </p>
      </section>

      {/* ── TRUST STRIP ── */}
      <section style={{
        background: "#1a3a2a", color: "#d4edda",
        padding: "56px 24px", textAlign: "center",
      }}>
        <h2 style={{ fontWeight: 900, fontSize: "1.8rem", color: "#fff", marginBottom: 12 }}>
          Why vendors love Bazaa
        </h2>
        <div style={{
          display: "flex", flexWrap: "wrap", justifyContent: "center",
          gap: "40px 60px", marginTop: 32,
        }}>
          {[
            { stat: "94%", label: "Questions include location" },
            { stat: "1 offer", label: "Per question — no bidding wars" },
            { stat: "Day 3", label: "Automatic review request" },
            { stat: "MoMo", label: "Easy monthly payment" },
          ].map(({ stat, label }) => (
            <div key={stat}>
              <p style={{ fontSize: 32, fontWeight: 900, color: "#e8f5e9", margin: 0 }}>{stat}</p>
              <p style={{ fontSize: 13, color: "#a5d6a7", marginTop: 4 }}>{label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── BOTTOM CTA ── */}
      <section style={{ padding: "72px 24px", textAlign: "center", background: "#faf6f0" }}>
        <h2 style={{ fontWeight: 900, fontSize: "2rem", color: "#1a1a1a", marginBottom: 12 }}>
          Ready to reach warm buyers?
        </h2>
        <p style={{ color: "#666", fontSize: 16, marginBottom: 36 }}>
          First month free. No card needed. Cancel any time.
        </p>
        <div style={{ display: "flex", gap: 16, justifyContent: "center", flexWrap: "wrap" }}>
          <BottomCTA
            plan="basic"
            label="Basic"
            isLoggedIn={isLoggedIn}
            isVendor={isVendor}
            currentVendorPlan={currentVendorPlan}
            onPlanClick={handlePlanClick}
            bgDefault="#d97706"
            bgHover="#b45309"
            notLoggedInText="Start with Basic — free"
          />
          <BottomCTA
            plan="pro"
            label="Pro"
            isLoggedIn={isLoggedIn}
            isVendor={isVendor}
            currentVendorPlan={currentVendorPlan}
            onPlanClick={handlePlanClick}
            bgDefault="#1a3a2a"
            bgHover="#0f2218"
            notLoggedInText="Go Pro — free first month"
          />
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer style={{
        borderTop: "1px solid #e0d8cc", padding: "32px 24px",
        textAlign: "center", fontSize: 14, color: "#666",
        background: "#faf6f0",
      }}>
        <div style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          gap: 16,
          flexWrap: "wrap",
          marginBottom: 12,
        }}>
          <a href="/" style={{ color: "#1a6a3a", textDecoration: "none", fontWeight: 600 }}>
            Back to questions
          </a>
          <span style={{ color: "#ccc" }}>·</span>
          <a href="/prices" style={{ color: "#1a6a3a", textDecoration: "none", fontWeight: 600 }}>
            Price Library
          </a>
          <span style={{ color: "#ccc" }}>·</span>
          <a href="/vendors" style={{ color: "#1a6a3a", textDecoration: "none", fontWeight: 600 }}>
            Verified Vendors
          </a>
          <span style={{ color: "#ccc" }}>·</span>
          <a href="mailto:partners@bazaa.tech" style={{ color: "#1a6a3a", textDecoration: "none", fontWeight: 600 }}>
            Partner with us: partners@bazaa.tech
          </a>
        </div>
        <p style={{ margin: 0, fontSize: 13, color: "#888" }}>
          {new Date().getFullYear()} Bazaa · Kigali
        </p>
      </footer>
    </div>
  );
}

/* ─────────────────────────────────────────────
   Helper: compute button text & disabled state
   ───────────────────────────────────────────── */
function getCardButton(plan, isLoggedIn, isVendor, currentVendorPlan) {
  if (!isLoggedIn) return { text: "Start free month", disabled: false };
  if (!isVendor)   return { text: "Activate Profile", disabled: false };

  // Vendor: compare plans
  if (currentVendorPlan === plan) {
    return { text: "✓ Current Plan", disabled: true };
  }

  const planRank = { basic: 1, pro: 2 };
  const current = planRank[currentVendorPlan] || 0;
  const target  = planRank[plan] || 0;

  if (target > current) {
    return { text: `Upgrade to ${plan === "pro" ? "Pro" : "Basic"}`, disabled: false };
  }
  return { text: `Downgrade to ${plan === "basic" ? "Basic" : "Pro"}`, disabled: false };
}

/* ─────────────────────────────────────────────
   PricingCard sub-component
   ───────────────────────────────────────────── */
function PricingCard({ plan, name, price, features, isLoggedIn, isVendor, currentVendorPlan, onPlanClick, dark }) {
  const [hover, setHover] = useState(false);
  const { text: buttonText, disabled: isDisabled } = getCardButton(plan, isLoggedIn, isVendor, currentVendorPlan);

  return (
    <div
      style={{
        background: dark ? "#1a5c3a" : "#fff",
        borderRadius: 20,
        padding: "36px 32px 32px",
        boxShadow: hover
          ? "0 12px 36px rgba(0,0,0,.18)"
          : "0 4px 16px rgba(0,0,0,.08)",
        transition: "box-shadow .2s, transform .2s",
        transform: hover ? "translateY(-4px)" : "translateY(0)",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <div>
        <p style={{ fontWeight: 900, fontSize: 22, color: dark ? "#fff" : "#1a1a1a", margin: "0 0 8px" }}>{name}</p>
        <p style={{ margin: "0 0 24px" }}>
          <span style={{ fontWeight: 900, fontSize: 40, color: dark ? "#fff" : "#1a1a1a" }}>{price}</span>
          <span style={{ fontSize: 15, color: dark ? "#a5d6a7" : "#888" }}> RWF / month</span>
        </p>
        <ul style={{ listStyle: "none", padding: 0, margin: "0 0 32px", display: "flex", flexDirection: "column", gap: 10 }}>
          {features.map((f) => (
            <li key={f} style={{ fontSize: 15, color: dark ? "#d4edda" : "#333", display: "flex", gap: 8, alignItems: "flex-start" }}>
              <span style={{ color: dark ? "#86efac" : "#16a34a", fontWeight: 700 }}>✓</span>
              {f}
            </li>
          ))}
        </ul>
      </div>
      <button
        type="button"
        onClick={() => onPlanClick(plan)}
        disabled={isDisabled}
        style={{
          width: "100%",
          background: isDisabled ? "#d1d5db" : "#d97706",
          color: isDisabled ? "#6b7280" : "#fff",
          border: "none", borderRadius: 50, padding: "16px 0",
          fontWeight: 800, fontSize: 16,
          cursor: isDisabled ? "not-allowed" : "pointer",
          transition: "background .15s",
        }}
        onMouseEnter={e => { if (!isDisabled) e.currentTarget.style.background = "#b45309"; }}
        onMouseLeave={e => { if (!isDisabled) e.currentTarget.style.background = "#d97706"; }}
      >
        {buttonText}
      </button>
    </div>
  );
}

/* ─────────────────────────────────────────────
   BottomCTA sub-component (bottom section buttons)
   ───────────────────────────────────────────── */
function BottomCTA({ plan, label, isLoggedIn, isVendor, currentVendorPlan, onPlanClick, bgDefault, bgHover, notLoggedInText }) {
  const { text, disabled: isDisabled } = getCardButton(plan, isLoggedIn, isVendor, currentVendorPlan);
  const displayText = !isLoggedIn ? notLoggedInText : text;

  return (
    <button
      type="button"
      onClick={() => onPlanClick(plan)}
      disabled={isDisabled}
      style={{
        background: isDisabled ? "#d1d5db" : bgDefault,
        color: isDisabled ? "#6b7280" : "#fff",
        border: "none",
        borderRadius: 50, padding: "16px 40px",
        fontWeight: 800, fontSize: 16,
        cursor: isDisabled ? "not-allowed" : "pointer",
        transition: "background .15s",
      }}
      onMouseEnter={e => { if (!isDisabled) e.currentTarget.style.background = bgHover; }}
      onMouseLeave={e => { if (!isDisabled) e.currentTarget.style.background = bgDefault; }}
    >
      {displayText}
    </button>
  );
}