const EVENT = "vastra-preferences-changed";

export type VastraLanguage = "English" | "Hindi" | "Telugu";
export type VastraAppearance = "Light" | "Dark" | "System";

export function getVastraPreferences() {
  try {
    return JSON.parse(localStorage.getItem("vastraSettings") || "{}");
  } catch {
    return {};
  }
}

export function applyVastraAppearance(appearance: VastraAppearance) {
  const root = document.documentElement;
  const effective = appearance === "System"
    ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
    : appearance.toLowerCase();
  root.dataset.vastraTheme = effective;
  root.style.colorScheme = effective;
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { appearance: effective } }));
}

export function applyVastraLanguage(language: VastraLanguage) {
  document.documentElement.lang = language === "Telugu" ? "te-IN" : language === "Hindi" ? "hi-IN" : "en-IN";
  document.documentElement.dataset.vastraLanguage = language;
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { language } }));
}

export function initVastraPreferences() {
  const settings = getVastraPreferences();
  applyVastraAppearance(settings.appearance || "Light");
  applyVastraLanguage(settings.language || "English");
}

export const navTranslations: Record<VastraLanguage, Record<string, string>> = {
  English: { Home: "Home", Shop: "Shop", Wishlist: "Wishlist", Orders: "Orders", Returns: "Returns", Account: "Account", Logout: "Logout", Operations: "Operations", Deliveries: "My Deliveries" },
  Hindi: { Home: "होम", Shop: "शॉप", Wishlist: "विशलिस्ट", Orders: "ऑर्डर", Returns: "रिटर्न", Account: "अकाउंट", Logout: "लॉग आउट", Operations: "ऑपरेशंस", Deliveries: "मेरी डिलीवरी" },
  Telugu: { Home: "హోమ్", Shop: "షాప్", Wishlist: "విష్‌లిస్ట్", Orders: "ఆర్డర్లు", Returns: "రిటర్న్స్", Account: "ఖాతా", Logout: "లాగ్ అవుట్", Operations: "ఆపరేషన్స్", Deliveries: "నా డెలివరీలు" },
};
