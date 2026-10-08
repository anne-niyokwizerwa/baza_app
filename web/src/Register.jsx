
import { useState } from "react";

function Register() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  const handleRegister = async (event) => {
    event.preventDefault();

    setMessage("");
    setSuccess(false);

    if (!username.trim()) {
      setMessage("Please enter a username.");
      return;
    }

    if (!email.trim()) {
      setMessage("Please enter your email.");
      return;
    }

    if (!password) {
      setMessage("Please enter a password.");
      return;
    }

    try {
      const response = await fetch(
        "http://127.0.0.1:8000/api/register/",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            username: username,
            email: email,
            password: password,
          }),
        }
      );

      const data = await response.json();

      if (response.ok) {
        setSuccess(true);
        setMessage(
          "Account created successfully."
        );

        setUsername("");
        setEmail("");
        setPassword("");
      } else {
        setMessage(
          data.error || "Registration failed."
        );
      }
    } catch (error) {
      setMessage(
        "Could not connect to the Baza server."
      );
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1 className="auth-title">Create your Baza account</h1>

        <p>Join the Baza community.</p>

        <form onSubmit={handleRegister}>
          <input
            type="text"
            placeholder="Username"
            value={username}
            onChange={(event) =>
              setUsername(event.target.value)
            }
          />

          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(event) =>
              setEmail(event.target.value)
            }
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(event) =>
              setPassword(event.target.value)
            }
          />

          <button type="submit">
            Create Account
          </button>
        </form>

        {message && (
          <p
            className={
              success
                ? "auth-message success"
                : "auth-message"
            }
          >
            {message}
          </p>
        )}

        <p className="auth-link">
          Already have an account?{" "}
          <a href="/login">Login</a>
        </p>

        <p className="auth-link">
          <a href="/">← Back to Baza</a>
        </p>
      </div>
    </div>
  );
}

export default Register;

