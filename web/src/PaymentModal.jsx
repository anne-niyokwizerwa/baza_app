import { useState } from "react";
import { API_BASE } from "./config";

const PRICES = { basic: 5000, pro: 15000 };

function normalizePlan(p) {
    const s = (p || "basic").toString().toLowerCase();
    return s === "pro" ? "pro" : "basic";
}

export default function PaymentModal({ currentPlan, onClose, onSuccess }) {
    const token = localStorage.getItem("baza_token");

    const [plan, setPlan] = useState(normalizePlan(currentPlan));
    const [phoneNumber, setPhoneNumber] = useState("");
    const [mode, setMode] = useState("instant"); // 'instant' (automated MoMo USSD) or 'manual' (SMS Transaction ID)

    // Manual mode state
    const [transactionId, setTransactionId] = useState("");

    // Instant MoMo state
    const [step, setStep] = useState("input"); // 'input' -> 'prompting' -> 'success'
    const [pendingPayment, setPendingPayment] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [message, setMessage] = useState("");
    const [verifying, setVerifying] = useState(false);

    const amount = PRICES[plan] ?? 5000;

    // Automated MoMo Initiation
    const handleInitiateMoMo = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setMessage("");

        try {
            const res = await fetch(`${API_BASE}/vendor/payments/momo/initiate/`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Token ${token}`,
                },
                body: JSON.stringify({
                    plan,
                    phone_number: phoneNumber.trim(),
                }),
            });
            const data = await res.json();

            if (res.ok && data.success) {
                setPendingPayment(data);
                setStep("prompting");
            } else {
                setMessage(data.error || "Could not initiate Mobile Money push. Check your phone number.");
            }
        } catch {
            setMessage("Could not connect to the Bazaa server.");
        } finally {
            setSubmitting(false);
        }
    };

    // Instant MoMo Confirm / Simulate PIN verification
    const handleConfirmMoMo = async () => {
        if (!pendingPayment?.payment_id) return;
        setVerifying(true);
        setMessage("");

        try {
            const res = await fetch(`${API_BASE}/vendor/payments/momo/${pendingPayment.payment_id}/verify/`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Token ${token}`,
                },
            });
            const data = await res.json();

            if (res.ok && data.status === "approved") {
                setStep("success");
                setMessage(data.message || "Plan activated successfully!");
                setTimeout(() => {
                    onSuccess && onSuccess();
                    onClose();
                }, 1800);
            } else {
                setMessage(data.error || "Payment verification failed. Please check your phone.");
            }
        } catch {
            setMessage("Network error verifying payment.");
        } finally {
            setVerifying(false);
        }
    };

    // Manual SMS submission fallback
    const handleManualSubmit = async (e) => {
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
                }, 1400);
            } else {
                setMessage(data.error || "Could not submit payment.");
            }
        } catch {
            setMessage("Could not connect to the Bazaa server.");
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
                background: "rgba(15, 23, 42, 0.65)",
                backdropFilter: "blur(4px)",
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
                    borderRadius: 20,
                    padding: 30,
                    maxWidth: 500,
                    width: "100%",
                    fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
                    boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)",
                }}
            >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span style={{ fontSize: 24 }}>📱</span>
                        <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: "#0f172a" }}>
                            Mobile Money Checkout
                        </h2>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        style={{ background: "transparent", border: "none", fontSize: 20, cursor: "pointer", color: "#64748b" }}
                    >
                        ✕
                    </button>
                </div>

                <p style={{ color: "#64748b", fontSize: 14, margin: "0 0 18px", lineHeight: 1.4 }}>
                    Upgrade your vendor subscription to unlock higher offer limits and priority buyer reach.
                </p>

                {/* Mode Switcher Tabs */}
                {step === "input" && (
                    <div
                        style={{
                            display: "flex",
                            background: "#f1f5f9",
                            borderRadius: 12,
                            padding: 4,
                            marginBottom: 20,
                        }}
                    >
                        <button
                            type="button"
                            onClick={() => setMode("instant")}
                            style={{
                                flex: 1,
                                padding: "8px 12px",
                                border: "none",
                                borderRadius: 9,
                                fontSize: 13,
                                fontWeight: 700,
                                cursor: "pointer",
                                background: mode === "instant" ? "#fff" : "transparent",
                                color: mode === "instant" ? "#0f172a" : "#64748b",
                                boxShadow: mode === "instant" ? "0 2px 6px rgba(0,0,0,0.06)" : "none",
                            }}
                        >
                            ⚡ Instant USSD Push (Recommended)
                        </button>
                        <button
                            type="button"
                            onClick={() => setMode("manual")}
                            style={{
                                flex: 1,
                                padding: "8px 12px",
                                border: "none",
                                borderRadius: 9,
                                fontSize: 13,
                                fontWeight: 700,
                                cursor: "pointer",
                                background: mode === "manual" ? "#fff" : "transparent",
                                color: mode === "manual" ? "#0f172a" : "#64748b",
                                boxShadow: mode === "manual" ? "0 2px 6px rgba(0,0,0,0.06)" : "none",
                            }}
                        >
                            Manual SMS Ref
                        </button>
                    </div>
                )}

                {/* STEP 1: INPUT FORM */}
                {step === "input" && mode === "instant" && (
                    <form onSubmit={handleInitiateMoMo}>
                        <label style={{ display: "block", fontWeight: 700, fontSize: 13, marginBottom: 6, color: "#334155" }}>
                            Select Subscription Plan
                        </label>
                        <select
                            value={plan}
                            onChange={(e) => setPlan(e.target.value)}
                            style={{
                                width: "100%",
                                padding: "12px 14px",
                                borderRadius: 10,
                                border: "1px solid #cbd5e1",
                                marginBottom: 14,
                                fontSize: 15,
                                background: "#fff",
                            }}
                        >
                            <option value="basic">Basic — 5,000 RWF / month (10 offers/day)</option>
                            <option value="pro">Pro — 15,000 RWF / month (40 offers/day + Verified)</option>
                        </select>

                        <div
                            style={{
                                background: "#fffbeb",
                                border: "1px solid #fde68a",
                                color: "#92400e",
                                padding: "12px 16px",
                                borderRadius: 10,
                                fontSize: 14,
                                marginBottom: 16,
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                            }}
                        >
                            <span>Total due:</span>
                            <strong style={{ fontSize: 18, color: "#b45309" }}>{amount.toLocaleString()} RWF</strong>
                        </div>

                        <label style={{ display: "block", fontWeight: 700, fontSize: 13, marginBottom: 6, color: "#334155" }}>
                            MTN or Airtel Money Phone Number
                        </label>
                        <input
                            type="tel"
                            value={phoneNumber}
                            onChange={(e) => setPhoneNumber(e.target.value)}
                            placeholder="e.g. 078XXXXXXX or 073XXXXXXX"
                            required
                            style={{
                                width: "100%",
                                padding: "12px 14px",
                                borderRadius: 10,
                                border: "1px solid #cbd5e1",
                                fontSize: 15,
                                marginBottom: 18,
                                boxSizing: "border-box",
                            }}
                        />

                        {message && (
                            <p style={{ fontSize: 13, color: "#b91c1c", marginBottom: 12 }}>
                                {message}
                            </p>
                        )}

                        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
                            <button
                                type="button"
                                onClick={onClose}
                                style={{
                                    background: "#f1f5f9",
                                    border: "none",
                                    borderRadius: 10,
                                    padding: "12px 20px",
                                    fontWeight: 600,
                                    cursor: "pointer",
                                    color: "#475569",
                                }}
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={submitting}
                                style={{
                                    background: "#25D366",
                                    color: "#fff",
                                    border: "none",
                                    borderRadius: 10,
                                    padding: "12px 24px",
                                    fontWeight: 700,
                                    cursor: "pointer",
                                    boxShadow: "0 4px 12px rgba(37, 211, 102, 0.3)",
                                }}
                            >
                                {submitting ? "Initiating Push…" : "Send MoMo USSD Prompt →"}
                            </button>
                        </div>
                    </form>
                )}

                {/* STEP 2: USSD PROMPT SENT & CONFIRMATION */}
                {step === "prompting" && pendingPayment && (
                    <div style={{ textAlign: "center", padding: "10px 0" }}>
                        <div style={{ fontSize: 48, marginBottom: 12 }}>📲</div>
                        <h3 style={{ margin: "0 0 8px", fontSize: 19, fontWeight: 800, color: "#0f172a" }}>
                            MoMo Prompt Dispatched!
                        </h3>
                        <p style={{ color: "#475569", fontSize: 14, margin: "0 0 16px" }}>
                            We have sent a USSD payment request of <strong>{amount.toLocaleString()} RWF</strong> to{" "}
                            <strong>{phoneNumber}</strong>.
                        </p>

                        <div
                            style={{
                                background: "#f0fdf4",
                                border: "1px solid #bbf7d0",
                                color: "#166534",
                                padding: "14px 16px",
                                borderRadius: 12,
                                fontSize: 13,
                                textAlign: "left",
                                lineHeight: 1.6,
                                marginBottom: 20,
                            }}
                        >
                            <strong>Ref ID:</strong> <code>{pendingPayment.ref_id}</code><br />
                            <strong>1.</strong> Check your phone screen for the MTN/Airtel prompt.<br />
                            <strong>2.</strong> Enter your Mobile Money PIN to approve.<br />
                            <strong>3.</strong> Once approved on your phone, click the button below to instantly activate your plan.
                        </div>

                        {message && (
                            <p style={{ fontSize: 13, color: message.includes("Success") ? "#16a34a" : "#b91c1c", marginBottom: 14 }}>
                                {message}
                            </p>
                        )}

                        <div style={{ display: "flex", gap: 10 }}>
                            <button
                                type="button"
                                onClick={() => setStep("input")}
                                style={{
                                    flex: 1,
                                    background: "#f1f5f9",
                                    border: "none",
                                    borderRadius: 10,
                                    padding: "12px",
                                    fontWeight: 600,
                                    cursor: "pointer",
                                    color: "#475569",
                                }}
                            >
                                ← Back
                            </button>
                            <button
                                type="button"
                                onClick={handleConfirmMoMo}
                                disabled={verifying}
                                style={{
                                    flex: 2,
                                    background: "#16a34a",
                                    color: "#fff",
                                    border: "none",
                                    borderRadius: 10,
                                    padding: "12px",
                                    fontWeight: 700,
                                    cursor: "pointer",
                                    boxShadow: "0 4px 12px rgba(22, 163, 74, 0.3)",
                                }}
                            >
                                {verifying ? "Verifying & Activating…" : "✓ I Have Approved on My Phone"}
                            </button>
                        </div>
                    </div>
                )}

                {/* STEP 3: SUCCESS STATE */}
                {step === "success" && (
                    <div style={{ textAlign: "center", padding: "20px 0" }}>
                        <div style={{ fontSize: 50, marginBottom: 12 }}>🎉</div>
                        <h3 style={{ margin: "0 0 6px", fontSize: 20, fontWeight: 800, color: "#166534" }}>
                            Plan Activated!
                        </h3>
                        <p style={{ color: "#475569", fontSize: 14, margin: 0 }}>
                            {message || "Your vendor subscription has been extended. Enjoy higher offer limits!"}
                        </p>
                    </div>
                )}

                {/* MANUAL SMS REFERENCE FALLBACK */}
                {step === "input" && mode === "manual" && (
                    <form onSubmit={handleManualSubmit}>
                        <div
                            style={{
                                background: "#ecfdf5",
                                border: "1px solid #a7f3d0",
                                color: "#065f46",
                                padding: 14,
                                borderRadius: 10,
                                marginBottom: 16,
                                fontSize: 13,
                                lineHeight: 1.6,
                            }}
                        >
                            <strong>Step 1.</strong> Dial <code>*182#</code> on your phone.<br />
                            <strong>Step 2.</strong> Send <strong>{amount.toLocaleString()} RWF</strong> to <strong>078-831-2345</strong> (Bazaa Rwanda).<br />
                            <strong>Step 3.</strong> Paste your MoMo transaction ID below.
                        </div>

                        <label style={{ display: "block", fontWeight: 700, fontSize: 13, marginBottom: 6, color: "#334155" }}>
                            Plan
                        </label>
                        <select
                            value={plan}
                            onChange={(e) => setPlan(e.target.value)}
                            style={{
                                width: "100%",
                                padding: "10px 12px",
                                borderRadius: 8,
                                border: "1px solid #cbd5e1",
                                marginBottom: 12,
                                fontSize: 14,
                            }}
                        >
                            <option value="basic">Basic — 5,000 RWF / month</option>
                            <option value="pro">Pro — 15,000 RWF / month</option>
                        </select>

                        <label style={{ display: "block", fontWeight: 700, fontSize: 13, marginBottom: 6, color: "#334155" }}>
                            Sender MoMo Phone Number
                        </label>
                        <input
                            type="tel"
                            value={phoneNumber}
                            onChange={(e) => setPhoneNumber(e.target.value)}
                            placeholder="078XXXXXXX"
                            required
                            style={{
                                width: "100%",
                                padding: "10px 12px",
                                borderRadius: 8,
                                border: "1px solid #cbd5e1",
                                marginBottom: 12,
                                fontSize: 14,
                                boxSizing: "border-box",
                            }}
                        />

                        <label style={{ display: "block", fontWeight: 700, fontSize: 13, marginBottom: 6, color: "#334155" }}>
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
                                padding: "10px 12px",
                                borderRadius: 8,
                                border: "1px solid #cbd5e1",
                                marginBottom: 14,
                                fontSize: 14,
                                boxSizing: "border-box",
                            }}
                        />

                        {message && (
                            <p style={{ fontSize: 13, color: message.includes("submitted") ? "#16a34a" : "#b91c1c", marginBottom: 12 }}>
                                {message}
                            </p>
                        )}

                        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
                            <button
                                type="button"
                                onClick={onClose}
                                style={{
                                    background: "#f1f5f9",
                                    border: "none",
                                    borderRadius: 10,
                                    padding: "10px 18px",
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
                                    borderRadius: 10,
                                    padding: "10px 22px",
                                    fontWeight: 700,
                                    cursor: "pointer",
                                }}
                            >
                                {submitting ? "Submitting…" : "Submit Manual Record"}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
}