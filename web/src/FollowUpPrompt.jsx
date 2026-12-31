import { useEffect, useState } from "react";
import { API_BASE } from "./config";

export default function FollowUpPrompt() {
    const token = localStorage.getItem("baza_token");
    const [followUps, setFollowUps] = useState([]);
    const [reporting, setReporting] = useState(null);
    const [ratingOpen, setRatingOpen] = useState(null);
    const [ratingValue, setRatingValue] = useState("5");
    const [review, setReview] = useState("");
    const [finalPrice, setFinalPrice] = useState("");

    const load = () => {
        if (!token) return;
        fetch(`${API_BASE}/follow-ups/`, {
            headers: { Authorization: `Token ${token}` },
        })
            .then((r) => r.json())
            .then((d) => setFollowUps(Array.isArray(d) ? d : []))
            .catch(() => { });
    };

    useEffect(() => {
        load();
    }, []);

    const reportOutcome = async (offerId, outcome) => {
        setReporting(offerId);
        try {
            const res = await fetch(
                `${API_BASE}/offers/${offerId}/purchase-outcome/`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Token ${token}`,
                    },
                    body: JSON.stringify({ outcome }),
                }
            );
            if (res.ok) {
                setFollowUps((list) => list.filter((o) => o.id !== offerId));
                if (outcome === "Bought") {
                    setRatingOpen(offerId);
                }
            }
        } finally {
            setReporting(null);
        }
    };

    const submitRating = async (offerId) => {
        try {
            const res = await fetch(
                `${API_BASE}/offers/${offerId}/rating/`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Token ${token}`,
                    },
                    body: JSON.stringify({
                        rating: Number(ratingValue),
                        review: review.trim(),
                        final_price_rwf: finalPrice ? Number(finalPrice) : null,
                    }),
                }
            );
            if (res.ok) {
                setRatingOpen(null);
                setRatingValue("5");
                setReview("");
                setFinalPrice("");
                load();
            }
        } catch {
            // ignore
        }
    };

    if (followUps.length === 0) return null;

    return (
        <div style={{ marginBottom: 24 }}>
            {followUps.map((offer) => (
                <div
                    key={offer.id}
                    style={{
                        background: "var(--surface)",
                        border: "1px solid var(--line)",
                        borderRadius: "var(--r-md)",
                        padding: "var(--s-6)",
                        marginBottom: "var(--s-3)",
                        fontFamily: "var(--font-body)",
                    }}
                >
                    <p style={{ margin: "0 0 8px", fontWeight: 800, fontSize: 15, color: "var(--text)" }}>
                        💬 Did you buy from {offer.vendor_name}?
                    </p>
                    <p style={{ margin: "0 0 12px", fontSize: 14, color: "var(--text-muted)" }}>
                        You asked: <em>{offer.question}</em>
                    </p>

                    <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                        <button
                            onClick={() => reportOutcome(offer.id, "Bought")}
                            disabled={reporting === offer.id}
                            style={{
                                background: "var(--accent)",
                                color: "#fff",
                                border: "none",
                                borderRadius: 50,
                                padding: "8px 18px",
                                fontWeight: 700,
                                cursor: "pointer",
                                fontSize: 14,
                            }}
                        >
                            ✓ Yes, I bought
                        </button>
                        <button
                            onClick={() => reportOutcome(offer.id, "Did not buy")}
                            disabled={reporting === offer.id}
                            style={{
                                background: "#f3f4f6",
                                color: "#374151",
                                border: "none",
                                borderRadius: 50,
                                padding: "8px 18px",
                                fontWeight: 600,
                                cursor: "pointer",
                                fontSize: 14,
                            }}
                        >
                            ✕ No
                        </button>
                        <button
                            onClick={() => reportOutcome(offer.id, "Still deciding")}
                            disabled={reporting === offer.id}
                            style={{
                                background: "var(--surface-subtle)",
                                color: "var(--text)",
                                border: "none",
                                borderRadius: 50,
                                padding: "8px 18px",
                                fontWeight: 600,
                                cursor: "pointer",
                                fontSize: 14,
                            }}
                        >
                            ⏳ Still deciding
                        </button>
                    </div>

                    {/* Rating modal for "Yes" answers */}
                    {ratingOpen === offer.id && (
                        <div
                            style={{
                                marginTop: 16,
                                paddingTop: 16,
                                borderTop: "1px solid var(--line)",
                            }}
                        >
                            <p style={{ margin: "0 0 10px", fontWeight: 700, fontSize: 14 }}>
                                Rate {offer.vendor_name}
                            </p>

                            <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
                                {[1, 2, 3, 4, 5].map((n) => (
                                    <button
                                        key={n}
                                        type="button"
                                        onClick={() => setRatingValue(String(n))}
                                        style={{
                                            background: Number(ratingValue) >= n ? "#f59e0b" : "#e5e7eb",
                                            color: "#fff",
                                            border: "none",
                                            borderRadius: 6,
                                            width: 36,
                                            height: 36,
                                            fontWeight: 700,
                                            cursor: "pointer",
                                        }}
                                    >
                                        {n}
                                    </button>
                                ))}
                            </div>

                            <textarea
                                value={review}
                                onChange={(e) => setReview(e.target.value)}
                                rows={2}
                                placeholder="Short review (optional)"
                                style={{
                                    width: "100%",
                                    padding: 8,
                                    borderRadius: 8,
                                    border: "1px solid #ddd",
                                    marginBottom: 10,
                                    fontFamily: "inherit",
                                    fontSize: 14,
                                }}
                            />

                            <input
                                type="number"
                                value={finalPrice}
                                onChange={(e) => setFinalPrice(e.target.value)}
                                placeholder="Final price (RWF, optional, anonymous)"
                                style={{
                                    width: "100%",
                                    padding: 8,
                                    borderRadius: 8,
                                    border: "1px solid #ddd",
                                    marginBottom: 10,
                                    boxSizing: "border-box",
                                    fontSize: 14,
                                }}
                            />

                            <button
                                type="button"
                                onClick={() => submitRating(offer.id)}
                                style={{
                                    background: "#1a6a3a",
                                    color: "#fff",
                                    border: "none",
                                    borderRadius: 50,
                                    padding: "8px 20px",
                                    fontWeight: 700,
                                    cursor: "pointer",
                                    fontSize: 14,
                                }}
                            >
                                Submit rating
                            </button>
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
}