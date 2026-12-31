import { useState } from "react";
import { API_BASE } from "./config";

export default function ResetPassword() {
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
        setMessage("Password updated. Redirecting to sign in…");
        setTimeout(() => {
          window.location.href = "/login";
        }, 1800);
      } else {
        setMessage(data.error || "Could not reset password.");
      }
    } catch {
      setMessage("Could not connect to the Bazaa server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="auth-card">
        <h1 className="auth-title">Set a new password</h1>
        <p className="auth-subtitle">
          Choose a strong password for your Bazaa account.
        </p>

        <form onSubmit={handleSubmit}>
          <div className="auth-field">
            <label htmlFor="new-password">New password</label>
            <input
              id="new-password"
              type="password"
              autoComplete="new-password"
              placeholder="Enter new password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <button type="submit" className="auth-submit-btn" disabled={loading}>
            {loading ? "Saving…" : "Save password"}
          </button>
        </form>

        {message && (
          <p
            className={success ? "auth-message success" : "auth-message"}
            role="status"
          >
            {message}
          </p>
        )}

        <p className="auth-link">
          <a href="/login">Back to sign in</a>
        </p>
      </div>
    </main>
  );
}
