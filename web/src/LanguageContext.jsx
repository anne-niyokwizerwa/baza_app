import React, { createContext, useContext, useState } from "react";

export const translations = {
  English: {
    // Navigation
    navQuestions: "Questions",
    navPrices: "Prices",
    navVendors: "Shops & Vendors",
    navForVendors: "For vendors",
    navAsk: "Ask",
    navLogin: "Sign in",
    navLogout: "Sign out",
    navProfile: "My profile",
    navMyQuestions: "My questions",
    navMyAnswers: "My answers",
    navVendorDashboard: "Vendor dashboard",
    navAdminDashboard: "Admin dashboard",
    navCommunityPts: "community pts",
    navSignedInAs: "Signed in as",

    // Hero Section
    heroTitlePrefix: "Ask anything about",
    heroTitleHighlight: "life in Kigali",
    heroSubtitle:
      "Honest answers from Kigali neighbours on housing, transport, services, and daily street prices — plus direct quotes from verified local shops when you want to buy.",
    heroAskBtn: "Ask a question",
    heroSecondaryBtn: "Check Kigali prices",

    // Search & Filter
    searchPlaceholder: "Search questions, e.g. gas refill, mattress, Remera moto",
    searchBtn: "Search",
    filterAll: "All",
    filterAllAreas: "All areas",
    filterCategoryLabel: "Topic",
    filterAreaLabel: "Area",
    showingFilter: "Showing",
    inLocation: "in",
    matching: "matching",
    resetFilters: "Clear filters",

    // Categories
    catPrices: "Prices",
    catWhereToBuy: "Where to buy",
    catTransport: "Transport",
    catHousing: "Housing",
    catServices: "Services",
    catHowTo: "How to…",

    // Feed Empty States
    emptyLoginPrompt: "Sign in to view the questions you have asked.",
    emptyLoginBtn: "Sign in",
    emptyNoQuestionsYet: "You have not asked any questions yet.",
    emptyNoMatches: "No questions match your current filter.",
    emptyAskFirst: "Ask the first question",

    // Question Card
    cardGeneral: "General",
    cardKigaliWide: "Kigali-wide",
    cardResolved: "Resolved",
    cardAdviceOnly: "Advice only",
    cardYouAskedThis: "Asked by you",
    cardEditBtn: "Edit",
    cardViewAnswers: "View answers & reply",
    cardHideAnswers: "Hide answers",
    cardAnswersSummaryNone: "0 answers",
    cardAnswersSummaryBest: "Answered with best answer",
    cardAnswersSummaryMultiple: "answers",

    // Question Card Expanded
    answersTitle: "Answers",
    noAnswersYet: "No answers yet. Be the first neighbour to reply.",
    bestAnswerBadge: "Best answer",
    upvoteBtn: "Helpful",
    markBestBtn: "Mark best answer",
    addAnswerPlaceholderLoggedIn: "Share what you know, including area or price paid in RWF…",
    addAnswerPlaceholderLoggedOut: "Sign in to add your answer…",
    addAnswerBtn: "Post answer",

    // Ask Modal
    askTitle: "Ask the Kigali community",
    askSubtitle:
      "Neighbours share real city advice, and verified local shops can send exact prices if you are looking to buy.",
    askPlaceholder:
      "e.g. How much is a 12kg gas refill in Kimironko right now?",
    askCategory: "Category",
    askArea: "Kigali area",
    askLanguage: "Question language",
    askVendorQuotes:
      "Looking to buy? Allow verified Kigali shops to send prices and offers (uncheck for advice only).",
    askCancel: "Cancel",
    askPostBtn: "Post question",
    askPosting: "Posting…",
    askLoginNotice: "Please sign in first before posting a question.",

    // Footer
    footerText:
      "Bazaa means “ask” in Kinyarwanda. Community advice and verified local vendor offers across Kigali.",
  },
  Kinyarwanda: {
    // Navigation
    navQuestions: "Ibibazo",
    navPrices: "Ibiciro",
    navVendors: "Amaduka n’Abacuruzi",
    navForVendors: "Abacuruzi",
    navAsk: "Baza",
    navLogin: "Injira",
    navLogout: "Sohoka",
    navProfile: "Umwirondoro wanjye",
    navMyQuestions: "Ibibazo byanjye",
    navMyAnswers: "Ibisubizo byanjye",
    navVendorDashboard: "Iby’ubucuruzi bwanjye",
    navAdminDashboard: "Iby’ubuyobozi",
    navCommunityPts: "amanota y’umuryango",
    navSignedInAs: "Winjiye nka",

    // Hero Section
    heroTitlePrefix: "Baza ikintu cyose ku",
    heroTitleHighlight: "buzima bw’i Kigali",
    heroSubtitle:
      "Inama z’abaturanyi ku buzima bwa buri munsi n’ibiciro nyabyo ku masoko — hamwe n’ibiciro by’amaduka yizewe igihe ukeneye kugura.",
    heroAskBtn: "Baza ikibazo",
    heroSecondaryBtn: "Reba ibiciro i Kigali",

    // Search & Filter
    searchPlaceholder: "Shakisha ibibazo, urugero: gaze, matela, telefoni",
    searchBtn: "Shakisha",
    filterAll: "Byose",
    filterAllAreas: "Uduce twose",
    filterCategoryLabel: "Icyiciro",
    filterAreaLabel: "Agace",
    showingFilter: "Hagaragajwe",
    inLocation: "muri",
    matching: "bisa na",
    resetFilters: "Kura ibyo wahisemo",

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
    emptyNoMatches: "Nta bibazo bihuye n’ibyo ushakishije.",
    emptyAskFirst: "Baza ikibazo cya mbere",

    // Question Card
    cardGeneral: "Rusange",
    cardKigaliWide: "Kigali hose",
    cardResolved: "Cyasubijwe",
    cardAdviceOnly: "Inama gusa",
    cardYouAskedThis: "Ni wowe wabajije iki",
    cardEditBtn: "Hindura",
    cardViewAnswers: "Reba ibisubizo & usubize",
    cardHideAnswers: "Hisha ibisubizo",
    cardAnswersSummaryNone: "Nta gisubizo kiraboneka",
    cardAnswersSummaryBest: "Cyabonye igisubizo cyiza",
    cardAnswersSummaryMultiple: "ibisubizo",

    // Question Card Expanded
    answersTitle: "Ibisubizo",
    noAnswersYet: "Nta bisubizo biraboneka.",
    bestAnswerBadge: "Igisubizo cyiza",
    upvoteBtn: "Shyigikira",
    markBestBtn: "Hitamo igisubizo cyiza",
    addAnswerPlaceholderLoggedIn: "Tanga igisubizo cyawe hano…",
    addAnswerPlaceholderLoggedOut: "Banza winjire kugira ngo usubize…",
    addAnswerBtn: "Ohereza igisubizo",

    // Ask Modal
    askTitle: "Baza abaturage b’i Kigali",
    askSubtitle:
      "Abaturanyi batanga inama z’ukuri, n’amaduka yizewe aguha ibiciro nyabyo igihe ushaka kugura.",
    askPlaceholder:
      "urugero: Ni gute ngera i Musanze nteze bisi? cyangwa Gaze ya 12kg igura angahe i Kimironko?",
    askCategory: "Icyiciro",
    askArea: "Akarere / Agace",
    askLanguage: "Ururimi rw’ikibazo",
    askVendorQuotes:
      "Ushaka kugura? Emeza ko amaduka yizewe y’i Kigali bakwoherereza ibiciro (kura akamenyetso niba ushaka inama gusa).",
    askCancel: "Reka",
    askPostBtn: "Ohereza ikibazo",
    askPosting: "Biracyoherezwa…",
    askLoginNotice: "Banza winjire kuri konti yawe mbere yo kubaza.",

    // Footer
    footerText:
      "Bazaa bivuga “ask” mu Kinyarwanda. Inama z’abaturanyi n’ibiciro by’abacuruzi bizewe i Kigali.",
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
