import { useEffect, useState } from "react";
import { 
  signInWithGoogle, 
  signInWithGoogleRedirect, 
  checkGoogleRedirectResult 
} from "./firebase";
import { API_BASE } from "./config";

function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  // Forgot password state
  const [showForgot, setShowForgot] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetMessage, setResetMessage] = useState("");
  const [resetLoading, setResetLoading] = useState(false);

  // Process redirect login result if user returns from Google redirect
  useEffect(() => {
    checkGoogleRedirectResult()
      .then(async (result) => {
        if (result && result.user) {
          setMessage("Google sign-in detected. Authenticating...");
          await sendGoogleTokenToBackend(result.user);
        }
      })
      .catch((err) => {
        console.error("Redirect login error:", err);
      });
  }, []);

  const sendGoogleTokenToBackend = async (user) => {
    try {
      const idToken = await user.getIdToken();
      const res = await fetch(`${API_BASE}/google-login/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id_token: idToken }),
      });
      const data = await res.json();

      if (res.ok) {
        setSuccess(true);
        setMessage("Google Login successful. Redirecting...");
        localStorage.setItem("baza_token", data.token);
        localStorage.setItem("baza_username", data.username);
        if (data.is_moderator) {
          localStorage.setItem("baza_is_moderator", "true");
        } else {
          localStorage.removeItem("baza_is_moderator");
        }
        if (data.role) {
          localStorage.setItem("baza_role", data.role);
        }
        setTimeout(() => { window.location.href = "/"; }, 800);
      } else {
        setMessage(data.error || "Google login failed on backend.");
      }
    } catch {
      setMessage("Could not connect to the Bazaa server.");
    }
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    setMessage(""); setSuccess(false);

    try {
      const res = await fetch(`${API_BASE}/login/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();

      if (res.ok) {
        setSuccess(true);
        setMessage("Login successful. Redirecting...");
        localStorage.setItem("baza_token", data.token);
        localStorage.setItem("baza_username", data.username);
        if (data.is_moderator) {
          localStorage.setItem("baza_is_moderator", "true");
        } else {
          localStorage.removeItem("baza_is_moderator");
        }
        if (data.role) {
          localStorage.setItem("baza_role", data.role);
        }
        setTimeout(() => { window.location.href = "/"; }, 800);
      } else {
        setMessage(data.error || "Login failed.");
      }
    } catch {
      setMessage("Could not connect to the Bazaa server.");
    }
  };

  const handleGoogleLogin = async () => {
    setMessage("");
    try {
      const result = await signInWithGoogle();
      if (result && result.user) {
        await sendGoogleTokenToBackend(result.user);
      }
    } catch (error) {
      console.error("Google sign-in error:", error);
      // If popup was blocked or failed due to COOP / window.closed, automatically fallback to redirect!
      if (
        error.code === "auth/popup-blocked" || 
        error.code === "auth/popup-closed-by-user" || 
        error.message?.includes("Cross-Origin-Opener-Policy")
      ) {
        setMessage("Popup was closed or restricted. Redirecting to Google Sign-In...");
        try {
          await signInWithGoogleRedirect();
        } catch (redirectErr) {
          setMessage(`Google login failed: ${redirectErr.message || redirectErr.code}`);
        }
      } else if (error.code === "auth/unauthorized-domain") {
        setMessage("Firebase Error: This domain is not authorized in Firebase Console.");
      } else {
        setMessage(`Google login failed: ${error.message || error.code || "unknown error"}`);
      }
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setResetLoading(true);
    setResetMessage("");

    try {
      const res = await fetch(`${API_BASE}/password-reset/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: resetEmail }),
      });
      const data = await res.json();
      setResetMessage(data.message || data.error || "Check your email.");
    } catch {
      setResetMessage("Could not connect to the server.");
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1 className="auth-title">Welcome back to Bazaa</h1>

        {/* Google Login Button */}
        <button
          onClick={handleGoogleLogin}
          style={{
            width: "100%",
            padding: "12px",
            borderRadius: 8,
            border: "1px solid #ddd",
            background: "#fff",
            cursor: "pointer",
            fontWeight: 600,
            fontSize: 15,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 10,
            marginBottom: 20,
          }}
        >
          <svg width="20" height="20" viewBox="0 0 48 48">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
          </svg>
          Sign in with Google
        </button>

        <div style={{ display: "flex", alignItems: "center", marginBottom: 20 }}>
          <hr style={{ flex: 1, border: "none", borderTop: "1px solid #ddd" }} />
          <span style={{ padding: "0 10px", color: "#888", fontSize: 13 }}>or</span>
          <hr style={{ flex: 1, border: "none", borderTop: "1px solid #ddd" }} />
        </div>

        <form onSubmit={handleLogin}>
          <input
            type="text"
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <div style={{ textAlign: "right", marginBottom: 16 }}>
            <button
              type="button"
              onClick={() => setShowForgot(true)}
              style={{
                background: "none", border: "none", color: "#1a6a3a",
                fontSize: 13, cursor: "pointer", textDecoration: "underline"
              }}
            >
              Forgot password?
            </button>
          </div>

          <button type="submit">Login</button>
        </form>

        {message && (
          <p className={success ? "auth-message success" : "auth-message"}>
            {message}
          </p>
        )}

        <p className="auth-link">
          Don't have an account? <a href="/register">Register</a>
        </p>
      </div>

      {/* Forgot Password Modal */}
      {showForgot && (
        <div style={{
          position: "fixed", inset: 0, background: "rgba(0,0,0,.5)",
          display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000
        }}>
          <div style={{ background: "#fff", padding: 24, borderRadius: 12, width: 340, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
            <h3 style={{ marginTop: 0 }}>Reset Password</h3>
            <p style={{ fontSize: 13, color: "#666" }}>Enter your email and we'll send you a link.</p>

            <form onSubmit={handleForgotPassword}>
              <input
                type="email"
                placeholder="Your email address"
                required
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                style={{ width: "100%", padding: 10, marginBottom: 12, borderRadius: 8, border: "1px solid #ddd", boxSizing: "border-box" }}
              />
              <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
                <button type="button" onClick={() => setShowForgot(false)} style={{ background: "#f3f4f6", border: "none", padding: "8px 16px", borderRadius: 20, cursor: "pointer", fontWeight: 600 }}>Cancel</button>
                <button type="submit" disabled={resetLoading} style={{ background: "#1a6a3a", color: "#fff", border: "none", padding: "8px 16px", borderRadius: 20, cursor: "pointer", fontWeight: 600 }}>
                  {resetLoading ? "Sending..." : "Send Link"}
                </button>
              </div>
            </form>
            {resetMessage && <p style={{ fontSize: 13, color: "#1a6a3a", marginTop: 12, textAlign: "center" }}>{resetMessage}</p>}
          </div>
        </div>
      )}
    </div>
  );
}

export default Login;
