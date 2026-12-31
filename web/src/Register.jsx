import { useState } from "react";
import { API_BASE } from "./config";

function Register() {
  // 1. Read the plan from the URL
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
          intent: intent,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setSuccess(true);
        setMessage("Account created successfully. Redirecting...");

        // Save the token (the backend needs to return it on register)
        if (data.token) {
          localStorage.setItem("baza_token", data.token);
          localStorage.setItem("baza_username", data.username);
        }

        // Redirect based on intent
        setTimeout(() => {
          if (intent === "vendor") {
            window.location.href = `/vendor-profile?plan=${selectedPlan}`;
          } else {
            window.location.href = "/";
          }
        }, 1000);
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
    <div className="auth-page">
      <div className="auth-card">
        <h1 className="auth-title">Create your Bazaa account</h1>

        <p>
          Join the Bazaa community.
          {intent === "vendor" && (
            <>
              {" "}Selected Plan: <strong>{selectedPlan.toUpperCase()}</strong> (First month free)
            </>
          )}
        </p>

        <form onSubmit={handleRegister}>
          <input
            type="text"
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button type="submit" disabled={loading}>
            {loading ? "Creating..." : "Create Account"}
          </button>
        </form>

        {message && (
          <p className={success ? "auth-message success" : "auth-message"}>
            {message}
          </p>
        )}

        <p className="auth-link">
          Already have an account? <a href="/login">Login</a>
        </p>
        <p className="auth-link">
          <a href="/">← Back to Bazaa</a>
        </p>
      </div>
    </div>
  );
}

export default Register;
