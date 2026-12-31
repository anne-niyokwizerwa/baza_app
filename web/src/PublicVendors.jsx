import { useEffect, useState } from "react";
import { API_BASE } from "./config";
import {
  SearchIcon,
  CloseIcon,
  PinIcon,
  TagIcon,
  ShieldCheckIcon,
  StarIcon,
  PhoneIcon,
  ChatIcon,
  ArrowLeftIcon,
} from "./Icons";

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

  const waUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(
    messageText
  )}`;

  return (
    <a
      href={waUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="baza-whatsapp-btn"
      style={style}
    >
      <ChatIcon size={16} />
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

        if (!active) return;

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
        <div className="empty-state-panel">
          <p>Loading verified Kigali vendors…</p>
        </div>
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
          <ArrowLeftIcon size={16} />
          <span>Browse verified vendors</span>
        </a>
      </main>
    );
  }

  if (vendorId && vendor) {
    const waNumber = formatRwandaWhatsAppNumber(vendor.phone);

    return (
      <main className="public-vendors-page">
        <article className="public-vendor-profile">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "var(--s-3)",
            }}
          >
            <a href="/vendors" className="public-vendors-back">
              <ArrowLeftIcon size={16} />
              <span>All verified vendors</span>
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
              <p className="public-vendor-category-note">{vendor.category}</p>
              <h1>{vendor.business_name}</h1>
            </div>
            <span className="public-vendor-badge">
              <ShieldCheckIcon size={14} />
              <span>Verified vendor</span>
            </span>
          </div>

          <p className="public-vendor-description">
            {vendor.description || "No business description provided."}
          </p>

          <p className="public-vendor-rating">
            <StarIcon size={15} filled={vendor.average_rating != null} />
            <span>
              {vendor.average_rating == null
                ? "No ratings yet"
                : `${vendor.average_rating}/5 from ${vendor.rating_count} ratings`}
            </span>
          </p>

          <dl className="public-vendor-details">
            <div>
              <dt>Location</dt>
              <dd>
                <PinIcon size={15} />
                <span>{vendor.location}</span>
              </dd>
            </div>
            <div>
              <dt>Phone and WhatsApp</dt>
              <dd>
                <PhoneIcon size={15} />
                <span className="tabular-nums">
                  {vendor.phone || "Not provided"}
                </span>
              </dd>
            </div>
            <div>
              <dt>Services and products</dt>
              <dd>{vendor.services || "Not provided"}</dd>
            </div>
          </dl>

          {waNumber && (
            <div className="public-vendor-cta-bar">
              <div>
                <strong style={{ display: "block", fontSize: "var(--text-base)" }}>
                  Need stock or price confirmation?
                </strong>
                <span
                  style={{
                    color: "var(--text-muted)",
                    fontSize: "var(--text-sm)",
                  }}
                >
                  Message {vendor.business_name} directly on WhatsApp.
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
              <h2>Products and price catalog</h2>
              <div className="public-catalog-grid">
                {vendor.products.map((item) => (
                  <div className="public-catalog-card" key={item.id}>
                    <div>
                      <div className="public-catalog-card-header">
                        <h3>{item.name}</h3>
                        {item.price_rwf != null && (
                          <span className="product-price-tag">
                            {Number(item.price_rwf).toLocaleString()} RWF
                          </span>
                        )}
                      </div>
                      {item.description && (
                        <p
                          style={{
                            margin: 0,
                            fontSize: "var(--text-sm)",
                            color: "var(--text-muted)",
                          }}
                        >
                          {item.description}
                        </p>
                      )}
                    </div>

                    {waNumber && (
                      <WhatsAppButton
                        phone={vendor.phone}
                        businessName={vendor.business_name}
                        productName={item.name}
                        style={{ width: "100%" }}
                      />
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {vendor.reviews?.length > 0 && (
            <section className="public-vendor-reviews">
              <h2>Customer reviews</h2>
              {vendor.reviews.map((review, index) => (
                <blockquote
                  className="public-vendor-review"
                  key={`${review.created_at}-${index}`}
                >
                  <p>“{review.review}”</p>
                  <footer>
                    Rated {review.rating}/5 on{" "}
                    {new Date(review.created_at).toLocaleDateString()}
                  </footer>
                </blockquote>
              ))}
            </section>
          )}
        </article>
      </main>
    );
  }

  const filteredVendors = vendors.filter((v) => {
    const matchesSearch =
      !search ||
      v.business_name.toLowerCase().includes(search.toLowerCase()) ||
      (v.location && v.location.toLowerCase().includes(search.toLowerCase())) ||
      (v.category && v.category.toLowerCase().includes(search.toLowerCase()));

    const matchesCategory = !categoryFilter || v.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const categories = Array.from(
    new Set(vendors.map((v) => v.category).filter(Boolean))
  );

  return (
    <main className="public-vendors-page">
      <header className="public-vendors-header">
        <h1>Verified Kigali vendors</h1>
        <p>
          Browse local shops, technicians, and merchants checked and verified by
          Bazaa across Kigali.
        </p>
      </header>

      <div className="vendors-toolbar">
        <div className="vendors-search-wrap">
          <label htmlFor="vendor-search" className="sr-only">
            Search verified vendors
          </label>
          <span className="home-search-icon">
            <SearchIcon size={17} />
          </span>
          <input
            id="vendor-search"
            type="search"
            placeholder="Search by vendor name, area (e.g. Kimironko), or service"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button
              type="button"
              className="home-search-clear"
              aria-label="Clear vendor search"
              onClick={() => setSearch("")}
            >
              <CloseIcon size={15} />
            </button>
          )}
        </div>

        {categories.length > 0 && (
          <>
            <label htmlFor="vendor-category-filter" className="sr-only">
              Filter by category
            </label>
            <select
              id="vendor-category-filter"
              className="vendors-category-select"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="">All categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </>
        )}
      </div>

      {vendors.length === 0 ? (
        <p className="public-vendors-empty">
          No verified vendors are listed yet.
        </p>
      ) : filteredVendors.length === 0 ? (
        <p className="public-vendors-empty">
          No vendors found matching “{search}”.
        </p>
      ) : (
        <div className="public-vendors-list">
          {filteredVendors.map((item) => {
            const waNumber = formatRwandaWhatsAppNumber(item.phone);

            return (
              <article className="public-vendor-item" key={item.id}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: "var(--s-3)",
                  }}
                >
                  <div>
                    <h2>{item.business_name}</h2>
                    <div className="public-vendor-meta">
                      <span className="card-meta-item">
                        <TagIcon size={14} />
                        <span>{item.category}</span>
                      </span>
                      <span className="card-meta-item">
                        <PinIcon size={14} />
                        <span>{item.location}</span>
                      </span>
                    </div>
                  </div>
                  <span className="public-vendor-badge">
                    <ShieldCheckIcon size={13} />
                    <span>Verified</span>
                  </span>
                </div>

                <p className="public-vendor-rating">
                  <StarIcon size={14} filled={item.average_rating != null} />
                  <span>
                    {item.average_rating == null
                      ? "No ratings yet"
                      : `${item.average_rating}/5 (${item.rating_count} ratings)`}
                  </span>
                </p>

                <div className="public-vendor-actions">
                  <a href={`/vendors/${item.id}`} className="vendor-store-link">
                    View store & catalog
                  </a>

                  {waNumber && (
                    <WhatsAppButton
                      phone={item.phone}
                      businessName={item.business_name}
                      style={{ flex: 1 }}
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
