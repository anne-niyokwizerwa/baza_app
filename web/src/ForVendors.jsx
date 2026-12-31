import { useEffect, useState } from "react";
import { API_BASE } from "./config";
import { CheckIcon } from "./Icons";

export default function ForVendors() {
  const token = localStorage.getItem("baza_token");
  const [isLoggedIn, setIsLoggedIn] = useState(Boolean(token));
  const [isVendor, setIsVendor] = useState(false);
  const [currentVendorPlan, setCurrentVendorPlan] = useState(null);

  useEffect(() => {
    if (!token) {
      setIsLoggedIn(false);
      setIsVendor(false);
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
        const hasVendor = Boolean(d.vendor || d.role === "Vendor");
        setIsVendor(hasVendor);
        if (d.vendor && d.vendor.plan) {
          setCurrentVendorPlan(d.vendor.plan.toLowerCase());
        }
      })
      .catch(() => {});
  }, [token]);

  function handlePlanClick(plan) {
    if (!isLoggedIn) {
      window.location.href = `/register?plan=${plan}&intent=vendor`;
      return;
    }

    if (!isVendor) {
      window.location.href = `/vendor-profile?plan=${plan}`;
      return;
    }

    if (currentVendorPlan === plan) {
      return;
    }

    window.location.href = `/vendor-profile?plan=${plan}`;
  }

  return (
    <main className="for-vendors-page">
      {/* HERO */}
      <section className="fv-hero">
        <div className="fv-hero-inner">
          <div>
            <h1>Reach Kigali buyers who already asked for what you sell.</h1>
            <p>
              No cold messaging. Buyers review your quote, accept your offer,
              and open WhatsApp with their question attached. Your dashboard
              tracks every lead Bazaa sends you.
            </p>
          </div>

          <div className="fv-facts-list" aria-label="Vendor highlights">
            <div>
              <p className="fv-fact-val">94%</p>
              <p className="fv-fact-label">Questions include Kigali area</p>
            </div>
            <div>
              <p className="fv-fact-val">1 offer</p>
              <p className="fv-fact-label">Per question, no bidding wars</p>
            </div>
            <div>
              <p className="fv-fact-val">Day 3</p>
              <p className="fv-fact-label">Automatic buyer review check-in</p>
            </div>
            <div>
              <p className="fv-fact-val">MoMo</p>
              <p className="fv-fact-label">Simple monthly RWF billing</p>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="fv-section">
        <h2>How selling on Bazaa works</h2>
        <div className="fv-flow-grid">
          <div className="fv-flow-item">
            <h3>Get local alerts</h3>
            <p>
              See only questions matching your product categories and Kigali
              areas.
            </p>
          </div>
          <div className="fv-flow-item">
            <h3>Send one clear quote</h3>
            <p>
              Reply once with your RWF price, stock note, and catalog item.
            </p>
          </div>
          <div className="fv-flow-item">
            <h3>Buyer accepts to chat</h3>
            <p>
              WhatsApp and direct chat open only when the buyer chooses your
              offer.
            </p>
          </div>
          <div className="fv-flow-item">
            <h3>Build verified trust</h3>
            <p>
              Day-3 follow-ups turn completed sales into public Kigali reviews.
            </p>
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section className="fv-section" style={{ paddingTop: 0 }}>
        <h2>Simple monthly plans in RWF</h2>
        <div className="fv-pricing-grid">
          <PricingCard
            plan="basic"
            name="Basic"
            price="5,000"
            features={[
              "1 category and Kigali area",
              "Up to 10 buyer offers per day",
              "Verified vendor badge",
              "Buyer leads dashboard",
            ]}
            isLoggedIn={isLoggedIn}
            isVendor={isVendor}
            currentVendorPlan={currentVendorPlan}
            onPlanClick={handlePlanClick}
            featured={false}
          />
          <PricingCard
            plan="pro"
            name="Pro"
            price="15,000"
            features={[
              "Up to 3 categories",
              "Up to 40 buyer offers per day",
              "Public shop and product catalog",
              "Eligible for featured placement",
              "Weekly Kigali demand report",
            ]}
            isLoggedIn={isLoggedIn}
            isVendor={isVendor}
            currentVendorPlan={currentVendorPlan}
            onPlanClick={handlePlanClick}
            featured={true}
          />
        </div>
        <p
          style={{
            fontSize: "var(--text-sm)",
            color: "var(--text-muted)",
            marginTop: "var(--s-4)",
          }}
        >
          First month free, payable by MTN MoMo. Three confirmed buyer reports
          suspend a vendor account.
        </p>
      </section>

      {/* FOOTER */}
      <footer className="baza-footer">
        <div className="footer-grid">
          <div>
            <p className="footer-brand-name">Bazaa for vendors</p>
            <p className="footer-brand-desc">
              Direct Kigali buyer demand with transparent RWF pricing and zero
              cold spam.
            </p>
          </div>

          <div>
            <p className="footer-col-title">Navigation</p>
            <ul className="footer-col-links">
              <li>
                <a href="/">Back to questions</a>
              </li>
              <li>
                <a href="/prices">Price library</a>
              </li>
              <li>
                <a href="/vendors">Verified vendors</a>
              </li>
            </ul>
          </div>

          <div>
            <p className="footer-col-title">Partnerships</p>
            <ul className="footer-col-links">
              <li>
                <a href="mailto:partners@bazaa.tech">partners@bazaa.tech</a>
              </li>
              <li>
                <a href="mailto:contact@bazaa.tech">contact@bazaa.tech</a>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Bazaa Kigali</span>
          <span>Cancel any time. No card required.</span>
        </div>
      </footer>
    </main>
  );
}

function getCardButton(plan, isLoggedIn, isVendor, currentVendorPlan) {
  if (!isLoggedIn) return { text: "Start free month", disabled: false };
  if (!isVendor) return { text: "Activate vendor profile", disabled: false };

  if (currentVendorPlan === plan) {
    return { text: "Current plan", disabled: true };
  }

  const planRank = { basic: 1, pro: 2 };
  const current = planRank[currentVendorPlan] || 0;
  const target = planRank[plan] || 0;

  if (target > current) {
    return {
      text: `Upgrade to ${plan === "pro" ? "Pro" : "Basic"}`,
      disabled: false,
    };
  }
  return {
    text: `Switch to ${plan === "basic" ? "Basic" : "Pro"}`,
    disabled: false,
  };
}

function PricingCard({
  plan,
  name,
  price,
  features,
  isLoggedIn,
  isVendor,
  currentVendorPlan,
  onPlanClick,
  featured,
}) {
  const { text: buttonText, disabled: isDisabled } = getCardButton(
    plan,
    isLoggedIn,
    isVendor,
    currentVendorPlan
  );

  return (
    <div className={`fv-plan-card ${featured ? "featured" : ""}`}>
      <div>
        <h3 style={{ fontSize: "var(--text-xl)", margin: 0 }}>{name}</h3>
        <p className="fv-plan-price">
          {price} <span className="fv-plan-unit">RWF / month</span>
        </p>
        <ul className="fv-plan-features">
          {features.map((f) => (
            <li key={f}>
              <CheckIcon size={16} />
              <span>{f}</span>
            </li>
          ))}
        </ul>
      </div>

      <button
        type="button"
        onClick={() => onPlanClick(plan)}
        disabled={isDisabled}
        className={`fv-plan-btn ${featured ? "" : "fv-plan-btn-outline"}`}
      >
        {buttonText}
      </button>
    </div>
  );
}
