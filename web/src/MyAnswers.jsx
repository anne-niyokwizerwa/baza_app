import { useEffect, useState } from "react";

const API_BASE = "http://127.0.0.1:8000/api";

export default function MyAnswers() {
    const token = localStorage.getItem("baza_token");
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!token) {
            window.location.href = "/login";
            return;
        }
        fetch(`${API_BASE}/my-answers/`, {
            headers: { Authorization: `Token ${token}` },
        })
            .then((r) => r.json())
            .then((d) => {
                if (d && d.answers) setData(d);
                else setError(d.error || "Could not load answers.");
            })
            .catch(() => setError("Could not connect."))
            .finally(() => setLoading(false));
    }, [token]);

    if (loading) {
        return (
            <div style={{ padding: 40, fontFamily: "Plus Jakarta Sans, sans-serif" }}>
                Loading your answers…
            </div>
        );
    }

    if (error) {
        return (
            <div style={{ padding: 40, fontFamily: "Plus Jakarta Sans, sans-serif" }}>
                <p style={{ color: "#991b1b" }}>{error}</p>
                <a href="/login" style={{ color: "#1a6a3a" }}>Log in →</a>
            </div>
        );
    }

    const { answers, summary } = data;

    return (
        <div
            style={{
                fontFamily: "'Plus Jakarta Sans', sans-serif",
                background: "#faf6f0",
                minHeight: "100vh",
                padding: "40px 24px",
            }}
        >
            <div style={{ maxWidth: 800, margin: "0 auto" }}>
                <h1 style={{ fontSize: "2rem", fontWeight: 900, marginBottom: 8 }}>
                    My Answers
                </h1>
                <p style={{ color: "#666", marginBottom: 24 }}>
                    Every answer you've given on Baza.
                </p>

                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
                        gap: 12,
                        marginBottom: 24,
                    }}
                >
                    <Stat label="📝 Total answers" value={summary.total_answers} />
                    <Stat label="👍 Total upvotes" value={summary.total_upvotes} />
                    <Stat label="⭐ Best answers" value={summary.total_best_answers} />
                </div>

                {answers.length === 0 ? (
                    <div
                        style={{
                            background: "#fff",
                            border: "1px solid #eee",
                            borderRadius: 16,
                            padding: 48,
                            textAlign: "center",
                            color: "#666",
                        }}
                    >
                        <p style={{ marginBottom: 12 }}>
                            You haven't answered any questions yet.
                        </p>
                        <a
                            href="/"
                            style={{
                                display: "inline-block",
                                background: "#d97706",
                                color: "#fff",
                                padding: "10px 24px",
                                borderRadius: 50,
                                textDecoration: "none",
                                fontWeight: 700,
                            }}
                        >
                            Find a question to answer
                        </a>
                    </div>
                ) : (
                    answers.map((a) => (
                        <div
                            key={a.id}
                            style={{
                                background: "#fff",
                                border: "1px solid #eee",
                                borderRadius: 12,
                                padding: 16,
                                marginBottom: 12,
                            }}
                        >
                            <div
                                style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    alignItems: "flex-start",
                                    marginBottom: 8,
                                    gap: 10,
                                }}
                            >
                                <a
                                    href={`/?q=${a.question_id}`}
                                    style={{
                                        fontSize: 14,
                                        fontWeight: 700,
                                        color: "#1a1a1a",
                                        textDecoration: "none",
                                    }}
                                >
                                    {a.question_text}
                                </a>
                                {a.is_best && (
                                    <span
                                        style={{
                                            background: "#fef3c7",
                                            color: "#92400e",
                                            fontSize: 11,
                                            fontWeight: 700,
                                            padding: "2px 8px",
                                            borderRadius: 20,
                                            whiteSpace: "nowrap",
                                        }}
                                    >
                                        ⭐ Best
                                    </span>
                                )}
                            </div>

                            <p
                                style={{
                                    fontSize: 14,
                                    color: "#444",
                                    margin: "8px 0",
                                    lineHeight: 1.5,
                                }}
                            >
                                {a.answer}
                            </p>

                            {a.price_rwf != null && (
                                <p
                                    style={{
                                        fontSize: 13,
                                        color: "#065f46",
                                        background: "#ecfdf5",
                                        padding: "4px 10px",
                                        borderRadius: 6,
                                        display: "inline-block",
                                        margin: "4px 0",
                                    }}
                                >
                                    💰 {a.price_rwf.toLocaleString()} RWF
                                    {a.place_seen && ` · 📍 ${a.place_seen}`}
                                </p>
                            )}

                            <div
                                style={{
                                    display: "flex",
                                    gap: 16,
                                    fontSize: 12,
                                    color: "#888",
                                    marginTop: 8,
                                    flexWrap: "wrap",
                                }}
                            >
                                <span>👍 {a.upvotes} upvotes</span>
                                {a.confirmations > 0 && (
                                    <span>✓ {a.confirmations} confirmations</span>
                                )}
                                <span>📍 {a.area}</span>
                                <span>{new Date(a.created_at).toLocaleDateString()}</span>
                            </div>
                        </div>
                    ))
                )}

                <a
                    href="/"
                    style={{
                        display: "inline-block",
                        marginTop: 24,
                        color: "#1a6a3a",
                        textDecoration: "none",
                        fontWeight: 600,
                    }}
                >
                    ← Back to Baza
                </a>
            </div>
        </div>
    );
}

function Stat({ label, value }) {
    return (
        <div
            style={{
                background: "#fff",
                border: "1px solid #eee",
                borderRadius: 12,
                padding: "14px 16px",
            }}
        >
            <p style={{ margin: 0, fontSize: 12, color: "#888" }}>{label}</p>
            <p
                style={{
                    margin: "4px 0 0",
                    fontSize: 24,
                    fontWeight: 800,
                    color: "#1a1a1a",
                }}
            >
                {value}
            </p>
        </div>
    );
}