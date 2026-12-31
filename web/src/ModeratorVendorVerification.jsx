import { useEffect, useState } from "react";
import { API_BASE } from "./config";

const getVendorStatus = (vendor) => vendor.status;

function ModeratorVendorVerification() {
  const token = localStorage.getItem("baza_token");
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(Boolean(token));
  const [message, setMessage] = useState(
    token ? "" : "Please login as a moderator first."
  );
  const [updatingId, setUpdatingId] = useState(null);

  const normalizeVendor = (item) => ({
    id: item.id,
    business_name: item.business_name || "Unnamed Business",
    description: item.description || "Not provided",
    category: item.category || "Other",
    location: item.location || "Not provided",
    phone: item.phone || "Not provided",
    services: item.services || "Not provided",
    is_verified: Boolean(item.is_verified),
    status: item.status || (item.is_verified ? "Verified Vendor" : "Pending Verification"),
  });

  useEffect(() => {
    if (!token) {
      return;
    }

    let active = true;

    const loadVendorApplications = async () => {
      try {
        const response = await fetch(
          `${API_BASE}/moderator/vendors/`,
          {
            headers: {
              Authorization: `Token ${token}`,
            },
          }
        );
        const data = await response.json();

        if (!active) {
          return;
        }

        if (response.ok && Array.isArray(data)) {
          setVendors(data.map(normalizeVendor));
        } else {
          setMessage(
            data.error || "Could not load vendor applications."
          );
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

    loadVendorApplications();

    return () => {
      active = false;
    };
  }, [token]);

  const updateVendorStatus = async (vendorId, status) => {
    if (!token) {
      setMessage("Please login as a moderator first.");
      return;
    }

    setUpdatingId(vendorId);
    setMessage("");

    try {
      const response = await fetch(
        `${API_BASE}/moderator/vendors/${vendorId}/`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Token ${token}`,
          },
          body: JSON.stringify({ status }),
        }
      );
      const data = await response.json();

      if (!response.ok) {
        setMessage(data.error || "Could not update vendor status.");
        return;
      }

      setVendors((currentVendors) =>
        currentVendors.map((vendor) =>
          vendor.id === vendorId ? normalizeVendor(data) : vendor
        )
      );
      setMessage(
        status === "Verified Vendor"
          ? "Vendor has been verified successfully."
          : "Vendor application was rejected successfully."
      );
    } catch {
      setMessage("Could not connect to the Bazaa server.");
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) {
    return (
      <div className="moderator-page">
        <div className="moderator-card">
          <p>Loading vendor applications...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="moderator-page">
      <div className="moderator-card">
        <div className="moderator-header">
          <div className="moderator-icon">✓</div>

          <div>
            <h1>Vendor Verification</h1>
            <p>Review and approve vendor applications.</p>
          </div>
        </div>

        {/* ── MODERATOR NAVIGATION TABS ── */}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 20 }}>
          <a
            href="/moderator"
            style={{
              background: "#1a6a3a",
              color: "#fff",
              padding: "9px 18px",
              borderRadius: 50,
              textDecoration: "none",
              fontWeight: 700,
              fontSize: 14,
            }}
          >
            ✓ Vendor Verification
          </a>
          <a
            href="/moderator/payments"
            style={{
              background: "#e7e5e4",
              color: "#44403c",
              padding: "9px 18px",
              borderRadius: 50,
              textDecoration: "none",
              fontWeight: 700,
              fontSize: 14,
            }}
          >
            💰 Review Payments
          </a>
          <a
            href="/moderator/users"
            style={{
              background: "#e7e5e4",
              color: "#44403c",
              padding: "9px 18px",
              borderRadius: 50,
              textDecoration: "none",
              fontWeight: 700,
              fontSize: 14,
            }}
          >
            👥 Manage Users
          </a>
        </div>

        {message && (
          <p
            className={
              message.includes("successfully")
                ? "moderator-message success"
                : "moderator-message"
            }
            role="status"
          >
            {message}
          </p>
        )}

        {vendors.length === 0 && !message ? (
          <div className="empty-state">
            No vendor applications available right now.
          </div>
        ) : vendors.length > 0 ? (
          vendors.map((vendor) => (
            <div key={vendor.id} className="vendor-review-card">
              <div className="vendor-review-top">
                <div>
                  <h2>{vendor.business_name}</h2>
                  <p className="vendor-meta">Description: {vendor.description}</p>
                  <p className="vendor-meta">Category: {vendor.category}</p>
                  <p className="vendor-meta">Location: {vendor.location}</p>
                  <p className="vendor-meta">Phone: {vendor.phone}</p>
                  <p className="vendor-meta">Services: {vendor.services}</p>
                </div>

                <div
                  className={
                    vendor.is_verified
                      ? "verified-badge"
                      : vendor.status === "Rejected"
                      ? "rejected-badge"
                      : "pending-badge"
                  }
                >
                  {getVendorStatus(vendor)}
                </div>
              </div>

              <div className="vendor-review-actions">
                <button
                  type="button"
                  className="verify-button"
                  onClick={() => updateVendorStatus(vendor.id, "Verified Vendor")}
                  disabled={updatingId === vendor.id || vendor.is_verified}
                >
                  {updatingId === vendor.id ? "Updating..." : "Verify Vendor"}
                </button>

                <button
                  type="button"
                  className="reject-button"
                  onClick={() => updateVendorStatus(vendor.id, "Rejected")}
                  disabled={updatingId === vendor.id || vendor.status === "Rejected"}
                >
                  Reject
                </button>
              </div>

              {vendor.is_verified && (
                <a href={`/vendors/${vendor.id}`} className="vendor-back">
                  View public profile
                </a>
              )}
            </div>
          ))
        ) : null}

        <a href="/" className="vendor-back">
          ← Back to Bazaa
        </a>
      </div>
    </div>
  );
}

export default ModeratorVendorVerification;