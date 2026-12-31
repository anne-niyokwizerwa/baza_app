const rawApiUrl = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api").replace(/\/+$/, "");
export const API_BASE = rawApiUrl.endsWith("/api") ? rawApiUrl : `${rawApiUrl}/api`;

export const ASK_CATEGORIES = [
  "Prices",
  "Where to buy",
  "Transport",
  "Housing",
  "Services",
  "How to…",
];

export const QUESTION_CATEGORIES = [
  ...ASK_CATEGORIES,
  "Electronics",
  "Furniture",
  "Clothing",
  "Food",
  "General",
  "Other",
];

export const KIGALI_AREAS = [
  "Kigali-wide",
  "Kimironko",
  "Remera",
  "Town",
  "Kacyiru",
  "Nyamirambo",
  "Kicukiro",
  "Gisozi",
  "Kimihurura",
  "Nyarutarama",
  "Kibagabaga",
  "Gacuriro",
  "Kinyinya",
  "Nyabugogo",
  "Kiyovu",
  "Muhima",
  "Gikondo",
  "Kanombe",
  "Other",
];

export const HOME_CATEGORIES = [
  "Prices",
  "Where to buy",
  "Transport",
  "Housing",
  "Services",
  "How to…",
];

export const HOME_AREAS = [
  "Kimironko",
  "Remera",
  "Town",
  "Kacyiru",
  "Nyamirambo",
  "Kicukiro",
  "Gisozi",
];

export const LANGUAGES = ["English", "French", "Kinyarwanda"];

export function authHeaders() {
  const token = localStorage.getItem("baza_token");
  return token ? { Authorization: `Token ${token}` } : {};
}

export function whatsappLink(phone, questionText) {
  const digits = (phone || "").replace(/\D/g, "");
  const number = digits.startsWith("0") ? `250${digits.slice(1)}` : digits;
  const text = encodeURIComponent(
    `Hi, I'm contacting you from Bazaa about: ${questionText}`
  );
  return number ? `https://wa.me/${number}?text=${text}` : null;
}
