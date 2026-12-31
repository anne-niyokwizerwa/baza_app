import { useEffect, useState } from "react";
import { API_BASE } from "./config";
import { ArrowLeftIcon } from "./Icons";

function Profile() {
  const [profile, setProfile] = useState({
    username: "",
    email: "",
    full_name: "",
    phone: "",
    location: "",
    bio: "",
    role: "",
    points: 0,
  });

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const token = localStorage.getItem("baza_token");

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    if (!token) {
      setMessage("Please sign in to view your profile.");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(`${API_BASE}/profile/`, {
        method: "GET",
        headers: {
          Authorization: `Token ${token}`,
        },
      });

      const data = await response.json();

      if (response.ok) {
        setProfile(data);
      } else {
        setMessage(data.error || "Could not load your profile.");
      }
    } catch {
      setMessage("Could not connect to the Bazaa server.");
    }

    setLoading(false);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setProfile((currentProfile) => ({
      ...currentProfile,
      [name]: value,
    }));
  };

  const saveProfile = async (event) => {
    event.preventDefault();

    if (!token) {
      setMessage("Please sign in first.");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const response = await fetch(`${API_BASE}/profile/`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Token ${token}`,
        },
        body: JSON.stringify({
          full_name: profile.full_name,
          phone: profile.phone,
          location: profile.location,
          bio: profile.bio,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setProfile(data);
        setMessage("Profile updated successfully.");
      } else {
        setMessage(data.error || "Could not update your profile.");
      }
    } catch {
      setMessage("Could not connect to the Bazaa server.");
    }

    setSaving(false);
  };

  if (loading) {
    return (
      <main className="profile-page">
        <div className="profile-card">
          <p>Loading profile…</p>
        </div>
      </main>
    );
  }

  const helperLevel =
    profile.points >= 500
      ? "Expert"
      : profile.points >= 100
      ? "Trusted"
      : "New";

  return (
    <main className="profile-page">
      <div className="profile-card">
        <div className="profile-header">
          <div className="profile-avatar" aria-hidden="true">
            {profile.username ? profile.username.charAt(0).toUpperCase() : "B"}
          </div>

          <div>
            <h1>My profile</h1>
            <p>Manage your Bazaa profile information.</p>
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
            gap: "var(--s-3)",
            padding: "var(--s-4)",
            background: "var(--surface-subtle)",
            borderRadius: "var(--r-sm)",
            marginBottom: "var(--s-6)",
          }}
        >
          <div>
            <div style={{ fontSize: "var(--text-xs)", color: "var(--text-muted)" }}>
              Role
            </div>
            <strong>{profile.role || "Member"}</strong>
          </div>
          <div>
            <div style={{ fontSize: "var(--text-xs)", color: "var(--text-muted)" }}>
              Helper points
            </div>
            <strong className="tabular-nums">{profile.points || 0} pts</strong>
          </div>
          <div>
            <div style={{ fontSize: "var(--text-xs)", color: "var(--text-muted)" }}>
              Helper level
            </div>
            <strong>{helperLevel}</strong>
          </div>
        </div>

        <form onSubmit={saveProfile}>
          <div>
            <label htmlFor="profile-username">Username</label>
            <input
              id="profile-username"
              type="text"
              value={profile.username}
              disabled
            />
          </div>

          <div>
            <label htmlFor="profile-email">Email</label>
            <input
              id="profile-email"
              type="email"
              value={profile.email}
              disabled
            />
          </div>

          <div>
            <label htmlFor="profile-fullname">Full name</label>
            <input
              id="profile-fullname"
              type="text"
              name="full_name"
              autoComplete="name"
              placeholder="Your full name"
              value={profile.full_name}
              onChange={handleChange}
            />
          </div>

          <div>
            <label htmlFor="profile-phone">Phone number</label>
            <input
              id="profile-phone"
              type="tel"
              name="phone"
              autoComplete="tel"
              placeholder="e.g. 0788 000 000"
              value={profile.phone}
              onChange={handleChange}
            />
          </div>

          <div>
            <label htmlFor="profile-location">Kigali location</label>
            <input
              id="profile-location"
              type="text"
              name="location"
              placeholder="e.g. Kigali, Nyarugenge"
              value={profile.location}
              onChange={handleChange}
            />
          </div>

          <div>
            <label htmlFor="profile-bio">Bio</label>
            <textarea
              id="profile-bio"
              name="bio"
              rows="3"
              placeholder="Tell the Bazaa community a little about yourself"
              value={profile.bio}
              onChange={handleChange}
            />
          </div>

          <button type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save profile"}
          </button>
        </form>

        {message && (
          <p
            className={
              message.includes("successfully")
                ? "profile-message success"
                : "profile-message"
            }
            role="status"
          >
            {message}
          </p>
        )}

        <a href="/" className="profile-back">
          <ArrowLeftIcon size={16} />
          <span>Back to Bazaa</span>
        </a>
      </div>
    </main>
  );
}

export default Profile;
