import { useEffect, useState } from "react";
import { API_BASE, KIGALI_AREAS } from "./config";

function PriceCard({ item }) {
  const [hovered, setHovered] = useState(false);

  const formattedDate = item.last_confirmed_at
    ? new Date(item.last_confirmed_at).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
    : "Recently";

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: "#fff",
        borderRadius: 16,
        padding: 24,
        boxShadow: hovered
          ? "0 8px 24px rgba(0, 0, 0, 0.1)"
          : "0 2px 12px rgba(0, 0, 0, 0.05)",
        transform: hovered ? "translateY(-4px)" : "translateY(0)",
        transition: "transform 0.2s ease, box-shadow 0.2s ease",
        display: "flex",
        flexDirection: "column",
        gap: 16,
        border: "1px solid #f1f5f9",
        position: "relative",
        boxSizing: "border-box",
      }}
    >
      {/* Top left: Badge */}
      <div style={{ display: "flex", justifyContent: "flex-start" }}>
        <span
          style={{
            fontSize: "12px",
            fontWeight: 700,
            padding: "4px 10px",
            borderRadius: 9999,
            background: item.outdated ? "#fef3c7" : "#dcfce7",
            color: item.outdated ? "#92400e" : "#166534",
            display: "inline-flex",
            alignItems: "center",
            gap: 4,
          }}
        >
          {item.outdated ? "May be outdated" : "Fresh"}
        </span>
      </div>

      {/* Title */}
      <h3
        style={{
          margin: 0,
          fontSize: "18px",
          fontWeight: 700,
          color: "#1a1a1a",
          lineHeight: 1.35,
          wordBreak: "break-word",
        }}
      >
        {item.item}
      </h3>

      {/* Price */}
      <div
        style={{
          fontSize: "28px",
          fontWeight: 800,
          color: "#d97706",
          letterSpacing: "-0.01em",
          lineHeight: 1.1,
          marginTop: 2,
        }}
      >
        {Number(item.price_rwf || 0).toLocaleString()} <span style={{ fontSize: "16px", fontWeight: 700 }}>RWF</span>
      </div>

      {/* Bottom Row: Location & Date */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderTop: "1px solid #f3f4f6",
          paddingTop: 14,
          marginTop: "auto",
          fontSize: "13px",
          color: "#6b7280",
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontWeight: 500 }}>
          <span>📍</span> {item.area || "Kigali-wide"}
        </span>
        <span style={{ fontWeight: 500 }}>
          {formattedDate}
        </span>
      </div>
    </div>
  );
}

export default function PriceLibrary() {
  const [prices, setPrices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [areaFilter, setAreaFilter] = useState("");

  useEffect(() => {
    let active = true;

    const fetchPrices = async () => {
      try {
        const response = await fetch(`${API_BASE}/prices/`);
        const data = await response.json();

        if (!active) return;

        if (response.ok && Array.isArray(data)) {
          setPrices(data);
        } else {
          setError(data?.error || "Failed to load price library.");
        }
      } catch {
        if (active) {
          setError("Could not connect to the Baza server.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchPrices();

    return () => {
      active = false;
    };
  }, []);

  const filteredPrices = prices.filter((item) => {
    const itemName = item.item || "";
    const matchesSearch =
      search.trim() === "" ||
      itemName.toLowerCase().includes(search.toLowerCase());
    const matchesArea = !areaFilter || item.area === areaFilter;
    return matchesSearch && matchesArea;
  });

  return (
    <div
      style={{
        fontFamily: "'Plus Jakarta Sans', sans-serif",
        minHeight: "100vh",
        background: "#faf6f0",
        padding: "40px 24px 80px",
      }}
    >
      <div style={{ maxWidth: 1140, margin: "0 auto" }}>
        {/* Page Header */}
        <header style={{ marginBottom: 32 }}>
          <h1
            style={{
              fontSize: "2.5rem",
              fontWeight: 800,
              color: "#111827",
              margin: "0 0 8px 0",
              letterSpacing: "-0.02em",
            }}
          >
            Price Library
          </h1>
          <p
            style={{
              fontSize: "1.05rem",
              color: "#6b7280",
              margin: 0,
              lineHeight: 1.5,
            }}
          >
            Recent prices confirmed by local buyers and vendors across Kigali.
          </p>
        </header>

        {/* Search & Filter Bar */}
        <div
          style={{
            display: "flex",
            gap: 12,
            flexWrap: "wrap",
            marginBottom: 32,
            alignItems: "center",
          }}
        >
          {/* Search input with icon */}
          <div
            style={{
              flex: "1 1 320px",
              display: "flex",
              alignItems: "center",
              background: "#fff",
              borderRadius: 12,
              padding: "0 16px",
              border: "1px solid #e5e7eb",
              boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
            }}
          >
            <span style={{ fontSize: 16, color: "#9ca3af", marginRight: 10 }}>🔍</span>
            <input
              type="text"
              placeholder="Search items (e.g. Avocado, Fuel)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                width: "100%",
                padding: "13px 0",
                border: "none",
                outline: "none",
                fontSize: "15px",
                fontFamily: "inherit",
                color: "#1f2937",
                background: "transparent",
              }}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#9ca3af",
                  cursor: "pointer",
                  fontSize: 16,
                  padding: "4px 8px",
                }}
              >
                ✕
              </button>
            )}
          </div>

          {/* Area dropdown */}
          <div style={{ flex: "0 0 auto", minWidth: 180 }}>
            <select
              value={areaFilter}
              onChange={(e) => setAreaFilter(e.target.value)}
              style={{
                width: "100%",
                padding: "13px 16px",
                borderRadius: 12,
                border: "1px solid #e5e7eb",
                background: "#fff",
                fontSize: "15px",
                fontFamily: "inherit",
                color: "#374151",
                cursor: "pointer",
                outline: "none",
                boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
              }}
            >
              <option value="">All Areas</option>
              {KIGALI_AREAS.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div
            style={{
              textAlign: "center",
              padding: "60px 20px",
              color: "#6b7280",
              fontSize: "16px",
            }}
          >
            Loading confirmed prices...
          </div>
        )}

        {/* Error State */}
        {error && (
          <div
            style={{
              background: "#fef2f2",
              border: "1px solid #fecaca",
              color: "#b91c1c",
              padding: "16px 20px",
              borderRadius: 12,
              marginBottom: 24,
              fontSize: "15px",
            }}
          >
            {error}
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && filteredPrices.length === 0 && (
          <div
            style={{
              background: "#fff",
              borderRadius: 16,
              padding: "48px 24px",
              textAlign: "center",
              boxShadow: "0 2px 12px rgba(0,0,0,.04)",
              border: "1px solid #f1f5f9",
            }}
          >
            <div style={{ fontSize: 36, marginBottom: 12 }}>🏷️</div>
            <h3 style={{ fontSize: 18, fontWeight: 700, margin: "0 0 6px", color: "#1f2937" }}>
              No prices found
            </h3>
            <p style={{ color: "#6b7280", margin: 0, fontSize: 14 }}>
              {search || areaFilter
                ? "Try adjusting your search keywords or area filter."
                : "No verified prices have been recorded in the community library yet."}
            </p>
          </div>
        )}

        {/* Price Grid */}
        {!loading && !error && filteredPrices.length > 0 && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
              gap: 20,
            }}
          >
            {filteredPrices.map((item) => (
              <PriceCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
