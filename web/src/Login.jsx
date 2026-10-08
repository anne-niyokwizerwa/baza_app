import { useState } from "react";

function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [tokenStatus, setTokenStatus] = useState("");

  const handleLogin = async (event) => {
    event.preventDefault();

    setMessage("");
    setSuccess(false);
    setTokenStatus("");

    if (!username.trim()) {
      setMessage("Please enter your username.");
      return;
    }

    if (!password) {
      setMessage("Please enter your password.");
      return;
    }

    try {
      const response = await fetch(
        "http://127.0.0.1:8000/api/login/",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            username: username,
            password: password,
          }),
        }
      );

      const data = await response.json();

      console.log("LOGIN RESPONSE:", data);

      if (response.ok) {
        // Save authentication token
        localStorage.setItem(
          "baza_token",
          data.token
        );

        // Save username
        localStorage.setItem(
          "baza_username",
          data.username
        );

        // Check if token was saved
        const savedToken =
          localStorage.getItem("baza_token");

        if (savedToken) {
          setTokenStatus(
            "Token saved successfully."
          );
        } else {
          setTokenStatus(
            "Token was not saved."
          );
        }

        setSuccess(true);
        setMessage("Login successful.");

        console.log(
          "Saved token:",
          savedToken
        );
      } else {
        setMessage(
          data.error ||
            "Invalid username or password."
        );
      }
    } catch (error) {
      console.error("LOGIN ERROR:", error);

      setMessage(
        "Could not connect to the Baza server."
      );
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">

        <h1 className="auth-title">
          Login to Baza
        </h1>

        <p>
          Welcome back.
        </p>

        <form onSubmit={handleLogin}>

          <input
            type="text"
            placeholder="Username"
            value={username}
            onChange={(event) =>
              setUsername(event.target.value)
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
            Login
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

        {tokenStatus && (
          <p className="auth-message success">
            {tokenStatus}
          </p>
        )}

        <p className="auth-link">
          Don't have an account?{" "}
          <a href="/register">
            Register
          </a>
        </p>

        <p className="auth-link">
          <a href="/">
            ← Back to Baza
          </a>
        </p>

      </div>
    </div>
  );
}

export default Login;