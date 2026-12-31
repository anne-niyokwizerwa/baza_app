import { useEffect, useState } from "react";
import { API_BASE } from "./config";

export default function ModeratorPayments() {
    const token = localStorage.getItem("baza_token");
    const [payments, setPayments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadPayments = async () => {
        try {
            const res = await fetch(`${API_BASE}/moderator/payments/`, {
                headers: { Authorization: `Token ${token}` },
            });
            const data = await res.json();
            if (!res.ok) {
                setError(data.error || "Could not load payments.");
            } else {
                setPayments(data);
            }
        } catch {
            setError("Could not connect to the Bazaa server.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!token) {
            window.location.href = "/login";
            return;
        }
        loadPayments();
    }, [token]);

    const review = async (paymentId, action) => {
        const notes = action === "reject"
            ? window.prompt("Reason for rejection (optional):", "") || ""
            : "";

        const res = await fetch(`${API_BASE}/moderator/payments/${paymentId}/`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Token ${token}`,
            },
            body: JSON.stringify({ action, notes }),
        });
        const data = await res.json();
        if (res.ok) {
            loadPayments();
        } else {
            alert(data.error || "Could not review payment.");
        }
    };

    if (loading) return <div style={{ padding: 40 }}>Loading…</div>;

    return (
        <div
            style={{
                fontFamily: "'Plus Jakarta Sans', sans-serif",
                background: "#faf6f0",
                minHeight: "100vh",
                padding: "40px 24px",
            }}
        >
            <div style={{ maxWidth: 960, margin: "0 auto" }}>
                <h1 style={{ fontSize: "2rem", fontWeight: 900 }}>Payment Reviews</h1>
                <p style={{ color: "#666", marginBottom: 20 }}>
                    Verify MoMo transactions and approve vendor plans.
                </p>

                {/* ── MODERATOR NAVIGATION TABS ── */}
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
                            background: "#1a6a3a",
                            color: "#fff",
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

                {error && (
                    <div
                        style={{
                            background: "#fee2e2",
                            color: "#991b1b",
                            padding: 12,
                            borderRadius: 10,
                            marginBottom: 16,
                        }}
                    >
                        {error}
                    </div>
                )}

                {payments.length === 0 ? (
                    <p>No payments submitted yet.</p>
                ) : (
                    payments.map((p) => (
                        <div
                            key={p.id}
                            style={{
                                background: "#fff",
                                borderRadius: 12,
                                padding: 20,
                                marginBottom: 12,
                                boxShadow: "0 2px 8px rgba(0,0,0,.05)",
                            }}
                        >
                            <div
                                style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    alignItems: "flex-start",
                                    marginBottom: 10,
                                }}
                            >
                                <div>
                                    <strong style={{ fontSize: 16 }}>{p.vendor_name}</strong>
                                    <span style={{ color: "#888", marginLeft: 8 }}>
                                        @{p.vendor_username}
                                    </span>
                                    <div style={{ color: "#666", fontSize: 14, marginTop: 4 }}>
                                        Plan: <b>{p.plan.toUpperCase()}</b> ·{" "}
                                        {p.amount_rwf.toLocaleString()} RWF
                                    </div>
                                </div>
                                <span
                                    style={{
                                        padding: "4px 12px",
                                        borderRadius: 20,
                                        fontSize: 12,
                                        fontWeight: 700,
                                        background:
                                            p.status === "approved"
                                                ? "#d1fae5"
                                                : p.status === "rejected"
                                                    ? "#fee2e2"
                                                    : "#fef3c7",
                                        color:
                                            p.status === "approved"
                                                ? "#065f46"
                                                : p.status === "rejected"
                                                    ? "#991b1b"
                                                    : "#92400e",
                                    }}
                                >
                                    {p.status.toUpperCase()}
                                </span>
                            </div>

                            <div
                                style={{
                                    background: "#f9fafb",
                                    borderRadius: 8,
                                    padding: 12,
                                    fontSize: 13,
                                    color: "#333",
                                    marginBottom: 12,
                                }}
                            >
                                <div>
                                    <b>Phone:</b> {p.phone_number}
                                </div>
                                <div>
                                    <b>Transaction ID:</b>{" "}
                                    <code
                                        style={{
                                            background: "#fff",
                                            padding: "2px 6px",
                                            borderRadius: 4,
                                        }}
                                    >
                                        {p.transaction_id}
                                    </code>
                                </div>
                                <div>
                                    <b>Submitted:</b>{" "}
                                    {new Date(p.submitted_at).toLocaleString()}
                                </div>
                                {p.reviewed_at && (
                                    <div>
                                        <b>Reviewed:</b>{" "}
                                        {new Date(p.reviewed_at).toLocaleString()} by{" "}
                                        {p.reviewed_by}
                                    </div>
                                )}
                                {p.notes && (
                                    <div>
                                        <b>Notes:</b> {p.notes}
                                    </div>
                                )}
                            </div>

                            {p.status === "pending" && (
                                <div style={{ display: "flex", gap: 10 }}>
                                    <button
                                        onClick={() => review(p.id, "approve")}
                                        style={{
                                            background: "#1a6a3a",
                                            color: "#fff",
                                            border: "none",
                                            borderRadius: 50,
                                            padding: "10px 20px",
                                            fontWeight: 700,
                                            cursor: "pointer",
                                        }}
                                    >
                                        ✓ Approve
                                    </button>
                                    <button
                                        onClick={() => review(p.id, "reject")}
                                        style={{
                                            background: "#fee2e2",
                                            color: "#991b1b",
                                            border: "none",
                                            borderRadius: 50,
                                            padding: "10px 20px",
                                            fontWeight: 700,
                                            cursor: "pointer",
                                        }}
                                    >
                                        ✕ Reject
                                    </button>
                                </div>
                            )}
                        </div>
                    ))
                )}

                <a
                    href="/moderator"
                    style={{
                        display: "inline-block",
                        marginTop: 24,
                        color: "#1a6a3a",
                        fontWeight: 600,
                        textDecoration: "none",
                    }}
                >
                    ← Back to Moderator panel
                </a>
            </div>
        </div>
    );
}