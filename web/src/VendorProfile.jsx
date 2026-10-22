import { useEffect, useState } from "react";

// Read the plan from the URL ONCE before defining the component
const queryParams = new URLSearchParams(window.location.search);
const selectedPlan = queryParams.get("plan") || "basic";

const emptyVendor = {
  username: "",
  email: "",
  business_name: "",
  description: "",
  phone: "",
  location: "",
  category: "Other",
  services: "",
  plan: selectedPlan, // Auto-select the plan from the URL
  is_verified: false,
};

function VendorProfile() {
  const token = localStorage.getItem("baza_token");

  const [vendor, setVendor] = useState(emptyVendor);
  const [products, setProducts] = useState([]);
  const [newProductName, setNewProductName] = useState("");
  const [newProductPrice, setNewProductPrice] = useState("");
  const [newProductDesc, setNewProductDesc] = useState("");
  const [productMessage, setProductMessage] = useState("");
  const [addingProduct, setAddingProduct] = useState(false);

  const normalizeVendor = (data = {}) => ({
    ...emptyVendor,
    ...data,
    business_name: data.business_name ?? "",
    description: data.description ?? "",
    phone: data.phone ?? "",
    location: data.location ?? "",
    category: data.category || "Other",
    services: data.services ?? "",
    plan: data.plan || selectedPlan,
    is_verified: Boolean(data.is_verified),
  });

  const [message, setMessage] = useState(token ? "" : "Please login first.");
  const [loading, setLoading] = useState(Boolean(token));
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState(false);

  const loadProducts = async () => {
    if (!token) return;
    try {
      const response = await fetch("http://127.0.0.1:8000/api/vendor/products/", {
        headers: { Authorization: `Token ${token}` },
      });
      const data = await response.json();
      if (response.ok) {
        setProducts(data);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (!token) return;

    let active = true;

    const loadVendorProfile = async () => {
      try {
        const response = await fetch("http://127.0.0.1:8000/api/vendor/profile/", {
          headers: { Authorization: `Token ${token}` },
        });

        const data = await response.json();

        if (!active) return;

        if (response.ok) {
          setVendor(normalizeVendor(data));
          setCreated(true);
          loadProducts();
        } else if (response.status === 404) {
          setVendor({ ...emptyVendor, plan: selectedPlan });
          setCreated(false);
        } else {
          setMessage(data.error || "Could not load vendor profile.");
        }
      } catch {
        if (active) {
          setMessage("Could not connect to the Baza server.");
        }
      }

      if (active) setLoading(false);
    };

    loadVendorProfile();

    return () => {
      active = false;
    };
  }, [token]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setVendor((currentVendor) => ({
      ...currentVendor,
      [name]: value,
    }));
    setMessage("");
  };

  const saveVendorProfile = async (event) => {
    event.preventDefault();

    if (!token) return setMessage("Please login first.");
    if (!vendor.business_name.trim()) return setMessage("Please enter your business name.");
    if (!vendor.phone.trim()) return setMessage("Please enter your phone number.");
    if (!vendor.location.trim()) return setMessage("Please enter your business location.");

    setSaving(true);
    setMessage("");

    try {
      const method = created ? "PUT" : "POST";

      const response = await fetch("http://127.0.0.1:8000/api/vendor/profile/", {
        method: method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Token ${token}`,
        },
        body: JSON.stringify({
          business_name: vendor.business_name,
          description: vendor.description,
          phone: vendor.phone,
          location: vendor.location,
          category: vendor.category,
          services: vendor.services,
          plan: vendor.plan,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setVendor(normalizeVendor(data));
        setCreated(true);
        setMessage(created ? "Vendor profile updated successfully." : "Vendor profile created successfully.");
        loadProducts();
      } else {
        setMessage(data.error || "Could not save vendor profile.");
      }
    } catch {
      setMessage("Could not connect to the Baza server.");
    }

    setSaving(false);
  };

  const handleAddProduct = async (e) => {
    e.preventDefault();
    if (!newProductName.trim()) return;

    setAddingProduct(true);
    setProductMessage("");

    try {
      const response = await fetch("http://127.0.0.1:8000/api/vendor/products/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Token ${token}`,
        },
        body: JSON.stringify({
          name: newProductName.trim(),
          price_rwf: newProductPrice ? Number(newProductPrice) : null,
          description: newProductDesc.trim(),
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setProducts((prev) => [data, ...prev]);
        setNewProductName("");
        setNewProductPrice("");
        setNewProductDesc("");
        setProductMessage("Product added to catalog!");
      } else {
        setProductMessage(data.error || "Could not add product.");
      }
    } catch {
      setProductMessage("Could not connect to the Baza server.");
    } finally {
      setAddingProduct(false);
    }
  };

  const handleDeleteProduct = async (productId) => {
    try {
      const response = await fetch(`http://127.0.0.1:8000/api/vendor/products/${productId}/`, {
        method: "DELETE",
        headers: { Authorization: `Token ${token}` },
      });

      if (response.ok) {
        setProducts((prev) => prev.filter((p) => p.id !== productId));
      }
    } catch {
      // ignore
    }
  };

  if (loading) {
    return (
      <div className="vendor-page">
        <div className="vendor-card">
          <p>Loading vendor profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="vendor-page">
      <div className="vendor-card">
        <div className="vendor-header">
          <div className="vendor-icon">🏪</div>
          <div>
            <h1>{created ? "Update Vendor Profile" : "Vendor Profile"}</h1>
            <p>{created
              ? `Your current plan is ${(vendor.plan || "basic").toUpperCase()}.`
              : "Create your business profile on Baza."}</p>
          </div>
        </div>

        {created && (
          <div
            className={
              vendor.is_verified
                ? "verified-badge"
                : vendor.status === "Rejected"
                  ? "rejected-badge"
                  : "pending-badge"
            }
            role="status"
          >
            {vendor.is_verified
              ? "✓ Verified Vendor"
              : vendor.status === "Rejected"
                ? "Rejected"
                : "Pending Verification"}
          </div>
        )}

        {/* Welcome banner if they just registered and picked a plan */}
        {!created && (
          <div
            style={{
              background: "#eff6ff",
              border: "1px solid #93c5fd",
              color: "#1e40af",
              padding: "12px 16px",
              borderRadius: 12,
              marginBottom: 20,
              fontSize: 14,
            }}
          >
            👋 Welcome to Baza! You've selected the{" "}
            <strong>{vendor.plan === "pro" ? "PRO" : "BASIC"}</strong> plan.
            Fill in your details below and click "Create Vendor Profile" to activate it.
          </div>
        )}

        <form onSubmit={saveVendorProfile}>
          <label htmlFor="business_name">Business Name</label>
          <input
            type="text"
            id="business_name"
            name="business_name"
            placeholder="Example: Kigali Tech Store"
            value={vendor.business_name}
            onChange={handleChange}
            required
          />

          <label htmlFor="category">Business Category</label>
          <select id="category" name="category" value={vendor.category} onChange={handleChange}>
            <option value="Electronics">Electronics</option>
            <option value="Furniture">Furniture</option>
            <option value="Clothing">Clothing</option>
            <option value="Food">Food</option>
            <option value="Transport">Transport</option>
            <option value="Housing">Housing</option>
            <option value="Services">Services</option>
            <option value="Other">Other</option>
          </select>

          {/* Subscription Plan Selector */}
          <label style={{ display: "block", fontWeight: 600, fontSize: 14, marginBottom: 6, marginTop: 16 }}>
            Subscription Plan
          </label>
          <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
            <button
              type="button"
              onClick={() => setVendor({ ...vendor, plan: "basic" })}
              style={{
                flex: 1,
                padding: 12,
                borderRadius: 8,
                border: (vendor.plan || "basic").toLowerCase() === "basic"
                  ? "2px solid #1a6a3a"
                  : "1px solid #ddd",
                background: (vendor.plan || "basic").toLowerCase() === "basic"
                  ? "#ecfdf5"
                  : "#fff",
                cursor: "pointer",
                fontWeight: 700,
                color: (vendor.plan || "basic").toLowerCase() === "basic"
                  ? "#1a6a3a"
                  : "#666",
                fontFamily: "inherit",
              }}
            >
              Basic — 5,000 RWF/mo
            </button>
            <button
              type="button"
              onClick={() => setVendor({ ...vendor, plan: "pro" })}
              style={{
                flex: 1,
                padding: 12,
                borderRadius: 8,
                border: (vendor.plan || "basic").toLowerCase() === "pro"
                  ? "2px solid #1a6a3a"
                  : "1px solid #ddd",
                background: (vendor.plan || "basic").toLowerCase() === "pro"
                  ? "#ecfdf5"
                  : "#fff",
                cursor: "pointer",
                fontWeight: 700,
                color: (vendor.plan || "basic").toLowerCase() === "pro"
                  ? "#1a6a3a"
                  : "#666",
                fontFamily: "inherit",
              }}
            >
              Pro — 15,000 RWF/mo
            </button>
          </div>

          <label htmlFor="description">Business Description</label>
          <textarea
            id="description"
            name="description"
            placeholder="Tell people about your business..."
            value={vendor.description}
            onChange={handleChange}
          />

          <label htmlFor="phone">Phone Number</label>
          <input
            type="tel"
            id="phone"
            name="phone"
            placeholder="Example: 078xxxxxxx"
            value={vendor.phone}
            onChange={handleChange}
            required
          />

          <label htmlFor="location">Business Location</label>
          <input
            type="text"
            id="location"
            name="location"
            placeholder="Example: Nyarugenge, Kigali"
            value={vendor.location}
            onChange={handleChange}
            required
          />

          <label htmlFor="services">Products / Services Description</label>
          <textarea
            id="services"
            name="services"
            placeholder="Example: Laptops, phones, accessories..."
            value={vendor.services}
            onChange={handleChange}
          />

          <button type="submit" disabled={saving}>
            {saving
              ? "Saving..."
              : created
                ? "Update Vendor Profile"
                : "Create Vendor Profile"}
          </button>
        </form>

        {message && (
          <p
            role="status"
            aria-live="polite"
            className={message.includes("successfully") ? "vendor-message success" : "vendor-message"}
          >
            {message}
          </p>
        )}

        {created && (
          <section className="vendor-products-section">
            <h2>🛍️ Manage Your Product Catalog & Prices</h2>
            <p className="vendor-products-subtitle">
              Add items you sell so askers can see your products and prices when you offer help.
            </p>

            <form onSubmit={handleAddProduct} className="add-product-form">
              <div className="form-row">
                <input
                  type="text"
                  placeholder="Product name (e.g., Samsung 55'' Smart TV)"
                  value={newProductName}
                  onChange={(e) => setNewProductName(e.target.value)}
                  required
                />
                <input
                  type="number"
                  placeholder="Price in RWF (e.g., 350000)"
                  value={newProductPrice}
                  onChange={(e) => setNewProductPrice(e.target.value)}
                  min="0"
                />
              </div>
              <input
                type="text"
                placeholder="Item details / condition (optional)"
                value={newProductDesc}
                onChange={(e) => setNewProductDesc(e.target.value)}
              />
              <button type="submit" disabled={addingProduct || !newProductName.trim()}>
                {addingProduct ? "Adding Item..." : "+ Add Item to Catalog"}
              </button>
            </form>

            {productMessage && <p className="vendor-product-message">{productMessage}</p>}

            <div className="product-catalog-list">
              <h3>Your Listed Products ({products.length})</h3>
              {products.length === 0 ? (
                <p className="empty-catalog-text">No products added yet. Add your first item above!</p>
              ) : (
                products.map((item) => (
                  <div key={item.id} className="catalog-product-item">
                    <div className="catalog-product-info">
                      <strong>{item.name}</strong>
                      {item.price_rwf != null && (
                        <span className="product-price-tag">
                          {Number(item.price_rwf).toLocaleString()} RWF
                        </span>
                      )}
                      {item.description && <p className="catalog-product-desc">{item.description}</p>}
                    </div>
                    <button
                      type="button"
                      className="delete-product-button"
                      onClick={() => handleDeleteProduct(item.id)}
                    >
                      Delete
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Skip to Dashboard button */}
            <div style={{ marginTop: 32, textAlign: "center" }}>
              <p style={{ fontSize: 13, color: "#888", marginBottom: 12 }}>
                You can always add products later from this page.
              </p>
              <a
                href="/vendor-dashboard"
                style={{
                  display: "inline-block",
                  background: "#1a3a2a",
                  color: "#fff",
                  padding: "12px 28px",
                  borderRadius: 50,
                  textDecoration: "none",
                  fontWeight: 700,
                  fontSize: 15,
                }}
              >
                Go to Dashboard →
              </a>
            </div>
          </section>
        )}

        <a href="/" className="vendor-back">
          ← Back to Baza
        </a>
      </div>
    </div>
  );
}

export default VendorProfile;