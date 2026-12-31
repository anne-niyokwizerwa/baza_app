import { useEffect, useState } from "react";
import {
  signInWithGoogle,
  signInWithGoogleRedirect,
  checkGoogleRedirectResult,
} from "./firebase";
import { API_BASE } from "./config";
import { CloseIcon } from "./Icons";

function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [showForgot, setShowForgot] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetMessage, setResetMessage] = useState("");
  const [resetLoading, setResetLoading] = useState(false);

  useEffect(() => {
    checkGoogleRedirectResult()
      .then(async (result) => {
        if (result && result.user) {
          setMessage("Google sign-in detected. Authenticating…");
          await sendGoogleTokenToBackend(result.user);
        }
      })
      .catch(() => {});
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
        setMessage("Signed in with Google. Redirecting…");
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
        setTimeout(() => {
          window.location.href = "/";
        }, 700);
      } else {
        setMessage(data.error || "Google sign-in failed.");
      }
    } catch {
      setMessage("Could not connect to the Bazaa server.");
    }
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    setMessage("");
    setSuccess(false);
    setSubmitting(true);

    try {
      const res = await fetch(`${API_BASE}/login/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();

      if (res.ok) {
        setSuccess(true);
        setMessage("Signed in. Redirecting…");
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
        setTimeout(() => {
          window.location.href = "/";
        }, 700);
      } else {
        setMessage(data.error || "Invalid username or password.");
      }
    } catch {
      setMessage("Could not connect to the Bazaa server.");
    } finally {
      setSubmitting(false);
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
      if (
        error.code === "auth/popup-blocked" ||
        error.code === "auth/popup-closed-by-user" ||
        error.message?.includes("Cross-Origin-Opener-Policy")
      ) {
        setMessage("Redirecting to Google Sign-In…");
        try {
          await signInWithGoogleRedirect();
        } catch (redirectErr) {
          setMessage(
            `Google sign-in failed: ${redirectErr.message || redirectErr.code}`
          );
        }
      } else if (error.code === "auth/unauthorized-domain") {
        setMessage("This domain is not authorized for Google Sign-In.");
      } else {
        setMessage(
          `Google sign-in failed: ${error.message || error.code || "unknown error"}`
        );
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
      setResetMessage("Could not connect to the Bazaa server.");
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="auth-card">
        <h1 className="auth-title">Welcome back to Bazaa</h1>
        <p className="auth-subtitle">
          Sign in to ask Kigali questions, confirm prices, or manage offers.
        </p>

        <button
          type="button"
          className="google-btn"
          onClick={handleGoogleLogin}
        >
          <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
            <path
              fill="#EA4335"
              d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
            />
            <path
              fill="#4285F4"
              d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
            />
            <path
              fill="#FBBC05"
              d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
            />
            <path
              fill="#34A853"
              d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
            />
          </svg>
          <span>Continue with Google</span>
        </button>

        <p className="auth-divider-label">or sign in with username</p>

        <form onSubmit={handleLogin}>
          <div className="auth-field">
            <label htmlFor="login-username">Username</label>
            <input
              id="login-username"
              type="text"
              autoComplete="username"
              placeholder="Your username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              placeholder="Your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <div style={{ textAlign: "right" }}>
            <button
              type="button"
              onClick={() => setShowForgot(true)}
              style={{
                background: "none",
                border: "none",
                color: "var(--accent)",
                fontSize: "var(--text-sm)",
                fontWeight: 600,
                textDecoration: "underline",
                textUnderlineOffset: "3px",
                padding: "4px 0",
              }}
            >
              Forgot password?
            </button>
          </div>

          <button type="submit" className="auth-submit-btn" disabled={submitting}>
            {submitting ? "Signing in…" : "Sign in"}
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
          New to Bazaa? <a href="/register">Create an account</a>
        </p>
      </div>

      {showForgot && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-pw-heading"
          onClick={() => setShowForgot(false)}
        >
          <div
            className="modal-content"
            style={{ maxWidth: 420 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h2 id="reset-pw-heading">Reset password</h2>
                <p>Enter your account email and we will send a reset link.</p>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                aria-label="Close modal"
                onClick={() => setShowForgot(false)}
              >
                <CloseIcon size={18} />
              </button>
            </div>

            <form onSubmit={handleForgotPassword}>
              <div className="modal-form-group">
                <label htmlFor="reset-email">Email address</label>
                <input
                  id="reset-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  required
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                />
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="modal-cancel-btn"
                  onClick={() => setShowForgot(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="modal-submit-btn"
                  disabled={resetLoading}
                >
                  {resetLoading ? "Sending…" : "Send reset link"}
                </button>
              </div>
            </form>

            {resetMessage && (
              <p className="auth-message success" role="status">
                {resetMessage}
              </p>
            )}
          </div>
        </div>
      )}
    </main>
  );
}

export default Login;
