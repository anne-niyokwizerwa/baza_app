import { useEffect, useState } from "react";
import { API_BASE } from "./config";

function formatRwandaWhatsAppNumber(rawPhone) {
  if (!rawPhone) return "";
  const cleaned = rawPhone.replace(/\D/g, "");
  if (!cleaned) return "";

  if (cleaned.startsWith("0")) {
    return `250${cleaned.slice(1)}`;
  }
  if (cleaned.startsWith("7")) {
    return `250${cleaned}`;
  }
  if (cleaned.startsWith("250")) {
    return cleaned;
  }
  return cleaned;
}

function WhatsAppButton({ phone, businessName, productName, style }) {
  const waNumber = formatRwandaWhatsAppNumber(phone);
  if (!waNumber) return null;

  const messageText = productName
    ? `Hello ${businessName}, I found your ${productName} on Bazaa Rwanda. Is it still available?`
    : `Hello ${businessName}, I found your store on Bazaa Rwanda and would like to inquire about your products/services.`;

  const waUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(messageText)}`;

  return (
    <a
      href={waUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="baza-whatsapp-btn"
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        background: "#25D366",
        color: "#ffffff",
        padding: "10px 18px",
        borderRadius: 12,
        fontWeight: 700,
        fontSize: "14px",
        textDecoration: "none",
        boxShadow: "0 4px 12px rgba(37, 211, 102, 0.28)",
        transition: "all 0.15s ease",
        ...style,
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = "#1ebd58";
        e.currentTarget.style.transform = "translateY(-1px)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = "#25D366";
        e.currentTarget.style.transform = "translateY(0)";
      }}
    >
      <span style={{ fontSize: 16 }}>💬</span>
      <span>Chat on WhatsApp</span>
    </a>
  );
}

function PublicVendors({ vendorId }) {
  const [vendors, setVendors] = useState([]);
  const [vendor, setVendor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");

  useEffect(() => {
    let active = true;
    const endpoint = vendorId
      ? `${API_BASE}/vendors/${vendorId}/`
      : `${API_BASE}/vendors/`;

    const loadVendors = async () => {
      try {
        const response = await fetch(endpoint);
        const data = await response.json();

        if (!active) {
          return;
        }

        if (response.ok) {
          if (vendorId) {
            setVendor(data);
          } else {
            setVendors(Array.isArray(data) ? data : []);
          }
        } else {
          setMessage(data.error || "Could not load this vendor.");
        }
      } catch {
        if (active) {
          setMessage("Could not connect to the Bazaa server.");
        }
      }

      if (active) {
        setLoading(false);
      }
    };

    loadVendors();

    return () => {
      active = false;
    };
  }, [vendorId]);

  if (loading) {
    return (
      <main className="public-vendors-page">
        <p>Loading verified vendors...</p>
      </main>
    );
  }

  if (message) {
    return (
      <main className="public-vendors-page">
        <p className="public-vendors-message" role="alert">
          {message}
        </p>
        <a href="/vendors" className="public-vendors-back">
          Browse verified vendors
        </a>
      </main>
    );
  }

  if (vendorId && vendor) {
    const waNumber = formatRwandaWhatsAppNumber(vendor.phone);

    return (
      <main className="public-vendors-page">
        <article className="public-vendor-profile">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 10 }}>
            <a href="/vendors" className="public-vendors-back" style={{ margin: 0 }}>
              ← All Verified Vendors
            </a>
            {waNumber && (
              <WhatsAppButton
                phone={vendor.phone}
                businessName={vendor.business_name}
              />
            )}
          </div>

          <div className="public-vendor-heading">
            <div>
              <p className="public-vendor-category">{vendor.category}</p>
              <h1>{vendor.business_name}</h1>
            </div>
            <span className="public-vendor-badge">
              ✓ Verified Vendor
            </span>
          </div>
          <p className="public-vendor-description">
            {vendor.description || "No business description provided."}
          </p>
          <p className="public-vendor-rating">
            {vendor.average_rating == null
              ? "No ratings yet"
              : `★ ${vendor.average_rating}/5 · ${vendor.rating_count} ratings`}
          </p>

          <dl className="public-vendor-details">
            <div>
              <dt>Location</dt>
              <dd>📍 {vendor.location}</dd>
            </div>
            <div>
              <dt>Phone / WhatsApp</dt>
              <dd>
                📞 {vendor.phone || "Not provided"}
                {waNumber && (
                  <span style={{ marginLeft: 8, color: "#16a34a", fontSize: "0.85rem", fontWeight: 700 }}>
                    (WhatsApp Available)
                  </span>
                )}
              </dd>
            </div>
            <div>
              <dt>Services and products</dt>
              <dd>{vendor.services || "Not provided"}</dd>
            </div>
          </dl>

          {/* Quick Action Bar */}
          {waNumber && (
            <div
              style={{
                marginTop: 20,
                marginBottom: 28,
                padding: "16px 20px",
                background: "#f0fdf4",
                border: "1px solid #bbf7d0",
                borderRadius: 14,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 14,
              }}
            >
              <div>
                <strong style={{ color: "#166534", fontSize: "15px", display: "block" }}>
                  Need something right away?
                </strong>
                <span style={{ color: "#475569", fontSize: "13px" }}>
                  Connect with {vendor.business_name} directly on WhatsApp for live stock and bargaining.
                </span>
              </div>
              <WhatsAppButton
                phone={vendor.phone}
                businessName={vendor.business_name}
              />
            </div>
          )}

          {vendor.products?.length > 0 && (
            <section className="public-vendor-catalog">
              <h2>Available Products & Price Catalog</h2>
              <div className="public-catalog-grid">
                {vendor.products.map((item) => (
                  <div className="public-catalog-card" key={item.id} style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                    <div>
                      <div className="public-catalog-card-header">
                        <h3>{item.name}</h3>
                        {item.price_rwf != null && (
                          <span className="product-price-tag">
                            {Number(item.price_rwf).toLocaleString()} RWF
                          </span>
                        )}
                      </div>
                      {item.description && <p>{item.description}</p>}
                    </div>

                    {waNumber && (
                      <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px solid #f1f5f9" }}>
                        <WhatsAppButton
                          phone={vendor.phone}
                          businessName={vendor.business_name}
                          productName={item.name}
                          style={{
                            width: "100%",
                            padding: "8px 12px",
                            fontSize: "13px",
                          }}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {vendor.reviews?.length > 0 && (
            <section className="public-vendor-reviews">
              <h2>Customer Reviews</h2>
              {vendor.reviews.map((review, index) => (
                <blockquote
                  className="public-vendor-review"
                  key={`${review.created_at}-${index}`}
                >
                  <p>{review.review}</p>
                  <footer>
                    {review.rating}/5 · {new Date(review.created_at).toLocaleDateString()}
                  </footer>
                </blockquote>
              ))}
            </section>
          )}
        </article>
      </main>
    );
  }

  // Filter vendors list
  const filteredVendors = vendors.filter((v) => {
    const matchesSearch =
      !search ||
      v.business_name.toLowerCase().includes(search.toLowerCase()) ||
      (v.location && v.location.toLowerCase().includes(search.toLowerCase())) ||
      (v.category && v.category.toLowerCase().includes(search.toLowerCase()));

    const matchesCategory = !categoryFilter || v.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const categories = Array.from(new Set(vendors.map((v) => v.category).filter(Boolean)));

  return (
    <main className="public-vendors-page">
      <header className="public-vendors-header">
        <div>
          <p className="public-vendor-category">Bazaa Directory</p>
          <h1>Verified Kigali Vendors</h1>
        </div>
        <p>Browse authentic local shops, technicians, and merchants verified by Bazaa.</p>
      </header>

      {/* Search and Filters */}
      <div
        style={{
          width: "100%",
          maxWidth: 900,
          margin: "0 auto 28px auto",
          display: "flex",
          gap: 12,
          flexWrap: "wrap",
          alignItems: "center",
        }}
      >
        <div
          style={{
            flex: "1 1 280px",
            display: "flex",
            alignItems: "center",
            background: "#fff",
            borderRadius: 12,
            padding: "0 14px",
            border: "1px solid #e2e8f0",
            boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
          }}
        >
          <span style={{ fontSize: 16, color: "#94a3b8", marginRight: 8 }}>🔍</span>
          <input
            type="text"
            placeholder="Search by vendor name, neighborhood (e.g. Kimironko), or service..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: "100%",
              padding: "13px 0",
              border: "none",
              outline: "none",
              fontSize: "14px",
              fontFamily: "inherit",
              background: "transparent",
              color: "#1e293b",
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
                padding: "4px 8px",
                fontSize: 14,
              }}
            >
              ✕
            </button>
          )}
        </div>

        {categories.length > 0 && (
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            style={{
              padding: "13px 16px",
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              fontSize: "14px",
              fontFamily: "inherit",
              background: "#fff",
              color: "#334155",
              outline: "none",
              cursor: "pointer",
              boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
            }}
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        )}
      </div>

      {vendors.length === 0 ? (
        <p className="public-vendors-empty">
          No verified vendors are listed yet.
        </p>
      ) : filteredVendors.length === 0 ? (
        <p className="public-vendors-empty">
          No vendors found matching "{search}".
        </p>
      ) : (
        <div className="public-vendors-list">
          {filteredVendors.map((item) => {
            const waNumber = formatRwandaWhatsAppNumber(item.phone);

            return (
              <article className="public-vendor-item" key={item.id} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
                  <div>
                    <h2 style={{ margin: "0 0 4px" }}>{item.business_name}</h2>
                    <p style={{ margin: "0 0 6px", color: "#64748b", fontSize: "14px" }}>
                      🏷️ {item.category} · 📍 {item.location}
                    </p>
                    <p className="public-vendor-rating" style={{ margin: 0 }}>
                      {item.average_rating == null
                        ? "No ratings yet"
                        : `★ ${item.average_rating}/5 · ${item.rating_count} ratings`}
                    </p>
                  </div>
                  <span className="public-vendor-badge" style={{ whiteSpace: "nowrap" }}>
                    ✓ Verified Vendor
                  </span>
                </div>

                <div style={{ display: "flex", gap: 10, marginTop: "auto", flexWrap: "wrap", alignItems: "center" }}>
                  <a
                    href={`/vendors/${item.id}`}
                    style={{
                      flex: 1,
                      textAlign: "center",
                      padding: "9px 14px",
                      borderRadius: 10,
                      border: "1px solid #cbd5e1",
                      color: "#1e293b",
                      textDecoration: "none",
                      fontWeight: 600,
                      fontSize: "13px",
                    }}
                  >
                    View Store & Products
                  </a>

                  {waNumber && (
                    <WhatsAppButton
                      phone={item.phone}
                      businessName={item.business_name}
                      style={{
                        flex: 1,
                        padding: "9px 14px",
                        fontSize: "13px",
                      }}
                    />
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}

export default PublicVendors;
