import { useEffect, useState } from "react";
import { API_BASE } from "./config";

function Profile() {
  const [profile, setProfile] = useState({
    username: "",
    email: "",
    full_name: "",
    phone: "",
    location: "",
    bio: "",
    role: "",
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
      setMessage("Please login to view your profile.");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(
        `${API_BASE}/profile/`,
        {
          method: "GET",
          headers: {
            Authorization: `Token ${token}`,
          },
        }
      );

      const data = await response.json();

      if (response.ok) {
        setProfile(data);
      } else {
        setMessage(
          data.error || "Could not load your profile."
        );
      }
    } catch (error) {
      setMessage(
        "Could not connect to the Bazaa server."
      );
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
      setMessage("Please login first.");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const response = await fetch(
        `${API_BASE}/profile/`,
        {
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
        }
      );

      const data = await response.json();

      if (response.ok) {
        setProfile(data);
        setMessage("Profile updated successfully.");
      } else {
        setMessage(
          data.error || "Could not update your profile."
        );
      }
    } catch (error) {
      setMessage(
        "Could not connect to the Bazaa server."
      );
    }

    setSaving(false);
  };

  if (loading) {
    return (
      <div className="profile-page">
        <div className="profile-card">
          <p>Loading profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="profile-page">
      <div className="profile-card">

        <div className="profile-header">
          <div className="profile-avatar">
            {profile.username
              ? profile.username.charAt(0).toUpperCase()
              : "B"}
          </div>

          <div>
            <h1>My Profile</h1>

            <p>
              Manage your Bazaa profile information.
            </p>
          </div>
        </div>

        <form onSubmit={saveProfile}>

          <label>
            Username
          </label>

          <input
            type="text"
            value={profile.username}
            disabled
          />

          <label>
            Email
          </label>

          <input
            type="email"
            value={profile.email}
            disabled
          />

          <label>
            Full Name
          </label>

          <input
            type="text"
            name="full_name"
            placeholder="Enter your full name"
            value={profile.full_name}
            onChange={handleChange}
          />

          <label>
            Phone Number
          </label>

          <input
            type="text"
            name="phone"
            placeholder="Enter your phone number"
            value={profile.phone}
            onChange={handleChange}
          />

          <label>
            Location
          </label>

          <input
            type="text"
            name="location"
            placeholder="Example: Kigali, Nyarugenge"
            value={profile.location}
            onChange={handleChange}
          />

          <label>
            Bio
          </label>

          <textarea
            name="bio"
            placeholder="Tell the Bazaa community a little about yourself..."
            value={profile.bio}
            onChange={handleChange}
          />

          <label>
            Role
          </label>

       <div className="role-badge">
            {profile.role}
       </div>
       <label>
          Helper Points
       </label>

       <div className="points-badge">
  ⭐ {profile.points || 0} points
       </div>
       <div className="helper-level">
         <strong>Helper Level:</strong>{" "}
         {profile.points >= 500
    ? "Expert"
    : profile.points >= 100
    ? "Trusted"
    : "New"}
</div>

          <button
            type="submit"
            disabled={saving}
          >
            {saving
              ? "Saving..."
              : "Save Profile"}
          </button>

        </form>

        {message && (
          <p
            className={
              message.includes("successfully")
                ? "profile-message success"
                : "profile-message"
            }
          >
            {message}
          </p>
        )}

        <a
          href="/"
          className="profile-back"
        >
          ← Back to Bazaa
        </a>

      </div>
    </div>
  );
}

export default Profile;