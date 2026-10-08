export const API_BASE =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api";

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
  "Remera",
  "Kimironko",
  "Kacyiru",
  "Kimihurura",
  "Nyarutarama",
  "Kibagabaga",
  "Gacuriro",
  "Gisozi",
  "Kinyinya",
  "Nyabugogo",
  "Nyamirambo",
  "Kiyovu",
  "Muhima",
  "Gikondo",
  "Kicukiro",
  "Kanombe",
  "Other",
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
    `Hi, I'm contacting you from Baza about: ${questionText}`
  );
  return number ? `https://wa.me/${number}?text=${text}` : null;
}
