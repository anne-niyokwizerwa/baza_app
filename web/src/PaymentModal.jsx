import { useState } from "react";

const API_BASE = "http://127.0.0.1:8000/api";

const PRICES = { basic: 5000, pro: 15000 };

function normalizePlan(p) {
    const s = (p || "basic").toString().toLowerCase();
    return s === "pro" ? "pro" : "basic";
}

export default function PaymentModal({ currentPlan, onClose, onSuccess }) {
    const token = localStorage.getItem("baza_token");

    const [plan, setPlan] = useState(normalizePlan(currentPlan));
    const [phoneNumber, setPhoneNumber] = useState("");
    const [transactionId, setTransactionId] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [message, setMessage] = useState("");

    const amount = PRICES[plan] ?? 5000;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setMessage("");

        try {
            const res = await fetch(`${API_BASE}/vendor/payments/`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Token ${token}`,
                },
                body: JSON.stringify({
                    plan,
                    phone_number: phoneNumber.trim(),
                    transaction_id: transactionId.trim(),
                }),
            });
            const data = await res.json();

            if (res.ok) {
                setMessage("Payment submitted. A moderator will verify it shortly.");
                setTimeout(() => {
                    onSuccess && onSuccess();
                    onClose();
                }, 1200);
            } else {
                setMessage(data.error || "Could not submit payment.");
            }
        } catch {
            setMessage("Could not connect to the Baza server.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div
            onClick={onClose}
            style={{
                position: "fixed",
                inset: 0,
                background: "rgba(0,0,0,.4)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                zIndex: 1000,
                padding: 20,
            }}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                style={{
                    background: "#fff",
                    borderRadius: 16,
                    padding: 28,
                    maxWidth: 480,
                    width: "100%",
                    fontFamily: "'Plus Jakarta Sans', sans-serif",
                }}
            >
                <h2 style={{ margin: "0 0 8px", fontSize: 22 }}>Pay with MoMo</h2>
                <p style={{ color: "#666", fontSize: 14, margin: "0 0 20px" }}>
                    Send the amount to the Baza MoMo number, then paste the transaction ID
                    from your SMS.
                </p>

                <div
                    style={{
                        background: "#ecfdf5",
                        border: "1px solid #a7f3d0",
                        color: "#065f46",
                        padding: 16,
                        borderRadius: 12,
                        marginBottom: 20,
                        fontSize: 14,
                        lineHeight: 1.7,
                    }}
                >
                    <strong>Step 1.</strong> Dial <code>*182#</code> on your phone.<br />
                    <strong>Step 2.</strong> Send to <strong>078-XXX-XXXX</strong> (Baza — Domari Ltd).<br />
                    <strong>Step 3.</strong> Copy the transaction ID from your confirmation SMS.
                </div>

                <form onSubmit={handleSubmit}>
                    <label style={{ display: "block", fontWeight: 600, fontSize: 14, marginBottom: 6 }}>
                        Plan
                    </label>
                    <select
                        value={plan}
                        onChange={(e) => setPlan(e.target.value)}
                        style={{
                            width: "100%",
                            padding: 10,
                            borderRadius: 8,
                            border: "1px solid #ddd",
                            marginBottom: 16,
                        }}
                    >
                        <option value="basic">Basic — 5,000 RWF / month</option>
                        <option value="pro">Pro — 15,000 RWF / month</option>
                    </select>

                    <div
                        style={{
                            background: "#fef3c7",
                            color: "#92400e",
                            padding: 10,
                            borderRadius: 8,
                            fontSize: 13,
                            marginBottom: 16,
                        }}
                    >
                        Amount to send: <strong>{amount.toLocaleString()} RWF</strong>
                    </div>

                    <label style={{ display: "block", fontWeight: 600, fontSize: 14, marginBottom: 6 }}>
                        Your MoMo phone number
                    </label>
                    <input
                        type="tel"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        placeholder="078XXXXXXX"
                        required
                        style={{
                            width: "100%",
                            padding: 10,
                            borderRadius: 8,
                            border: "1px solid #ddd",
                            marginBottom: 16,
                        }}
                    />

                    <label style={{ display: "block", fontWeight: 600, fontSize: 14, marginBottom: 6 }}>
                        Transaction ID from SMS
                    </label>
                    <input
                        type="text"
                        value={transactionId}
                        onChange={(e) => setTransactionId(e.target.value)}
                        placeholder="Example: MP240928.1532.A12345"
                        required
                        style={{
                            width: "100%",
                            padding: 10,
                            borderRadius: 8,
                            border: "1px solid #ddd",
                            marginBottom: 16,
                        }}
                    />

                    {message && (
                        <p
                            style={{
                                fontSize: 13,
                                color: message.includes("submitted") ? "#1a6a3a" : "#b91c1c",
                                marginBottom: 12,
                            }}
                        >
                            {message}
                        </p>
                    )}

                    <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
                        <button
                            type="button"
                            onClick={onClose}
                            style={{
                                background: "#f3f4f6",
                                border: "none",
                                borderRadius: 50,
                                padding: "10px 20px",
                                fontWeight: 600,
                                cursor: "pointer",
                            }}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={submitting}
                            style={{
                                background: "#d97706",
                                color: "#fff",
                                border: "none",
                                borderRadius: 50,
                                padding: "10px 24px",
                                fontWeight: 700,
                                cursor: "pointer",
                            }}
                        >
                            {submitting ? "Submitting…" : "Submit payment"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}