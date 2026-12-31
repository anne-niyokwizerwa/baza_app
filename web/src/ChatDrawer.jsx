import { useEffect, useRef, useState } from "react";
import { API_BASE } from "./config";
import { CloseIcon } from "./Icons";

function ChatDrawer({ offerId, offerTitle, onClose }) {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const messagesEndRef = useRef(null);

  const token = localStorage.getItem("baza_token");

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const fetchMessages = async (isInitial = false) => {
    if (!token) return;
    try {
      const response = await fetch(`${API_BASE}/offers/${offerId}/messages/`, {
        headers: {
          Authorization: `Token ${token}`,
        },
      });
      const data = await response.json();
      if (response.ok) {
        setMessages(data);
        setError("");
        if (isInitial) {
          setTimeout(scrollToBottom, 100);
        }
      } else {
        setError(data.error || "Could not load messages.");
      }
    } catch {
      setError("Could not connect to Bazaa server.");
    } finally {
      if (isInitial) setLoading(false);
    }
  };

  useEffect(() => {
    fetchMessages(true);
    const interval = setInterval(() => {
      fetchMessages(false);
    }, 3000);

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      clearInterval(interval);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [offerId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || sending) return;

    setSending(true);
    setError("");

    try {
      const response = await fetch(`${API_BASE}/offers/${offerId}/messages/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Token ${token}`,
        },
        body: JSON.stringify({ text: newMessage.trim() }),
      });
      const data = await response.json();

      if (response.ok) {
        setMessages((prev) => [...prev, data]);
        setNewMessage("");
        setTimeout(scrollToBottom, 50);
      } else {
        setError(data.error || "Could not send message.");
      }
    } catch {
      setError("Could not connect to Bazaa server.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="chat-drawer-overlay" onClick={onClose}>
      <div
        className="chat-drawer-container"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`Chat for ${offerTitle}`}
      >
        <header className="chat-drawer-header">
          <div className="chat-drawer-header-info">
            <span className="chat-live-indicator">Live chat</span>
            <h3>{offerTitle || "Direct conversation"}</h3>
          </div>
          <button
            type="button"
            className="chat-drawer-close"
            onClick={onClose}
            aria-label="Close chat"
          >
            <CloseIcon size={18} />
          </button>
        </header>

        <div className="chat-messages-area">
          {loading ? (
            <p className="chat-status-text">Loading messages…</p>
          ) : error && messages.length === 0 ? (
            <p className="chat-error-text">{error}</p>
          ) : messages.length === 0 ? (
            <div className="chat-empty-state">
              <p>No messages yet.</p>
              <small>Send a message below to start chatting directly.</small>
            </div>
          ) : (
            messages.map((msg) => {
              const isMine = msg.is_me;
              const formattedTime = new Date(msg.created_at).toLocaleTimeString(
                [],
                {
                  hour: "2-digit",
                  minute: "2-digit",
                }
              );

              return (
                <div
                  key={msg.id}
                  className={`chat-bubble-wrapper ${isMine ? "mine" : "theirs"}`}
                >
                  <div className="chat-bubble-sender">
                    {isMine ? "You" : msg.sender_username}{" "}
                    {msg.is_vendor && (
                      <span className="chat-vendor-tag">Vendor</span>
                    )}
                  </div>
                  <div className="chat-bubble">
                    <p className="chat-bubble-text" style={{ margin: 0 }}>
                      {msg.text}
                    </p>
                    <span className="chat-bubble-time">{formattedTime}</span>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {error && messages.length > 0 && (
          <div className="chat-inline-error">{error}</div>
        )}

        <form className="chat-drawer-footer" onSubmit={handleSendMessage}>
          <label htmlFor="chat-message-input" className="sr-only">
            Message
          </label>
          <input
            id="chat-message-input"
            type="text"
            placeholder="Write a message…"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            disabled={sending}
          />
          <button type="submit" disabled={sending || !newMessage.trim()}>
            {sending ? "Sending…" : "Send"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default ChatDrawer;
