import { useEffect, useState } from "react";
import { API_BASE } from "./config";

function PublicVendors({ vendorId }) {
  const [vendors, setVendors] = useState([]);
  const [vendor, setVendor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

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
          setMessage("Could not connect to the Baza server.");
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
    return (
      <main className="public-vendors-page">
        <article className="public-vendor-profile">
          <a href="/vendors" className="public-vendors-back">
            ← Verified vendors
          </a>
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
              <dd>{vendor.location}</dd>
            </div>
            <div>
              <dt>Phone</dt>
              <dd>{vendor.phone}</dd>
            </div>
            <div>
              <dt>Services and products</dt>
              <dd>{vendor.services || "Not provided"}</dd>
            </div>
          </dl>
          {vendor.products?.length > 0 && (
            <section className="public-vendor-catalog">
              <h2>Available Products & Price Catalog</h2>
              <div className="public-catalog-grid">
                {vendor.products.map((item) => (
                  <div className="public-catalog-card" key={item.id}>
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

  return (
    <main className="public-vendors-page">
      <header className="public-vendors-header">
        <div>
          <p className="public-vendor-category">Baza directory</p>
          <h1>Verified Vendors</h1>
        </div>
        <p>Businesses reviewed by Baza moderators.</p>
      </header>
      {vendors.length === 0 ? (
        <p className="public-vendors-empty">
          No verified vendors are listed yet.
        </p>
      ) : (
        <div className="public-vendors-list">
          {vendors.map((item) => (
            <article className="public-vendor-item" key={item.id}>
              <div>
                <h2>{item.business_name}</h2>
                <p>{item.category} · {item.location}</p>
                <p className="public-vendor-rating">
                  {item.average_rating == null
                    ? "No ratings yet"
                    : `★ ${item.average_rating}/5 · ${item.rating_count} ratings`}
                </p>
              </div>
              <span className="public-vendor-badge">
                ✓ Verified Vendor
              </span>
              <a href={`/vendors/${item.id}`}>
                View profile
              </a>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}

export default PublicVendors;
