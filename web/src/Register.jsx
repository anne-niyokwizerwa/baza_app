import { useState } from "react";
import { API_BASE } from "./config";

function Register() {
  const queryParams = new URLSearchParams(window.location.search);
  const selectedPlan = queryParams.get("plan") || "basic";
  const intent = queryParams.get("intent") || "";

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e) => {
    e.preventDefault();
    setMessage("");
    setSuccess(false);

    if (!username.trim()) return setMessage("Please enter a username.");
    if (!email.trim()) return setMessage("Please enter your email.");
    if (!password) return setMessage("Please enter a password.");

    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/register/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username,
          email,
          password,
          plan: selectedPlan,
          intent,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setSuccess(true);
        setMessage("Account created. Redirecting…");

        if (data.token) {
          localStorage.setItem("baza_token", data.token);
          localStorage.setItem("baza_username", data.username);
        }

        setTimeout(() => {
          if (intent === "vendor") {
            window.location.href = `/vendor-profile?plan=${selectedPlan}`;
          } else {
            window.location.href = "/";
          }
        }, 900);
      } else {
        setMessage(data.error || data.detail || "Registration failed.");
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
        <h1 className="auth-title">Create your Bazaa account</h1>

        <p className="auth-subtitle">
          Join the Kigali neighbourhood community.
          {intent === "vendor" && (
            <>
              {" "}
              Selected plan: <strong>{selectedPlan.toUpperCase()}</strong>{" "}
              (first month free).
            </>
          )}
        </p>

        <form onSubmit={handleRegister}>
          <div className="auth-field">
            <label htmlFor="reg-username">Username</label>
            <input
              id="reg-username"
              type="text"
              autoComplete="username"
              placeholder="Choose a username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="reg-email">Email</label>
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="reg-password">Password</label>
            <input
              id="reg-password"
              type="password"
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="auth-submit-btn" disabled={loading}>
            {loading ? "Creating account…" : "Create account"}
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
          Already have an account? <a href="/login">Sign in</a>
        </p>
        <p className="auth-link">
          <a href="/">Back to Bazaa</a>
        </p>
      </div>
    </main>
  );
}

export default Register;
