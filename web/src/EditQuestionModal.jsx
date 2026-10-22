import { useState } from "react";

const API_BASE = "http://127.0.0.1:8000/api";

export default function EditQuestionModal({ question, onClose, onSaved }) {
    const token = localStorage.getItem("baza_token");

    const [text, setText] = useState(question.question);
    const [category, setCategory] = useState(question.category);
    const [area, setArea] = useState(question.area);
    const [budget, setBudget] = useState(question.budget_rwf || "");
    const [offersAllowed, setOffersAllowed] = useState(
        question.offers_allowed !== false
    );
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [message, setMessage] = useState("");

    const categories = [
        "Prices",
        "Where to buy",
        "Transport",
        "Housing",
        "Services",
        "How to…",
        "Electronics",
        "Furniture",
        "Clothing",
        "Food",
        "General",
        "Other",
    ];

    const areas = [
        "Kigali-wide",
        "Kimironko",
        "Remera",
        "Town",
        "Kacyiru",
        "Nyamirambo",
        "Kicukiro",
        "Gisozi",
        "Kimihurura",
        "Nyarutarama",
        "Kibagabaga",
        "Gacuriro",
        "Kinyinya",
        "Nyabugogo",
        "Kiyovu",
        "Muhima",
        "Gikondo",
        "Kanombe",
        "Other",
    ];

    const save = async (e) => {
        e.preventDefault();
        if (!text.trim()) return setMessage("Question cannot be empty.");
        setSaving(true);
        setMessage("");

        try {
            const res = await fetch(
                `${API_BASE}/questions/${question.id}/edit/`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Token ${token}`,
                    },
                    body: JSON.stringify({
                        question: text.trim(),
                        category,
                        area,
                        budget_rwf: budget === "" ? null : Number(budget),
                        offers_allowed: offersAllowed,
                    }),
                }
            );
            const data = await res.json();

            if (res.ok) {
                setMessage("Saved.");
                setTimeout(() => {
                    onSaved && onSaved(data);
                    onClose();
                }, 600);
            } else {
                setMessage(data.error || "Could not save.");
            }
        } catch {
            setMessage("Could not connect to the Baza server.");
        } finally {
            setSaving(false);
        }
    };

    const remove = async () => {
        if (!window.confirm("Delete this question permanently?")) return;
        setDeleting(true);
        setMessage("");

        try {
            const res = await fetch(
                `${API_BASE}/questions/${question.id}/edit/`,
                {
                    method: "DELETE",
                    headers: { Authorization: `Token ${token}` },
                }
            );

            if (res.ok) {
                onSaved && onSaved(null);
                onClose();
            } else {
                const data = await res.json();
                setMessage(data.error || "Could not delete.");
            }
        } catch {
            setMessage("Could not connect to the Baza server.");
        } finally {
            setDeleting(false);
        }
    };

    return (
        <div
            onClick={onClose}
            style={{
                position: "fixed",
                inset: 0,
                background: "rgba(0,0,0,.5)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                zIndex: 9999,
                padding: 20,
            }}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                style={{
                    background: "#fff",
                    borderRadius: 16,
                    padding: 28,
                    maxWidth: 520,
                    width: "100%",
                    fontFamily: "'Plus Jakarta Sans', sans-serif",
                }}
            >
                <h2 style={{ margin: "0 0 8px", fontSize: 20 }}>Edit your question</h2>
                <p style={{ color: "#666", fontSize: 14, margin: "0 0 20px" }}>
                    Fix a typo, change the category, or add a budget.
                </p>

                <form onSubmit={save}>
                    <label style={{ display: "block", fontWeight: 600, fontSize: 14, marginBottom: 6 }}>
                        Question
                    </label>
                    <textarea
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        rows={3}
                        style={{
                            width: "100%",
                            padding: 10,
                            borderRadius: 8,
                            border: "1px solid #ddd",
                            marginBottom: 16,
                            fontFamily: "inherit",
                        }}
                    />

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
                        <div>
                            <label style={{ display: "block", fontWeight: 600, fontSize: 13, marginBottom: 4 }}>
                                Category
                            </label>
                            <select
                                value={category}
                                onChange={(e) => setCategory(e.target.value)}
                                style={{
                                    width: "100%",
                                    padding: 8,
                                    borderRadius: 8,
                                    border: "1px solid #ddd",
                                }}
                            >
                                {categories.map((c) => (
                                    <option key={c} value={c}>{c}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label style={{ display: "block", fontWeight: 600, fontSize: 13, marginBottom: 4 }}>
                                Area
                            </label>
                            <select
                                value={area}
                                onChange={(e) => setArea(e.target.value)}
                                style={{
                                    width: "100%",
                                    padding: 8,
                                    borderRadius: 8,
                                    border: "1px solid #ddd",
                                }}
                            >
                                {areas.map((a) => (
                                    <option key={a} value={a}>{a}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <label style={{ display: "block", fontWeight: 600, fontSize: 14, marginBottom: 6 }}>
                        Budget (optional)
                    </label>
                    <input
                        type="number"
                        value={budget}
                        onChange={(e) => setBudget(e.target.value)}
                        placeholder="e.g. 50000"
                        style={{
                            width: "100%",
                            padding: 10,
                            borderRadius: 8,
                            border: "1px solid #ddd",
                            marginBottom: 16,
                            boxSizing: "border-box",
                        }}
                    />

                    <label style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 20, fontSize: 14 }}>
                        <input
                            type="checkbox"
                            checked={offersAllowed}
                            onChange={(e) => setOffersAllowed(e.target.checked)}
                        />
                        Allow verified vendors to send offers
                    </label>

                    {message && (
                        <p style={{
                            fontSize: 13,
                            color: message === "Saved." ? "#1a6a3a" : "#b91c1c",
                            marginBottom: 12,
                        }}>
                            {message}
                        </p>
                    )}

                    <div style={{ display: "flex", gap: 10, justifyContent: "space-between" }}>
                        <button
                            type="button"
                            onClick={remove}
                            disabled={deleting}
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
                            {deleting ? "Deleting…" : "Delete"}
                        </button>
                        <div style={{ display: "flex", gap: 10 }}>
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
                                disabled={saving}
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
                                {saving ? "Saving…" : "Save"}
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
}