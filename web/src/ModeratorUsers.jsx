import { useEffect, useState } from "react";
import { API_BASE } from "./config";

export default function ModeratorUsers() {
  const token = localStorage.getItem("baza_token");
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  // Action states
  const [updatingId, setUpdatingId] = useState(null);
  const [modalUser, setModalUser] = useState(null);
  const [editRole, setEditRole] = useState("Asker");
  const [editPoints, setEditPoints] = useState(0);
  const [editPassword, setEditPassword] = useState("");

  const loadUsers = async () => {
    try {
      setLoading(true);
      setError("");
      const params = new URLSearchParams();
      if (searchQuery.trim()) params.append("q", searchQuery.trim());
      if (roleFilter) params.append("role", roleFilter);
      if (statusFilter) params.append("status", statusFilter);

      const url = `${API_BASE}/moderator/users/?${params.toString()}`;
      const res = await fetch(url, {
        headers: { Authorization: `Token ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not load users list.");
      } else {
        setUsers(Array.isArray(data) ? data : []);
      }
    } catch {
      setError("Failed to connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) {
      window.location.href = "/login";
      return;
    }
    loadUsers();
  }, [token, roleFilter, statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    loadUsers();
  };

  const handleToggleActive = async (user) => {
    const nextStatus = !user.is_active;
    const confirmMsg = nextStatus
      ? `Reactivate account for @${user.username}?`
      : `Are you sure you want to suspend/deactivate @${user.username}? They will not be able to log in.`;

    if (!window.confirm(confirmMsg)) return;

    setUpdatingId(user.id);
    try {
      const res = await fetch(`${API_BASE}/moderator/users/${user.id}/`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Token ${token}`,
        },
        body: JSON.stringify({ is_active: nextStatus }),
      });
      const data = await res.json();
      if (res.ok) {
        setSuccess(data.message || "User status updated.");
        setUsers((prev) =>
          prev.map((u) => (u.id === user.id ? { ...u, is_active: nextStatus } : u))
        );
        setTimeout(() => setSuccess(""), 4000);
      } else {
        alert(data.error || "Failed to update user status.");
      }
    } catch {
      alert("Network error updating status.");
    } finally {
      setUpdatingId(null);
    }
  };

  const openEditModal = (user) => {
    setModalUser(user);
    setEditRole(user.role || "Asker");
    setEditPoints(user.points ?? 0);
    setEditPassword("");
  };

  const handleSaveUserChanges = async (e) => {
    e.preventDefault();
    if (!modalUser) return;

    setUpdatingId(modalUser.id);
    try {
      const payload = {
        role: editRole,
        points: Number(editPoints),
      };
      if (editPassword.trim()) {
        payload.password = editPassword.trim();
      }

      const res = await fetch(`${API_BASE}/moderator/users/${modalUser.id}/`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Token ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (res.ok) {
        setSuccess(data.message || "User updated successfully.");
        setUsers((prev) =>
          prev.map((u) =>
            u.id === modalUser.id
              ? { ...u, role: editRole, points: Number(editPoints) }
              : u
          )
        );
        setModalUser(null);
        setTimeout(() => setSuccess(""), 4000);
      } else {
        alert(data.error || "Failed to update user.");
      }
    } catch {
      alert("Network error updating user.");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteUser = async (user) => {
    const confirmation = window.prompt(
      `CAUTION: This will permanently delete @${user.username} and all associated records.\nType "${user.username}" to confirm:`
    );
    if (confirmation !== user.username) {
      if (confirmation !== null) alert("Username did not match. Deletion cancelled.");
      return;
    }

    setUpdatingId(user.id);
    try {
      const res = await fetch(`${API_BASE}/moderator/users/${user.id}/`, {
        method: "DELETE",
        headers: {
          Authorization: `Token ${token}`,
        },
      });
      const data = await res.json();
      if (res.ok) {
        setSuccess(data.message || "User deleted.");
        setUsers((prev) => prev.filter((u) => u.id !== user.id));
        setTimeout(() => setSuccess(""), 4000);
      } else {
        alert(data.error || "Failed to delete user.");
      }
    } catch {
      alert("Network error deleting user.");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div
      style={{
        fontFamily: "'Plus Jakarta Sans', sans-serif",
        background: "#faf6f0",
        minHeight: "100vh",
        padding: "40px 20px",
      }}
    >
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        {/* Top Breadcrumb & Title */}
        <div style={{ marginBottom: 20 }}>
          <a
            href="/moderator"
            style={{
              color: "#1a6a3a",
              fontWeight: 700,
              textDecoration: "none",
              fontSize: 14,
              display: "inline-block",
              marginBottom: 8,
            }}
          >
            ← Back to Moderator Verification
          </a>
          <h1 style={{ fontSize: "2rem", fontWeight: 900, color: "#1c1917", margin: "4px 0" }}>
            👥 User Management
          </h1>
          <p style={{ color: "#78716c", margin: 0 }}>
            Inspect, search, assign roles, activate/suspend, or manage all platform accounts.
          </p>
        </div>

        {/* Navigation Tabs */}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 24 }}>
          <a
            href="/moderator"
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
              background: "#1a6a3a",
              color: "#fff",
              padding: "9px 18px",
              borderRadius: 50,
              textDecoration: "none",
              fontWeight: 700,
              fontSize: 14,
              boxShadow: "0 2px 8px rgba(26,106,58,0.25)",
            }}
          >
            👥 Manage Users
          </a>
        </div>

        {/* Alerts */}
        {error && (
          <div
            style={{
              background: "#fee2e2",
              color: "#991b1b",
              padding: "12px 18px",
              borderRadius: 12,
              marginBottom: 16,
              fontWeight: 600,
            }}
          >
            {error}
          </div>
        )}

        {success && (
          <div
            style={{
              background: "#dcfce7",
              color: "#166534",
              padding: "12px 18px",
              borderRadius: 12,
              marginBottom: 16,
              fontWeight: 600,
            }}
          >
            ✓ {success}
          </div>
        )}

        {/* Filter & Search Bar */}
        <div
          style={{
            background: "#ffffff",
            padding: "18px 20px",
            borderRadius: 16,
            boxShadow: "0 2px 10px rgba(0,0,0,0.04)",
            marginBottom: 20,
            display: "flex",
            gap: 12,
            flexWrap: "wrap",
            alignItems: "center",
          }}
        >
          <form
            onSubmit={handleSearchSubmit}
            style={{ flex: "1 1 280px", display: "flex", gap: 8 }}
          >
            <input
              type="text"
              placeholder="Search by username, email, phone, name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                flex: 1,
                padding: "10px 14px",
                borderRadius: 10,
                border: "1px solid #d6d3d1",
                fontSize: 14,
                outline: "none",
              }}
            />
            <button
              type="submit"
              style={{
                background: "#1a6a3a",
                color: "#fff",
                border: "none",
                padding: "0 18px",
                borderRadius: 10,
                fontWeight: 700,
                cursor: "pointer",
                fontSize: 14,
              }}
            >
              Search
            </button>
          </form>

          {/* Role Filter */}
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            style={{
              padding: "10px 14px",
              borderRadius: 10,
              border: "1px solid #d6d3d1",
              fontSize: 14,
              background: "#fff",
              cursor: "pointer",
            }}
          >
            <option value="">All Roles</option>
            <option value="Asker">Asker</option>
            <option value="Helper">Helper</option>
            <option value="Vendor">Vendor</option>
            <option value="Moderator">Moderator</option>
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{
              padding: "10px 14px",
              borderRadius: 10,
              border: "1px solid #d6d3d1",
              fontSize: 14,
              background: "#fff",
              cursor: "pointer",
            }}
          >
            <option value="">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="inactive">Suspended / Inactive</option>
          </select>

          {(searchQuery || roleFilter || statusFilter) && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setRoleFilter("");
                setStatusFilter("");
              }}
              style={{
                background: "#f5f5f4",
                color: "#57534e",
                border: "none",
                padding: "10px 16px",
                borderRadius: 10,
                cursor: "pointer",
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              Reset Filters
            </button>
          )}
        </div>

        {/* Users Table / List */}
        {loading ? (
          <div
            style={{
              background: "#ffffff",
              padding: 40,
              borderRadius: 16,
              textAlign: "center",
              color: "#78716c",
            }}
          >
            Loading users…
          </div>
        ) : users.length === 0 ? (
          <div
            style={{
              background: "#ffffff",
              padding: 40,
              borderRadius: 16,
              textAlign: "center",
              color: "#78716c",
            }}
          >
            No users found matching your search and filters.
          </div>
        ) : (
          <div
            style={{
              background: "#ffffff",
              borderRadius: 16,
              boxShadow: "0 2px 12px rgba(0,0,0,0.05)",
              overflowX: "auto",
            }}
          >
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                textAlign: "left",
                fontSize: 14,
              }}
            >
              <thead>
                <tr style={{ background: "#f5f5f4", borderBottom: "1px solid #e7e5e4" }}>
                  <th style={{ padding: "14px 16px", fontWeight: 700, color: "#44403c" }}>User</th>
                  <th style={{ padding: "14px 16px", fontWeight: 700, color: "#44403c" }}>Role</th>
                  <th style={{ padding: "14px 16px", fontWeight: 700, color: "#44403c" }}>Points</th>
                  <th style={{ padding: "14px 16px", fontWeight: 700, color: "#44403c" }}>Vendor Status</th>
                  <th style={{ padding: "14px 16px", fontWeight: 700, color: "#44403c" }}>Joined</th>
                  <th style={{ padding: "14px 16px", fontWeight: 700, color: "#44403c" }}>Status</th>
                  <th style={{ padding: "14px 16px", fontWeight: 700, color: "#44403c", textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const isSuspended = !u.is_active;
                  const roleBadgeColor = {
                    Moderator: "#7c3aed",
                    Vendor: "#2563eb",
                    Helper: "#d97706",
                    Asker: "#4b5563",
                  }[u.role] || "#4b5563";

                  return (
                    <tr
                      key={u.id}
                      style={{
                        borderBottom: "1px solid #f0f0f0",
                        opacity: isSuspended ? 0.75 : 1,
                        background: isSuspended ? "#fff7f7" : "transparent",
                      }}
                    >
                      {/* User Info */}
                      <td style={{ padding: "14px 16px" }}>
                        <div style={{ fontWeight: 700, color: "#1c1917" }}>
                          @{u.username}
                          {u.is_staff && (
                            <span
                              style={{
                                marginLeft: 6,
                                background: "#fef3c7",
                                color: "#92400e",
                                fontSize: 10,
                                padding: "2px 6px",
                                borderRadius: 4,
                                fontWeight: 800,
                              }}
                            >
                              STAFF
                            </span>
                          )}
                        </div>
                        <div style={{ color: "#78716c", fontSize: 12 }}>
                          {u.email || "No email"}
                          {u.full_name ? ` • ${u.full_name}` : ""}
                        </div>
                        {u.phone && (
                          <div style={{ color: "#a8a29e", fontSize: 11 }}>📞 {u.phone}</div>
                        )}
                      </td>

                      {/* Role */}
                      <td style={{ padding: "14px 16px" }}>
                        <span
                          style={{
                            background: `${roleBadgeColor}15`,
                            color: roleBadgeColor,
                            padding: "4px 10px",
                            borderRadius: 6,
                            fontWeight: 700,
                            fontSize: 12,
                          }}
                        >
                          {u.role}
                        </span>
                      </td>

                      {/* Points / Level */}
                      <td style={{ padding: "14px 16px" }}>
                        <div style={{ fontWeight: 700, color: "#1c1917" }}>{u.points} pts</div>
                        <div style={{ fontSize: 12, color: "#78716c" }}>{u.helper_level}</div>
                      </td>

                      {/* Vendor Status */}
                      <td style={{ padding: "14px 16px" }}>
                        {u.vendor_status ? (
                          <div>
                            <span
                              style={{
                                fontWeight: 600,
                                fontSize: 12,
                                color:
                                  u.vendor_status === "Verified Vendor"
                                    ? "#16a34a"
                                    : u.vendor_status === "Rejected"
                                    ? "#dc2626"
                                    : "#ea580c",
                              }}
                            >
                              {u.vendor_status}
                            </span>
                            {u.vendor_business_name && (
                              <div style={{ fontSize: 11, color: "#78716c" }}>
                                {u.vendor_business_name} ({u.vendor_plan || "Free"})
                              </div>
                            )}
                          </div>
                        ) : (
                          <span style={{ color: "#a8a29e", fontSize: 12 }}>—</span>
                        )}
                      </td>

                      {/* Date Joined */}
                      <td style={{ padding: "14px 16px", color: "#78716c", fontSize: 12 }}>
                        {u.date_joined
                          ? new Date(u.date_joined).toLocaleDateString()
                          : "—"}
                      </td>

                      {/* Status */}
                      <td style={{ padding: "14px 16px" }}>
                        <span
                          style={{
                            display: "inline-block",
                            padding: "4px 8px",
                            borderRadius: 6,
                            fontSize: 12,
                            fontWeight: 700,
                            background: u.is_active ? "#dcfce7" : "#fee2e2",
                            color: u.is_active ? "#15803d" : "#b91c1c",
                          }}
                        >
                          {u.is_active ? "Active" : "Suspended"}
                        </span>
                      </td>

                      {/* Actions */}
                      <td style={{ padding: "14px 16px", textAlign: "right" }}>
                        <div
                          style={{
                            display: "flex",
                            gap: 8,
                            justifyContent: "flex-end",
                            alignItems: "center",
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => openEditModal(u)}
                            disabled={updatingId === u.id}
                            style={{
                              background: "#f0fdf4",
                              border: "1px solid #bbf7d0",
                              color: "#166534",
                              padding: "6px 12px",
                              borderRadius: 6,
                              fontWeight: 700,
                              fontSize: 12,
                              cursor: "pointer",
                            }}
                          >
                            ✏️ Edit
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleActive(u)}
                            disabled={updatingId === u.id}
                            style={{
                              background: u.is_active ? "#fff1f2" : "#f0fdf4",
                              border: u.is_active ? "1px solid #fecdd3" : "1px solid #bbf7d0",
                              color: u.is_active ? "#be123c" : "#166534",
                              padding: "6px 12px",
                              borderRadius: 6,
                              fontWeight: 700,
                              fontSize: 12,
                              cursor: "pointer",
                            }}
                          >
                            {u.is_active ? "⛔ Suspend" : "✓ Activate"}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteUser(u)}
                            disabled={updatingId === u.id}
                            title="Delete user"
                            style={{
                              background: "#fafaf9",
                              border: "1px solid #e7e5e4",
                              color: "#ef4444",
                              padding: "6px 10px",
                              borderRadius: 6,
                              fontWeight: 700,
                              fontSize: 12,
                              cursor: "pointer",
                            }}
                          >
                            🗑️
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Edit User Modal */}
        {modalUser && (
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: "rgba(0,0,0,0.5)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 9999,
              padding: 20,
            }}
          >
            <div
              style={{
                background: "#ffffff",
                borderRadius: 20,
                width: "100%",
                maxWidth: 480,
                padding: 28,
                boxShadow: "0 20px 40px rgba(0,0,0,0.2)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 16,
                }}
              >
                <h2 style={{ margin: 0, fontSize: "1.3rem", fontWeight: 800 }}>
                  Manage @{modalUser.username}
                </h2>
                <button
                  type="button"
                  onClick={() => setModalUser(null)}
                  style={{
                    background: "none",
                    border: "none",
                    fontSize: 20,
                    cursor: "pointer",
                    color: "#78716c",
                  }}
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleSaveUserChanges}>
                {/* Role */}
                <div style={{ marginBottom: 16 }}>
                  <label
                    style={{
                      display: "block",
                      fontSize: 13,
                      fontWeight: 700,
                      marginBottom: 6,
                      color: "#44403c",
                    }}
                  >
                    Role
                  </label>
                  <select
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      borderRadius: 8,
                      border: "1px solid #d6d3d1",
                      fontSize: 14,
                    }}
                  >
                    <option value="Asker">Asker (Regular user)</option>
                    <option value="Helper">Helper (Answers questions)</option>
                    <option value="Vendor">Vendor (Store / Business)</option>
                    <option value="Moderator">Moderator (Full admin access)</option>
                  </select>
                </div>

                {/* Points */}
                <div style={{ marginBottom: 16 }}>
                  <label
                    style={{
                      display: "block",
                      fontSize: 13,
                      fontWeight: 700,
                      marginBottom: 6,
                      color: "#44403c",
                    }}
                  >
                    Reputation Points
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={editPoints}
                    onChange={(e) => setEditPoints(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      borderRadius: 8,
                      border: "1px solid #d6d3d1",
                      fontSize: 14,
                    }}
                  />
                </div>

                {/* Reset Password */}
                <div style={{ marginBottom: 24 }}>
                  <label
                    style={{
                      display: "block",
                      fontSize: 13,
                      fontWeight: 700,
                      marginBottom: 6,
                      color: "#44403c",
                    }}
                  >
                    Reset Password (leave empty to keep current)
                  </label>
                  <input
                    type="password"
                    placeholder="New password (min 6 characters)"
                    value={editPassword}
                    onChange={(e) => setEditPassword(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      borderRadius: 8,
                      border: "1px solid #d6d3d1",
                      fontSize: 14,
                    }}
                  />
                </div>

                <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
                  <button
                    type="button"
                    onClick={() => setModalUser(null)}
                    style={{
                      background: "#f5f5f4",
                      color: "#57534e",
                      border: "none",
                      padding: "10px 18px",
                      borderRadius: 8,
                      fontWeight: 600,
                      cursor: "pointer",
                      fontSize: 14,
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={updatingId === modalUser.id}
                    style={{
                      background: "#1a6a3a",
                      color: "#fff",
                      border: "none",
                      padding: "10px 20px",
                      borderRadius: 8,
                      fontWeight: 700,
                      cursor: "pointer",
                      fontSize: 14,
                    }}
                  >
                    {updatingId === modalUser.id ? "Saving…" : "Save Changes"}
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
