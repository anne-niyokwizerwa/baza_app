import { useEffect, useState } from "react";
import { API_BASE, QUESTION_CATEGORIES } from "./config";

export default function AdminDashboard() {
  const token = localStorage.getItem("baza_token");

  // Active section: overview | users | vendors | payments | products | questions | reports | reviews | categories | settings
  const [activeTab, setActiveTab] = useState("overview");

  // Global / overview stats
  const [stats, setStats] = useState(null);
  const [loadingStats, setLoadingStats] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Data states for individual sections
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState("");
  const [userStatusFilter, setUserStatusFilter] = useState("");
  const [selectedUserModal, setSelectedUserModal] = useState(null);

  const [vendors, setVendors] = useState([]);
  const [loadingVendors, setLoadingVendors] = useState(false);
  const [vendorFilter, setVendorFilter] = useState("all");

  const [payments, setPayments] = useState([]);
  const [loadingPayments, setLoadingPayments] = useState(false);

  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [productSearch, setProductSearch] = useState("");

  const [questions, setQuestions] = useState([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);

  const [reports, setReports] = useState([]);
  const [loadingReports, setLoadingReports] = useState(false);

  const [reviews, setReviews] = useState([]);
  const [loadingReviews, setLoadingReviews] = useState(false);

  // Edit user state
  const [editRole, setEditRole] = useState("Asker");
  const [editPoints, setEditPoints] = useState(0);
  const [editPassword, setEditPassword] = useState("");
  const [actionLoadingId, setActionLoadingId] = useState(null);

  // Check auth
  useEffect(() => {
    if (!token) {
      window.location.href = "/login";
      return;
    }
    loadStats();
  }, [token]);

  const showSuccess = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(""), 4000);
  };

  const loadStats = async () => {
    try {
      setLoadingStats(true);
      const res = await fetch(`${API_BASE}/moderator/stats/`, {
        headers: { Authorization: `Token ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        setStats(data);
      } else {
        setErrorMsg(data.error || "Access denied. Only moderators can view this dashboard.");
      }
    } catch {
      setErrorMsg("Failed to connect to the server.");
    } finally {
      setLoadingStats(false);
    }
  };

  // Section loaders
  const loadUsers = async () => {
    try {
      setLoadingUsers(true);
      const params = new URLSearchParams();
      if (userSearch.trim()) params.append("q", userSearch.trim());
      if (userRoleFilter) params.append("role", userRoleFilter);
      if (userStatusFilter) params.append("status", userStatusFilter);

      const res = await fetch(`${API_BASE}/moderator/users/?${params.toString()}`, {
        headers: { Authorization: `Token ${token}` },
      });
      const data = await res.json();
      if (res.ok) setUsers(Array.isArray(data) ? data : []);
    } catch {
      setErrorMsg("Error loading users.");
    } finally {
      setLoadingUsers(false);
    }
  };

  const loadVendors = async () => {
    try {
      setLoadingVendors(true);
      const res = await fetch(`${API_BASE}/moderator/vendors/`, {
        headers: { Authorization: `Token ${token}` },
      });
      const data = await res.json();
      if (res.ok) setVendors(Array.isArray(data) ? data : []);
    } catch {
      setErrorMsg("Error loading vendors.");
    } finally {
      setLoadingVendors(false);
    }
  };

  const loadPayments = async () => {
    try {
      setLoadingPayments(true);
      const res = await fetch(`${API_BASE}/moderator/payments/`, {
        headers: { Authorization: `Token ${token}` },
      });
      const data = await res.json();
      if (res.ok) setPayments(Array.isArray(data) ? data : []);
    } catch {
      setErrorMsg("Error loading payments.");
    } finally {
      setLoadingPayments(false);
    }
  };

  const loadProducts = async () => {
    try {
      setLoadingProducts(true);
      const res = await fetch(`${API_BASE}/moderator/products/?q=${encodeURIComponent(productSearch)}`, {
        headers: { Authorization: `Token ${token}` },
      });
      const data = await res.json();
      if (res.ok) setProducts(Array.isArray(data) ? data : []);
    } catch {
      setErrorMsg("Error loading products.");
    } finally {
      setLoadingProducts(false);
    }
  };

  const loadQuestions = async () => {
    try {
      setLoadingQuestions(true);
      const res = await fetch(`${API_BASE}/moderator/all-questions/`, {
        headers: { Authorization: `Token ${token}` },
      });
      const data = await res.json();
      if (res.ok) setQuestions(Array.isArray(data) ? data : []);
    } catch {
      setErrorMsg("Error loading questions.");
    } finally {
      setLoadingQuestions(false);
    }
  };

  const loadReports = async () => {
    try {
      setLoadingReports(true);
      const res = await fetch(`${API_BASE}/moderator/reports/`, {
        headers: { Authorization: `Token ${token}` },
      });
      const data = await res.json();
      if (res.ok) setReports(Array.isArray(data) ? data : []);
    } catch {
      setErrorMsg("Error loading reports.");
    } finally {
      setLoadingReports(false);
    }
  };

  const loadReviews = async () => {
    try {
      setLoadingReviews(true);
      const res = await fetch(`${API_BASE}/moderator/reviews/`, {
        headers: { Authorization: `Token ${token}` },
      });
      const data = await res.json();
      if (res.ok) setReviews(Array.isArray(data) ? data : []);
    } catch {
      setErrorMsg("Error loading reviews.");
    } finally {
      setLoadingReviews(false);
    }
  };

  // Trigger loaders when active tab changes
  useEffect(() => {
    if (activeTab === "users") loadUsers();
    else if (activeTab === "vendors") loadVendors();
    else if (activeTab === "payments") loadPayments();
    else if (activeTab === "products") loadProducts();
    else if (activeTab === "questions") loadQuestions();
    else if (activeTab === "reports") loadReports();
    else if (activeTab === "reviews") loadReviews();
  }, [activeTab]);

  // Actions: User Management
  const handleToggleUserActive = async (user) => {
    const nextStatus = !user.is_active;
    const confirmMsg = nextStatus
      ? `Reactivate account for @${user.username}?`
      : `Are you sure you want to suspend @${user.username}?`;
    if (!window.confirm(confirmMsg)) return;

    setActionLoadingId(user.id);
    try {
      const res = await fetch(`${API_BASE}/moderator/users/${user.id}/`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Token ${token}` },
        body: JSON.stringify({ is_active: nextStatus }),
      });
      const data = await res.json();
      if (res.ok) {
        showSuccess(data.message || "User status updated.");
        setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, is_active: nextStatus } : u)));
        loadStats();
      } else {
        alert(data.error || "Action failed.");
      }
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleSaveUserModal = async (e) => {
    e.preventDefault();
    if (!selectedUserModal) return;
    setActionLoadingId(selectedUserModal.id);
    try {
      const payload = { role: editRole, points: Number(editPoints) };
      if (editPassword.trim()) payload.password = editPassword.trim();

      const res = await fetch(`${API_BASE}/moderator/users/${selectedUserModal.id}/`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Token ${token}` },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok) {
        showSuccess(data.message || "User updated successfully.");
        setUsers((prev) =>
          prev.map((u) => (u.id === selectedUserModal.id ? { ...u, role: editRole, points: Number(editPoints) } : u))
        );
        setSelectedUserModal(null);
      } else {
        alert(data.error || "Failed to update.");
      }
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDeleteUser = async (user) => {
    const confirmName = window.prompt(`Type "${user.username}" to permanently delete account:`);
    if (confirmName !== user.username) return;

    setActionLoadingId(user.id);
    try {
      const res = await fetch(`${API_BASE}/moderator/users/${user.id}/`, {
        method: "DELETE",
        headers: { Authorization: `Token ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        showSuccess(data.message || "User deleted.");
        setUsers((prev) => prev.filter((u) => u.id !== user.id));
        loadStats();
      } else {
        alert(data.error || "Failed to delete.");
      }
    } finally {
      setActionLoadingId(null);
    }
  };

  // Actions: Vendor approvals
  const handleVerifyVendor = async (vendorId, statusChoice) => {
    setActionLoadingId(vendorId);
    try {
      const res = await fetch(`${API_BASE}/moderator/vendors/${vendorId}/`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Token ${token}` },
        body: JSON.stringify({ status: statusChoice }),
      });
      const data = await res.json();
      if (res.ok) {
        showSuccess(`Vendor set to ${statusChoice}`);
        setVendors((prev) =>
          prev.map((v) =>
            v.id === vendorId
              ? { ...v, status: statusChoice, verification_status: statusChoice }
              : v
          )
        );
        loadStats();
      } else {
        alert(data.error || "Action failed.");
      }
    } catch (err) {
      alert("Network error processing vendor approval.");
    } finally {
      setActionLoadingId(null);
    }
  };

  // Actions: Payment reviews
  const handleReviewPayment = async (paymentId, action) => {
    const notes = action === "reject" ? window.prompt("Reason for rejection:") || "" : "";
    setActionLoadingId(paymentId);
    try {
      const res = await fetch(`${API_BASE}/moderator/payments/${paymentId}/`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Token ${token}` },
        body: JSON.stringify({ action, notes }),
      });
      const data = await res.json();
      if (res.ok) {
        showSuccess(`Payment ${action === "approve" ? "approved" : "rejected"}.`);
        loadPayments();
        loadStats();
      } else {
        alert(data.error || "Action failed.");
      }
    } finally {
      setActionLoadingId(null);
    }
  };

  // Actions: Delete product
  const handleDeleteProduct = async (product) => {
    if (!window.confirm(`Delete product "${product.name}"?`)) return;
    try {
      const res = await fetch(`${API_BASE}/moderator/products/${product.id}/`, {
        method: "DELETE",
        headers: { Authorization: `Token ${token}` },
      });
      if (res.ok) {
        showSuccess("Product removed.");
        setProducts((prev) => prev.filter((p) => p.id !== product.id));
        loadStats();
      }
    } catch {
      alert("Error deleting product.");
    }
  };

  // Actions: Delete question
  const handleDeleteQuestion = async (q) => {
    if (!window.confirm(`Remove question "${q.question}"?`)) return;
    try {
      const res = await fetch(`${API_BASE}/moderator/all-questions/${q.id}/`, {
        method: "DELETE",
        headers: { Authorization: `Token ${token}` },
      });
      if (res.ok) {
        showSuccess("Question removed.");
        setQuestions((prev) => prev.filter((item) => item.id !== q.id));
        loadStats();
      }
    } catch {
      alert("Error removing question.");
    }
  };

  // Actions: Handle report resolution
  const handleResolveReport = async (reportId, newStatus) => {
    try {
      const res = await fetch(`${API_BASE}/moderator/reports/${reportId}/`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Token ${token}` },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        showSuccess(`Report status updated to ${newStatus}.`);
        loadReports();
        loadStats();
      }
    } catch {
      alert("Error updating report.");
    }
  };

  // Actions: Delete review
  const handleDeleteReview = async (r) => {
    if (!window.confirm("Remove this review?")) return;
    try {
      const res = await fetch(`${API_BASE}/moderator/reviews/${r.id}/`, {
        method: "DELETE",
        headers: { Authorization: `Token ${token}` },
      });
      if (res.ok) {
        showSuccess("Review removed.");
        setReviews((prev) => prev.filter((item) => item.id !== r.id));
      }
    } catch {
      alert("Error removing review.");
    }
  };

  if (errorMsg && !stats) {
    return (
      <div style={{ background: "#000", minHeight: "100vh", color: "#fff", padding: 40, fontFamily: "sans-serif" }}>
        <h2 style={{ color: "#ef4444" }}>Access Denied</h2>
        <p>{errorMsg}</p>
        <a href="/" style={{ color: "#22c55e", fontWeight: 700 }}>← Return to Bazaa Home</a>
      </div>
    );
  }

  return (
    <div
      style={{
        display: "flex",
        minHeight: "100vh",
        background: "#000000",
        color: "#ffffff",
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
      }}
    >
      {/* ── LEFT SIDEBAR ── */}
      <div
        style={{
          width: 270,
          background: "#0a0a0a",
          borderRight: "1px solid #1f1f1f",
          display: "flex",
          flexDirection: "column",
          flexShrink: 0,
        }}
      >
        {/* Brand Header */}
        <div style={{ padding: "24px 20px 20px", display: "flex", alignItems: "center", gap: 12 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: "#166534",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 22,
            }}
          >
            🏪
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 17, letterSpacing: "-0.02em" }}>Bazaa Admin</div>
            <div style={{ fontSize: 12, color: "#888888" }}>Platform management</div>
          </div>
          <span
            style={{
              marginLeft: "auto",
              background: "#14532d",
              color: "#4ade80",
              fontSize: 11,
              fontWeight: 700,
              padding: "2px 8px",
              borderRadius: 50,
            }}
          >
            Admin
          </span>
        </div>

        {/* Sidebar Nav Items */}
        <div style={{ padding: "10px 12px", flex: 1, overflowY: "auto" }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: "#666", padding: "8px 12px 6px", textTransform: "uppercase" }}>
            Management menu
          </div>

          {[
            { id: "overview", icon: "📊", label: "Dashboard Overview" },
            { id: "users", icon: "👥", label: "Users" },
            { id: "vendors", icon: "🏪", label: "Vendor approvals" },
            { id: "payments", icon: "💰", label: "Payment reviews" },
            { id: "products", icon: "📦", label: "Products and prices" },
            { id: "questions", icon: "💬", label: "Questions and answers" },
            { id: "reports", icon: "🚩", label: "Reports and complaints" },
            { id: "reviews", icon: "⭐", label: "Reviews and ratings" },
            { id: "categories", icon: "🏷️", label: "Categories" },
            { id: "analytics", icon: "📈", label: "Analytics" },
            { id: "settings", icon: "⚙️", label: "Settings" },
          ].map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "12px 14px",
                  borderRadius: 10,
                  border: "none",
                  background: isActive ? "#18181b" : "transparent",
                  color: isActive ? "#ffffff" : "#a1a1aa",
                  fontWeight: isActive ? 700 : 500,
                  fontSize: 14,
                  cursor: "pointer",
                  textAlign: "left",
                  marginBottom: 2,
                  transition: "all 0.15s ease",
                }}
              >
                <span style={{ fontSize: 16 }}>{item.icon}</span>
                <span style={{ flex: 1 }}>{item.label}</span>
                <span style={{ color: "#52525b", fontSize: 12 }}>›</span>
              </button>
            );
          })}
        </div>

        {/* Sidebar Footer */}
        <div style={{ padding: 16, borderTop: "1px solid #1f1f1f" }}>
          <a
            href="/"
            style={{
              display: "block",
              width: "100%",
              textAlign: "center",
              padding: "10px",
              borderRadius: 8,
              background: "#18181b",
              color: "#e4e4e7",
              textDecoration: "none",
              fontSize: 13,
              fontWeight: 600,
              marginBottom: 8,
            }}
          >
            ← Back to App
          </a>
        </div>
      </div>

      {/* ── MAIN CONTENT AREA ── */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflowY: "auto" }}>
        {/* Top Navbar */}
        <div
          style={{
            height: 64,
            borderBottom: "1px solid #1f1f1f",
            padding: "0 28px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: "#0a0a0a",
          }}
        >
          <div style={{ fontWeight: 800, fontSize: 16, color: "#fafafa" }}>
            {activeTab === "overview" && "Dashboard Overview"}
            {activeTab === "users" && "User Management"}
            {activeTab === "vendors" && "Vendor Approvals & Verification"}
            {activeTab === "payments" && "MoMo Subscription Payments"}
            {activeTab === "products" && "Product Catalog & Prices"}
            {activeTab === "questions" && "Questions & Answers Moderation"}
            {activeTab === "reports" && "Complaints & Reports"}
            {activeTab === "reviews" && "Customer Reviews & Ratings"}
            {activeTab === "categories" && "Category Management"}
            {activeTab === "analytics" && "Platform Analytics"}
            {activeTab === "settings" && "Admin Settings"}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <span style={{ fontSize: 13, color: "#a1a1aa" }}>Kigali, Rwanda</span>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: "50%",
                background: "#22c55e",
                color: "#000",
                fontWeight: 800,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 13,
              }}
            >
              A
            </div>
          </div>
        </div>

        {/* Notifications / Alerts */}
        <div style={{ padding: "0 28px" }}>
          {successMsg && (
            <div
              style={{
                marginTop: 16,
                background: "#064e3b",
                border: "1px solid #059669",
                color: "#6ee7b7",
                padding: "10px 16px",
                borderRadius: 8,
                fontSize: 14,
                fontWeight: 600,
              }}
            >
              ✓ {successMsg}
            </div>
          )}
          {errorMsg && (
            <div
              style={{
                marginTop: 16,
                background: "#7f1d1d",
                border: "1px solid #dc2626",
                color: "#fca5a5",
                padding: "10px 16px",
                borderRadius: 8,
                fontSize: 14,
                fontWeight: 600,
              }}
            >
              ✕ {errorMsg}
            </div>
          )}
        </div>

        {/* ── TAB 1: OVERVIEW (MATCHES SCREENSHOT) ── */}
        {activeTab === "overview" && (
          <div style={{ padding: "28px" }}>
            {/* Header Cards Grid (Matching screenshot layout: Total Users, Vendors, Products, Pending Reports) */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: 20,
                marginBottom: 36,
              }}
            >
              {/* Total Users */}
              <div
                style={{
                  background: "#0a0a0a",
                  border: "1px solid #1f1f1f",
                  borderRadius: 16,
                  padding: "20px 22px",
                  cursor: "pointer",
                }}
                onClick={() => setActiveTab("users")}
              >
                <div style={{ fontSize: 24, marginBottom: 12 }}>👥</div>
                <div style={{ fontSize: 13, color: "#a1a1aa", fontWeight: 600 }}>Total Users</div>
                <div style={{ fontSize: 32, fontWeight: 900, marginTop: 4, color: "#ffffff" }}>
                  {loadingStats ? "—" : stats?.total_users ?? 0}
                </div>
                <div style={{ fontSize: 12, color: "#22c55e", marginTop: 4 }}>
                  {stats?.active_users ?? 0} active accounts
                </div>
              </div>

              {/* Vendors */}
              <div
                style={{
                  background: "#0a0a0a",
                  border: "1px solid #1f1f1f",
                  borderRadius: 16,
                  padding: "20px 22px",
                  cursor: "pointer",
                }}
                onClick={() => setActiveTab("vendors")}
              >
                <div style={{ fontSize: 24, marginBottom: 12 }}>🏪</div>
                <div style={{ fontSize: 13, color: "#a1a1aa", fontWeight: 600 }}>Vendors</div>
                <div style={{ fontSize: 32, fontWeight: 900, marginTop: 4, color: "#ffffff" }}>
                  {loadingStats ? "—" : stats?.total_vendors ?? 0}
                </div>
                <div style={{ fontSize: 12, color: "#eab308", marginTop: 4 }}>
                  {stats?.pending_vendors ?? 0} pending review
                </div>
              </div>

              {/* Products */}
              <div
                style={{
                  background: "#0a0a0a",
                  border: "1px solid #1f1f1f",
                  borderRadius: 16,
                  padding: "20px 22px",
                  cursor: "pointer",
                }}
                onClick={() => setActiveTab("products")}
              >
                <div style={{ fontSize: 24, marginBottom: 12 }}>📦</div>
                <div style={{ fontSize: 13, color: "#a1a1aa", fontWeight: 600 }}>Products</div>
                <div style={{ fontSize: 32, fontWeight: 900, marginTop: 4, color: "#ffffff" }}>
                  {loadingStats ? "—" : stats?.total_products ?? 0}
                </div>
                <div style={{ fontSize: 12, color: "#38bdf8", marginTop: 4 }}>Listed across Kigali</div>
              </div>

              {/* Pending Reports */}
              <div
                style={{
                  background: "#0a0a0a",
                  border: "1px solid #1f1f1f",
                  borderRadius: 16,
                  padding: "20px 22px",
                  cursor: "pointer",
                }}
                onClick={() => setActiveTab("reports")}
              >
                <div style={{ fontSize: 24, marginBottom: 12 }}>🚩</div>
                <div style={{ fontSize: 13, color: "#a1a1aa", fontWeight: 600 }}>Pending Reports</div>
                <div style={{ fontSize: 32, fontWeight: 900, marginTop: 4, color: "#ffffff" }}>
                  {loadingStats ? "—" : stats?.pending_reports ?? 0}
                </div>
                <div style={{ fontSize: 12, color: stats?.pending_reports ? "#ef4444" : "#22c55e", marginTop: 4 }}>
                  {stats?.pending_reports ? "Requires attention" : "No open reports"}
                </div>
              </div>
            </div>

            {/* Quick Actions & Recent Lists */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
              {/* Recent Users */}
              <div
                style={{
                  background: "#0a0a0a",
                  border: "1px solid #1f1f1f",
                  borderRadius: 16,
                  padding: 22,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>Recent Users</h3>
                  <button
                    onClick={() => setActiveTab("users")}
                    style={{ background: "none", border: "none", color: "#22c55e", cursor: "pointer", fontSize: 13 }}
                  >
                    View all ›
                  </button>
                </div>

                {stats?.recent_users?.map((u) => (
                  <div
                    key={u.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "10px 0",
                      borderBottom: "1px solid #18181b",
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>@{u.username}</div>
                      <div style={{ fontSize: 12, color: "#71717a" }}>{u.email}</div>
                    </div>
                    <span
                      style={{
                        fontSize: 11,
                        padding: "3px 8px",
                        borderRadius: 6,
                        background: u.is_active ? "#14532d" : "#7f1d1d",
                        color: u.is_active ? "#4ade80" : "#fca5a5",
                        fontWeight: 700,
                      }}
                    >
                      {u.role}
                    </span>
                  </div>
                ))}
              </div>

              {/* Recent Vendors */}
              <div
                style={{
                  background: "#0a0a0a",
                  border: "1px solid #1f1f1f",
                  borderRadius: 16,
                  padding: 22,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>Recent Vendor Applications</h3>
                  <button
                    onClick={() => setActiveTab("vendors")}
                    style={{ background: "none", border: "none", color: "#22c55e", cursor: "pointer", fontSize: 13 }}
                  >
                    View all ›
                  </button>
                </div>

                {stats?.recent_vendors?.map((v) => (
                  <div
                    key={v.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "10px 0",
                      borderBottom: "1px solid #18181b",
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{v.business_name}</div>
                      <div style={{ fontSize: 12, color: "#71717a" }}>
                        @{v.username} • {v.category}
                      </div>
                    </div>
                    <span
                      style={{
                        fontSize: 11,
                        padding: "3px 8px",
                        borderRadius: 6,
                        background:
                          v.status === "Verified Vendor"
                            ? "#14532d"
                            : v.status === "Rejected"
                            ? "#7f1d1d"
                            : "#78350f",
                        color:
                          v.status === "Verified Vendor"
                            ? "#4ade80"
                            : v.status === "Rejected"
                            ? "#fca5a5"
                            : "#fef08a",
                        fontWeight: 700,
                      }}
                    >
                      {v.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 2: USERS MANAGEMENT ── */}
        {activeTab === "users" && (
          <div style={{ padding: 28 }}>
            {/* Filter Bar */}
            <div
              style={{
                display: "flex",
                gap: 12,
                flexWrap: "wrap",
                marginBottom: 20,
                background: "#0a0a0a",
                padding: 16,
                borderRadius: 12,
                border: "1px solid #1f1f1f",
              }}
            >
              <input
                type="text"
                placeholder="Search by username, email, phone..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && loadUsers()}
                style={{
                  flex: "1 1 240px",
                  padding: "10px 14px",
                  borderRadius: 8,
                  background: "#18181b",
                  border: "1px solid #27272a",
                  color: "#fff",
                  fontSize: 14,
                }}
              />
              <select
                value={userRoleFilter}
                onChange={(e) => setUserRoleFilter(e.target.value)}
                style={{
                  padding: "10px 14px",
                  borderRadius: 8,
                  background: "#18181b",
                  border: "1px solid #27272a",
                  color: "#fff",
                  fontSize: 14,
                }}
              >
                <option value="">All Roles</option>
                <option value="Asker">Asker</option>
                <option value="Helper">Helper</option>
                <option value="Vendor">Vendor</option>
                <option value="Moderator">Moderator</option>
              </select>
              <select
                value={userStatusFilter}
                onChange={(e) => setUserStatusFilter(e.target.value)}
                style={{
                  padding: "10px 14px",
                  borderRadius: 8,
                  background: "#18181b",
                  border: "1px solid #27272a",
                  color: "#fff",
                  fontSize: 14,
                }}
              >
                <option value="">All Statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Suspended</option>
              </select>
              <button
                type="button"
                onClick={loadUsers}
                style={{
                  background: "#166534",
                  color: "#fff",
                  border: "none",
                  padding: "0 20px",
                  borderRadius: 8,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Filter
              </button>
            </div>

            {/* Users Table */}
            {loadingUsers ? (
              <div style={{ padding: 40, textAlign: "center", color: "#888" }}>Loading users...</div>
            ) : (
              <div style={{ background: "#0a0a0a", border: "1px solid #1f1f1f", borderRadius: 14, overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 13 }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid #1f1f1f", background: "#121212", color: "#a1a1aa" }}>
                      <th style={{ padding: "14px 16px" }}>User</th>
                      <th style={{ padding: "14px 16px" }}>Role</th>
                      <th style={{ padding: "14px 16px" }}>Points</th>
                      <th style={{ padding: "14px 16px" }}>Joined</th>
                      <th style={{ padding: "14px 16px" }}>Status</th>
                      <th style={{ padding: "14px 16px", textAlign: "right" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u.id} style={{ borderBottom: "1px solid #18181b" }}>
                        <td style={{ padding: "14px 16px" }}>
                          <div style={{ fontWeight: 700, color: "#fff" }}>@{u.username}</div>
                          <div style={{ fontSize: 12, color: "#71717a" }}>
                            {u.email} {u.full_name ? `• ${u.full_name}` : ""}
                          </div>
                        </td>
                        <td style={{ padding: "14px 16px" }}>
                          <span
                            style={{
                              background: "#27272a",
                              color: "#e4e4e7",
                              padding: "3px 8px",
                              borderRadius: 6,
                              fontSize: 12,
                              fontWeight: 600,
                            }}
                          >
                            {u.role}
                          </span>
                        </td>
                        <td style={{ padding: "14px 16px" }}>{u.points} pts</td>
                        <td style={{ padding: "14px 16px", color: "#71717a" }}>
                          {u.date_joined ? new Date(u.date_joined).toLocaleDateString() : "—"}
                        </td>
                        <td style={{ padding: "14px 16px" }}>
                          <span
                            style={{
                              padding: "3px 8px",
                              borderRadius: 6,
                              fontSize: 11,
                              fontWeight: 700,
                              background: u.is_active ? "#14532d" : "#7f1d1d",
                              color: u.is_active ? "#4ade80" : "#fca5a5",
                            }}
                          >
                            {u.is_active ? "Active" : "Suspended"}
                          </span>
                        </td>
                        <td style={{ padding: "14px 16px", textAlign: "right" }}>
                          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedUserModal(u);
                                setEditRole(u.role);
                                setEditPoints(u.points);
                                setEditPassword("");
                              }}
                              style={{
                                background: "#18181b",
                                border: "1px solid #27272a",
                                color: "#e4e4e7",
                                padding: "5px 10px",
                                borderRadius: 6,
                                cursor: "pointer",
                                fontSize: 12,
                              }}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleUserActive(u)}
                              disabled={actionLoadingId === u.id}
                              style={{
                                background: u.is_active ? "#450a0a" : "#052e16",
                                border: u.is_active ? "1px solid #991b1b" : "1px solid #166534",
                                color: u.is_active ? "#f87171" : "#4ade80",
                                padding: "5px 10px",
                                borderRadius: 6,
                                cursor: "pointer",
                                fontSize: 12,
                                fontWeight: 700,
                              }}
                            >
                              {u.is_active ? "Suspend" : "Activate"}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteUser(u)}
                              disabled={actionLoadingId === u.id}
                              style={{
                                background: "none",
                                border: "none",
                                color: "#ef4444",
                                cursor: "pointer",
                                fontSize: 14,
                              }}
                              title="Delete user"
                            >
                              🗑️
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ── TAB 3: VENDORS (APPROVE / REJECT) ── */}
        {activeTab === "vendors" && (
          <div style={{ padding: 28 }}>
            <div style={{ display: "flex", gap: 10, marginBottom: 20 }}>
              {["all", "pending", "verified"].map((statusKey) => (
                <button
                  key={statusKey}
                  type="button"
                  onClick={() => setVendorFilter(statusKey)}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 50,
                    border: "none",
                    background: vendorFilter === statusKey ? "#166534" : "#18181b",
                    color: vendorFilter === statusKey ? "#fff" : "#a1a1aa",
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: "pointer",
                    textTransform: "capitalize",
                  }}
                >
                  {statusKey} Vendors
                </button>
              ))}
            </div>

            {loadingVendors ? (
              <div style={{ padding: 40, textAlign: "center", color: "#888" }}>Loading vendors...</div>
            ) : (
              <div style={{ display: "grid", gap: 16 }}>
                {vendors
                  .filter((v) => {
                    if (vendorFilter === "pending") return v.verification_status === "Pending Verification";
                    if (vendorFilter === "verified") return v.verification_status === "Verified Vendor";
                    return true;
                  })
                  .map((v) => (
                    <div
                      key={v.id}
                      style={{
                        background: "#0a0a0a",
                        border: "1px solid #1f1f1f",
                        borderRadius: 14,
                        padding: 20,
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: 16,
                      }}
                    >
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>{v.business_name}</h3>
                          <span
                            style={{
                              fontSize: 11,
                              fontWeight: 700,
                              padding: "2px 8px",
                              borderRadius: 4,
                              background:
                                v.verification_status === "Verified Vendor"
                                  ? "#14532d"
                                  : v.verification_status === "Rejected"
                                  ? "#7f1d1d"
                                  : "#78350f",
                              color:
                                v.verification_status === "Verified Vendor"
                                  ? "#4ade80"
                                  : v.verification_status === "Rejected"
                                  ? "#fca5a5"
                                  : "#fef08a",
                            }}
                          >
                            {v.verification_status}
                          </span>
                        </div>
                        <div style={{ color: "#a1a1aa", fontSize: 13, marginTop: 4 }}>
                          Category: <strong>{v.category}</strong> • Plan: <strong>{v.plan}</strong> • Phone:{" "}
                          <strong>{v.phone || "None"}</strong>
                        </div>
                        {v.location && (
                          <div style={{ color: "#71717a", fontSize: 12, marginTop: 2 }}>📍 {v.location}</div>
                        )}
                      </div>

                      <div style={{ display: "flex", gap: 10 }}>
                        <button
                          type="button"
                          onClick={() => handleVerifyVendor(v.id, "Verified Vendor")}
                          disabled={actionLoadingId === v.id}
                          style={{
                            background:
                              (v.verification_status === "Verified Vendor" || v.status === "Verified Vendor")
                                ? "#15803d"
                                : "#166534",
                            color: "#fff",
                            border:
                              (v.verification_status === "Verified Vendor" || v.status === "Verified Vendor")
                                ? "2px solid #4ade80"
                                : "none",
                            padding: "8px 18px",
                            borderRadius: 8,
                            fontWeight: 700,
                            cursor: actionLoadingId === v.id ? "wait" : "pointer",
                            fontSize: 13,
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            opacity: actionLoadingId === v.id ? 0.6 : 1,
                          }}
                        >
                          {actionLoadingId === v.id ? "Updating..." : "✓ Approve Vendor"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleVerifyVendor(v.id, "Rejected")}
                          disabled={actionLoadingId === v.id}
                          style={{
                            background:
                              (v.verification_status === "Rejected" || v.status === "Rejected")
                                ? "#991b1b"
                                : "#7f1d1d",
                            color: "#fca5a5",
                            border:
                              (v.verification_status === "Rejected" || v.status === "Rejected")
                                ? "2px solid #ef4444"
                                : "none",
                            padding: "8px 18px",
                            borderRadius: 8,
                            fontWeight: 700,
                            cursor: actionLoadingId === v.id ? "wait" : "pointer",
                            fontSize: 13,
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            opacity: actionLoadingId === v.id ? 0.6 : 1,
                          }}
                        >
                          {actionLoadingId === v.id ? "Updating..." : "✕ Reject"}
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}

        {/* ── TAB 4: PAYMENTS ── */}
        {activeTab === "payments" && (
          <div style={{ padding: 28 }}>
            {loadingPayments ? (
              <div style={{ padding: 40, textAlign: "center", color: "#888" }}>Loading payments...</div>
            ) : payments.length === 0 ? (
              <div style={{ padding: 40, textAlign: "center", color: "#888" }}>No payments submitted yet.</div>
            ) : (
              <div style={{ display: "grid", gap: 16 }}>
                {payments.map((p) => (
                  <div
                    key={p.id}
                    style={{
                      background: "#0a0a0a",
                      border: "1px solid #1f1f1f",
                      borderRadius: 14,
                      padding: 20,
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 16,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 16 }}>{p.vendor_name}</div>
                      <div style={{ fontSize: 13, color: "#a1a1aa", marginTop: 4 }}>
                        Plan: <strong>{p.plan}</strong> • Amount:{" "}
                        <strong style={{ color: "#22c55e" }}>{p.amount_rwf?.toLocaleString()} RWF</strong>
                      </div>
                      <div style={{ fontSize: 12, color: "#71717a", marginTop: 4 }}>
                        MoMo TxID: <code style={{ color: "#facc15" }}>{p.transaction_id}</code> • Phone: {p.phone_number}
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          padding: "4px 8px",
                          borderRadius: 6,
                          background:
                            p.status === "approved" ? "#14532d" : p.status === "rejected" ? "#7f1d1d" : "#78350f",
                          color:
                            p.status === "approved" ? "#4ade80" : p.status === "rejected" ? "#fca5a5" : "#fef08a",
                        }}
                      >
                        {p.status?.toUpperCase()}
                      </span>

                      {p.status === "pending" && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleReviewPayment(p.id, "approve")}
                            disabled={actionLoadingId === p.id}
                            style={{
                              background: "#166534",
                              color: "#fff",
                              border: "none",
                              padding: "8px 16px",
                              borderRadius: 8,
                              fontWeight: 700,
                              cursor: "pointer",
                            }}
                          >
                            ✓ Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReviewPayment(p.id, "reject")}
                            disabled={actionLoadingId === p.id}
                            style={{
                              background: "#7f1d1d",
                              color: "#fca5a5",
                              border: "none",
                              padding: "8px 16px",
                              borderRadius: 8,
                              fontWeight: 700,
                              cursor: "pointer",
                            }}
                          >
                            ✕ Reject
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── TAB 5: PRODUCTS & PRICES ── */}
        {activeTab === "products" && (
          <div style={{ padding: 28 }}>
            <div style={{ display: "flex", gap: 12, marginBottom: 20 }}>
              <input
                type="text"
                placeholder="Search products or vendors..."
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && loadProducts()}
                style={{
                  flex: "1 1 300px",
                  padding: "10px 14px",
                  borderRadius: 8,
                  background: "#18181b",
                  border: "1px solid #27272a",
                  color: "#fff",
                }}
              />
              <button
                type="button"
                onClick={loadProducts}
                style={{
                  background: "#166534",
                  color: "#fff",
                  border: "none",
                  padding: "0 20px",
                  borderRadius: 8,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Search
              </button>
            </div>

            {loadingProducts ? (
              <div style={{ padding: 40, textAlign: "center", color: "#888" }}>Loading products...</div>
            ) : products.length === 0 ? (
              <div style={{ padding: 40, textAlign: "center", color: "#888" }}>No products found.</div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 }}>
                {products.map((p) => (
                  <div
                    key={p.id}
                    style={{
                      background: "#0a0a0a",
                      border: "1px solid #1f1f1f",
                      borderRadius: 14,
                      padding: 18,
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                        <h4 style={{ margin: "0 0 6px", fontSize: 16, fontWeight: 800 }}>{p.name}</h4>
                        <span style={{ color: "#22c55e", fontWeight: 800, fontSize: 15 }}>
                          {p.price_rwf ? `${p.price_rwf.toLocaleString()} RWF` : "Contact"}
                        </span>
                      </div>
                      <p style={{ color: "#a1a1aa", fontSize: 13, margin: "0 0 10px", lineHeight: 1.4 }}>
                        {p.description || "No description provided."}
                      </p>
                      <div style={{ fontSize: 12, color: "#71717a" }}>
                        Store: <strong>{p.vendor_name}</strong> ({p.vendor_category})
                      </div>
                    </div>

                    <div style={{ marginTop: 14, display: "flex", justifyContent: "flex-end" }}>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(p)}
                        style={{
                          background: "#450a0a",
                          border: "1px solid #991b1b",
                          color: "#f87171",
                          padding: "5px 12px",
                          borderRadius: 6,
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        Remove Listing
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── TAB 6: QUESTIONS & ANSWERS ── */}
        {activeTab === "questions" && (
          <div style={{ padding: 28 }}>
            {loadingQuestions ? (
              <div style={{ padding: 40, textAlign: "center", color: "#888" }}>Loading questions...</div>
            ) : questions.length === 0 ? (
              <div style={{ padding: 40, textAlign: "center", color: "#888" }}>No questions posted yet.</div>
            ) : (
              <div style={{ display: "grid", gap: 14 }}>
                {questions.map((q) => (
                  <div
                    key={q.id}
                    style={{
                      background: "#0a0a0a",
                      border: "1px solid #1f1f1f",
                      borderRadius: 14,
                      padding: 18,
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 16,
                    }}
                  >
                    <div>
                      <h4 style={{ margin: "0 0 4px", fontSize: 15, fontWeight: 700 }}>{q.question}</h4>
                      <div style={{ fontSize: 12, color: "#71717a" }}>
                        Category: <strong>{q.category}</strong> • Area: <strong>{q.area}</strong> • Asked by: @{q.author} •{" "}
                        {q.answers_count} answers
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteQuestion(q)}
                      style={{
                        background: "#450a0a",
                        border: "1px solid #991b1b",
                        color: "#f87171",
                        padding: "6px 12px",
                        borderRadius: 6,
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── TAB 7: REPORTS & COMPLAINTS ── */}
        {activeTab === "reports" && (
          <div style={{ padding: 28 }}>
            {loadingReports ? (
              <div style={{ padding: 40, textAlign: "center", color: "#888" }}>Loading reports...</div>
            ) : reports.length === 0 ? (
              <div style={{ padding: 40, textAlign: "center", color: "#888" }}>No complaints or reports recorded.</div>
            ) : (
              <div style={{ display: "grid", gap: 14 }}>
                {reports.map((r) => (
                  <div
                    key={r.id}
                    style={{
                      background: "#0a0a0a",
                      border: "1px solid #1f1f1f",
                      borderRadius: 14,
                      padding: 18,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                      <strong style={{ color: "#f87171", fontSize: 15 }}>Reason: {r.reason}</strong>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          padding: "2px 8px",
                          borderRadius: 4,
                          background: r.status === "open" ? "#7f1d1d" : "#14532d",
                          color: r.status === "open" ? "#fca5a5" : "#4ade80",
                        }}
                      >
                        {r.status?.toUpperCase()}
                      </span>
                    </div>
                    <p style={{ color: "#d4d4d8", fontSize: 13, margin: "0 0 8px" }}>
                      {r.details || "No additional details provided."}
                    </p>
                    <div style={{ fontSize: 12, color: "#71717a", marginBottom: 12 }}>
                      Reported Vendor: <strong>{r.vendor_name}</strong> • Reported by: @{r.reporter}
                    </div>
                    {r.status === "open" && (
                      <div style={{ display: "flex", gap: 8 }}>
                        <button
                          type="button"
                          onClick={() => handleResolveReport(r.id, "confirmed")}
                          style={{
                            background: "#7f1d1d",
                            color: "#fff",
                            border: "none",
                            padding: "6px 14px",
                            borderRadius: 6,
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          Confirm Violation (Strike Vendor)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleResolveReport(r.id, "dismissed")}
                          style={{
                            background: "#27272a",
                            color: "#e4e4e7",
                            border: "none",
                            padding: "6px 14px",
                            borderRadius: 6,
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          Dismiss Report
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── TAB 8: REVIEWS & RATINGS ── */}
        {activeTab === "reviews" && (
          <div style={{ padding: 28 }}>
            {loadingReviews ? (
              <div style={{ padding: 40, textAlign: "center", color: "#888" }}>Loading reviews...</div>
            ) : reviews.length === 0 ? (
              <div style={{ padding: 40, textAlign: "center", color: "#888" }}>No reviews recorded.</div>
            ) : (
              <div style={{ display: "grid", gap: 14 }}>
                {reviews.map((rev) => (
                  <div
                    key={rev.id}
                    style={{
                      background: "#0a0a0a",
                      border: "1px solid #1f1f1f",
                      borderRadius: 14,
                      padding: 18,
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span style={{ color: "#facc15", fontWeight: 800 }}>{"★".repeat(rev.rating)}</span>
                        <strong>{rev.vendor_name}</strong>
                      </div>
                      <p style={{ margin: "6px 0", color: "#d4d4d8", fontSize: 13 }}>
                        "{rev.review || "No written review"}"
                      </p>
                      <div style={{ fontSize: 12, color: "#71717a" }}>
                        Question: {rev.question}{" "}
                        {rev.final_price_rwf ? `• Price: ${rev.final_price_rwf.toLocaleString()} RWF` : ""}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteReview(rev)}
                      style={{
                        background: "#450a0a",
                        border: "1px solid #991b1b",
                        color: "#f87171",
                        padding: "6px 12px",
                        borderRadius: 6,
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── TAB 9: CATEGORIES ── */}
        {activeTab === "categories" && (
          <div style={{ padding: 28 }}>
            <h3 style={{ margin: "0 0 16px", fontSize: 18, fontWeight: 800 }}>Active Platform Categories</h3>
            <p style={{ color: "#a1a1aa", fontSize: 14, marginBottom: 20 }}>
              These categories drive question filtering, vendor tags, and product listings in Kigali.
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 12 }}>
              {QUESTION_CATEGORIES.map((cat, idx) => (
                <div
                  key={idx}
                  style={{
                    background: "#0a0a0a",
                    border: "1px solid #1f1f1f",
                    borderRadius: 12,
                    padding: "16px 18px",
                    fontWeight: 700,
                    fontSize: 14,
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                  }}
                >
                  <span style={{ color: "#22c55e" }}>🏷️</span> {cat}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── TAB 10: ANALYTICS ── */}
        {activeTab === "analytics" && (
          <div style={{ padding: 28 }}>
            <h3 style={{ margin: "0 0 16px", fontSize: 18, fontWeight: 800 }}>Platform Summary & Metrics</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16 }}>
              <div style={{ background: "#0a0a0a", border: "1px solid #1f1f1f", borderRadius: 14, padding: 20 }}>
                <div style={{ color: "#a1a1aa", fontSize: 12, fontWeight: 600 }}>Total Questions Asked</div>
                <div style={{ fontSize: 28, fontWeight: 900, marginTop: 6 }}>{stats?.total_questions ?? 0}</div>
              </div>
              <div style={{ background: "#0a0a0a", border: "1px solid #1f1f1f", borderRadius: 14, padding: 20 }}>
                <div style={{ color: "#a1a1aa", fontSize: 12, fontWeight: 600 }}>Community Answers</div>
                <div style={{ fontSize: 28, fontWeight: 900, marginTop: 6 }}>{stats?.total_answers ?? 0}</div>
              </div>
              <div style={{ background: "#0a0a0a", border: "1px solid #1f1f1f", borderRadius: 14, padding: 20 }}>
                <div style={{ color: "#a1a1aa", fontSize: 12, fontWeight: 600 }}>Registered Vendors</div>
                <div style={{ fontSize: 28, fontWeight: 900, marginTop: 6 }}>{stats?.total_vendors ?? 0}</div>
              </div>
              <div style={{ background: "#0a0a0a", border: "1px solid #1f1f1f", borderRadius: 14, padding: 20 }}>
                <div style={{ color: "#a1a1aa", fontSize: 12, fontWeight: 600 }}>Pending Payments</div>
                <div style={{ fontSize: 28, fontWeight: 900, marginTop: 6, color: "#facc15" }}>
                  {stats?.pending_payments ?? 0}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 11: SETTINGS ── */}
        {activeTab === "settings" && (
          <div style={{ padding: 28 }}>
            <h3 style={{ margin: "0 0 16px", fontSize: 18, fontWeight: 800 }}>Admin Permissions & Environment</h3>
            <div style={{ background: "#0a0a0a", border: "1px solid #1f1f1f", borderRadius: 14, padding: 22 }}>
              <div style={{ marginBottom: 14 }}>
                <span style={{ color: "#a1a1aa", fontSize: 13 }}>Backend URL:</span>
                <div style={{ color: "#22c55e", fontWeight: 700, marginTop: 2 }}>{API_BASE}</div>
              </div>
              <div style={{ marginBottom: 14 }}>
                <span style={{ color: "#a1a1aa", fontSize: 13 }}>Moderator Role:</span>
                <div style={{ color: "#fff", fontWeight: 700, marginTop: 2 }}>Super Admin & Staff Enforced</div>
              </div>
              <div>
                <span style={{ color: "#a1a1aa", fontSize: 13 }}>Audit & Security:</span>
                <div style={{ color: "#a1a1aa", fontSize: 12, marginTop: 2 }}>
                  Sensitive actions (role elevation, user suspension, vendor approval) are authenticated with Token verification on Django REST Framework.
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Edit User Modal */}
        {selectedUserModal && (
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: "rgba(0,0,0,0.75)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 9999,
              padding: 20,
            }}
          >
            <div
              style={{
                background: "#121212",
                border: "1px solid #27272a",
                borderRadius: 16,
                width: "100%",
                maxWidth: 460,
                padding: 24,
                color: "#fff",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Manage @{selectedUserModal.username}</h3>
                <button
                  onClick={() => setSelectedUserModal(null)}
                  style={{ background: "none", border: "none", color: "#a1a1aa", fontSize: 20, cursor: "pointer" }}
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleSaveUserModal}>
                <div style={{ marginBottom: 14 }}>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#a1a1aa", marginBottom: 6 }}>
                    Role
                  </label>
                  <select
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "10px",
                      borderRadius: 8,
                      background: "#18181b",
                      border: "1px solid #27272a",
                      color: "#fff",
                    }}
                  >
                    <option value="Asker">Asker</option>
                    <option value="Helper">Helper</option>
                    <option value="Vendor">Vendor</option>
                    <option value="Moderator">Moderator</option>
                  </select>
                </div>

                <div style={{ marginBottom: 14 }}>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#a1a1aa", marginBottom: 6 }}>
                    Community Points
                  </label>
                  <input
                    type="number"
                    value={editPoints}
                    onChange={(e) => setEditPoints(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "10px",
                      borderRadius: 8,
                      background: "#18181b",
                      border: "1px solid #27272a",
                      color: "#fff",
                    }}
                  />
                </div>

                <div style={{ marginBottom: 20 }}>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#a1a1aa", marginBottom: 6 }}>
                    Reset Password (optional)
                  </label>
                  <input
                    type="password"
                    placeholder="Leave blank to keep current"
                    value={editPassword}
                    onChange={(e) => setEditPassword(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "10px",
                      borderRadius: 8,
                      background: "#18181b",
                      border: "1px solid #27272a",
                      color: "#fff",
                    }}
                  />
                </div>

                <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
                  <button
                    type="button"
                    onClick={() => setSelectedUserModal(null)}
                    style={{
                      background: "#27272a",
                      color: "#fff",
                      border: "none",
                      padding: "10px 16px",
                      borderRadius: 8,
                      cursor: "pointer",
                      fontWeight: 600,
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoadingId === selectedUserModal.id}
                    style={{
                      background: "#166534",
                      color: "#fff",
                      border: "none",
                      padding: "10px 18px",
                      borderRadius: 8,
                      cursor: "pointer",
                      fontWeight: 700,
                    }}
                  >
                    Save Changes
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
