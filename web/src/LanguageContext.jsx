import React, { createContext, useContext, useState, useEffect } from "react";

export const translations = {
  English: {
    // Navigation
    navQuestions: "Questions",
    navPrices: "Prices",
    navVendors: "Shops & Vendors",
    navForVendors: "For vendors",
    navAsk: "Ask",
    navLogin: "Login",
    navLogout: "Logout",
    navProfile: "👤 My Profile",
    navMyQuestions: "❓ My Questions",
    navMyAnswers: "💬 My Answers",
    navVendorDashboard: "🏪 Vendor Dashboard",
    navAdminDashboard: "📊 Admin Dashboard",
    navCommunityPts: "community pts",
    navSignedInAs: "Signed in as",

    // Hero Section
    heroTitle: "Ask anything about life in Kigali.",
    heroSubtitle: "Get honest advice from neighbors on living, moving, and thriving in the city — plus verified prices and offers from local shops when you need to buy.",
    heroAskBtn: "Ask a question",

    // Search & Filter
    searchPlaceholder: "Search questions… e.g. 'gas refill', 'mattress', 'iPhone'",
    searchBtn: "Search",
    filterAll: "All",
    filterAllAreas: "All areas",
    showingFilter: "Showing:",
    inLocation: "in",
    matching: "matching",
    resetFilters: "Reset filters ✕",

    // Categories
    catPrices: "Prices",
    catWhereToBuy: "Where to buy",
    catTransport: "Transport",
    catHousing: "Housing",
    catServices: "Services",
    catHowTo: "How to…",

    // Feed Empty States
    emptyLoginPrompt: "Log in to see questions you have asked.",
    emptyLoginBtn: "Log In",
    emptyNoQuestionsYet: "You have not asked any questions yet.",
    emptyNoMatches: "No questions found matching your filter.",
    emptyAskFirst: "Ask the first question",

    // Question Card
    cardGeneral: "General",
    cardKigaliWide: "Kigali-wide",
    cardResolved: "Resolved",
    cardAdviceOnly: "Advice only",
    cardYouAskedThis: "You asked this",
    cardEditBtn: "✏️ Edit",
    cardViewAnswers: "▼ View answers & reply",
    cardHideAnswers: "▲ Hide answers",
    cardAnswersSummaryNone: "0 answers",
    cardAnswersSummaryBest: "✓ Answered with best answer",
    cardAnswersSummaryMultiple: "answers",

    // Question Card Expanded
    answersTitle: "Answers",
    noAnswersYet: "No answers yet.",
    bestAnswerBadge: "✓ Best Answer",
    upvoteBtn: "👍 Upvote",
    markBestBtn: "⭐ Best Answer",
    addAnswerPlaceholderLoggedIn: "Share your answer...",
    addAnswerPlaceholderLoggedOut: "Login to answer...",
    addAnswerBtn: "Add Answer",

    // Ask Modal
    askTitle: "Ask the Kigali community",
    askSubtitle: "Neighbors share real city advice — and verified local shops can send exact prices if you are looking to buy.",
    askPlaceholder: "e.g. How do I get from Remera to Musanze? or Where can I find a good bicycle in Kimironko?",
    askCategory: "Category",
    askArea: "Kigali Area",
    askLanguage: "Language of Question",
    askVendorQuotes: "Looking to buy? Allow verified Kigali shops to send prices & offers (uncheck for Advice only)",
    askCancel: "Cancel",
    askPostBtn: "Post question",
    askPosting: "Posting…",
    askLoginNotice: "Please log in first to ask a question.",

    // Footer
    footerText: "Bazaa · \"ask\" in Kinyarwanda · Community advice & local vendor offers when you need to buy.",
  },
  Kinyarwanda: {
    // Navigation
    navQuestions: "Ibibazo",
    navPrices: "Ibiciro",
    navVendors: "Amaduka n'Abacuruzi",
    navForVendors: "Abacuruzi gusa",
    navAsk: "Baza",
    navLogin: "Injira",
    navLogout: "Sohoka",
    navProfile: "👤 Umwirondoro wanjye",
    navMyQuestions: "❓ Ibibazo byanjye",
    navMyAnswers: "💬 Ibisubizo byanjye",
    navVendorDashboard: "🏪 Iby'ubucuruzi bwanjye",
    navAdminDashboard: "📊 Iby'ubuyobozi",
    navCommunityPts: "amanota y'umuryango",
    navSignedInAs: "Winjiye nka",

    // Hero Section
    heroTitle: "Baza ikintu cyose ku buzima bw'i Kigali.",
    heroSubtitle: "Inama z'abaturanyi ku buzima bwa buri munsi — n'ibiciro by'amaduka n'abacuruzi bizewe igihe ukeneye kugura.",
    heroAskBtn: "Baza ikibazo",

    // Search & Filter
    searchPlaceholder: "Shakisha ibibazo… urugero: 'gaze', 'matela', 'telefoni'",
    searchBtn: "Shakisha",
    filterAll: "Byose",
    filterAllAreas: "Uduce twose",
    showingFilter: "Hagaragajwe:",
    inLocation: "muri",
    matching: "bisa na",
    resetFilters: "Kura ibyo wahisemo ✕",

    // Categories
    catPrices: "Ibiciro",
    catWhereToBuy: "Aho wagurira",
    catTransport: "Ingendo",
    catHousing: "Inzu / Amacumbi",
    catServices: "Serivisi",
    catHowTo: "Uko bakora…",

    // Feed Empty States
    emptyLoginPrompt: "Injira kugira ngo ubone ibibazo wabajije.",
    emptyLoginBtn: "Injira",
    emptyNoQuestionsYet: "Nta kibazo urabaza.",
    emptyNoMatches: "Nta bibazo bihuye n'ibyo ushakishije.",
    emptyAskFirst: "Baza ikibazo cya mbere",

    // Question Card
    cardGeneral: "Rusange",
    cardKigaliWide: "Kigali hose",
    cardResolved: "Cyasubijwe",
    cardAdviceOnly: "Inama gusa",
    cardYouAskedThis: "Ni wowe wabajije iki",
    cardEditBtn: "✏️ Hindura",
    cardViewAnswers: "▼ Reba ibisubizo & usubize",
    cardHideAnswers: "▲ Hisha ibisubizo",
    cardAnswersSummaryNone: "Nta gisubizo kiraboneka",
    cardAnswersSummaryBest: "✓ Cyabonye igisubizo cyiza cyane",
    cardAnswersSummaryMultiple: "ibisubizo",

    // Question Card Expanded
    answersTitle: "Ibisubizo",
    noAnswersYet: "Nta bisubizo biraboneka.",
    bestAnswerBadge: "✓ Igisubizo Cyiza Cyane",
    upvoteBtn: "👍 Shyigikira",
    markBestBtn: "⭐ Hitamo nk'Igisubizo Cyiza",
    addAnswerPlaceholderLoggedIn: "Tanga igisubizo cyawe hano...",
    addAnswerPlaceholderLoggedOut: "Banza winjire kugira ngo usubize...",
    addAnswerBtn: "Ohereza Igisubizo",

    // Ask Modal
    askTitle: "Baza abaturage b'i Kigali",
    askSubtitle: "Abaturanyi batanga inama z'ukuri — n'amaduka yizewe aguha ibiciro nyabyo igihe ushaka kugura.",
    askPlaceholder: "urugero: Ni gute ngera i Musanze nteze bisi? cyangwa Ni hehe nagura igare ryiza i Kimironko?",
    askCategory: "Icyiciro",
    askArea: "Akarere / Agace",
    askLanguage: "Ururimi rw'ikibazo",
    askVendorQuotes: "Ushaka kugura? Emeza ko amaduka n'abacuruzi bizewe b'i Kigali bakwoherereza ibiciro (kura akamenyetso niba ushaka inama gusa)",
    askCancel: "Reka",
    askPostBtn: "Ohereza ikibazo",
    askPosting: "Biracyoherezwa…",
    askLoginNotice: "Banza winjire kuri konti yawe mbere yo kubaza.",

    // Footer
    footerText: "Bazaa · \"ask\" mu Kinyarwanda · Inama z'abaturanyi n'ibiciro by'abacuruzi igihe ushaka kugura.",
  },
};

const LanguageContext = createContext();

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => {
    return localStorage.getItem("baza_lang") || "English";
  });

  const changeLanguage = (newLang) => {
    setLang(newLang);
    localStorage.setItem("baza_lang", newLang);
  };

  const t = (key) => {
    return translations[lang]?.[key] || translations["English"][key] || key;
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang: changeLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return {
      lang: "English",
      setLang: () => {},
      t: (k) => translations.English[k] || k,
    };
  }
  return ctx;
}
