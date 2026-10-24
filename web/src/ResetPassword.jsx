import { useState } from "react";
import { API_BASE } from "./config";

export default function ResetPassword() {
    // Extract uid and token manually from the URL path (/reset-password/:uid/:token)
    const pathParts = window.location.pathname.split("/");
    const uid = pathParts[2];
    const token = pathParts[3];

    const [password, setPassword] = useState("");
    const [message, setMessage] = useState("");
    const [success, setSuccess] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setMessage("");

        try {
            const res = await fetch(`${API_BASE}/password-reset/confirm/`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ uid, token, password }),
            });
            const data = await res.json();

            if (res.ok) {
                setSuccess(true);
                setMessage("Password reset successful! Redirecting to login...");
                setTimeout(() => { window.location.href = "/login"; }, 2000);
            } else {
                setMessage(data.error || "Could not reset password.");
            }
        } catch {
            setMessage("Could not connect to the server.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-page">
            <div className="auth-card">
                <h1 className="auth-title">Set New Password</h1>
                <p style={{ fontSize: 14, color: "#666", marginBottom: 20 }}>
                    Choose a strong new password for your account.
                </p>

                <form onSubmit={handleSubmit}>
                    <input
                        type="password"
                        placeholder="New password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />
                    <button type="submit" disabled={loading}>
                        {loading ? "Saving..." : "Save Password"}
                    </button>
                </form>

                {message && (
                    <p className={success ? "auth-message success" : "auth-message"}>
                        {message}
                    </p>
                )}

                <p className="auth-link">
                    <a href="/login">← Back to login</a>
                </p>
            </div>
        </div>
    );
}