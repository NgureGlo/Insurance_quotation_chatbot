import { createStore } from "./store";

export const DEFAULT_SETTINGS = {
  userName: "Administrator",
  userEmail: "",
  userRole: "Underwriting Team",
  companyName: "QuoteEase",
  rasaUrl: import.meta.env.VITE_RASA_URL || "http://localhost:5005",
};

const store = createStore("quoteease.settings", DEFAULT_SETTINGS);

export const useSettings = () => ({ ...DEFAULT_SETTINGS, ...store.use() });

export const getSettings = () => ({ ...DEFAULT_SETTINGS, ...store.get() });

export const saveSettings = (settings) =>
  store.set({ ...DEFAULT_SETTINGS, ...settings });

export function validateSettings(settings) {
  const errors = {};

  if (!settings.userName.trim()) {
    errors.userName = "Name is required.";
  }

  if (
    settings.userEmail.trim() &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(settings.userEmail.trim())
  ) {
    errors.userEmail = "Enter a valid email address.";
  }

  if (!settings.companyName.trim()) {
    errors.companyName = "Company name is required.";
  }

  try {
    const url = new URL(settings.rasaUrl.trim());
    if (!["http:", "https:"].includes(url.protocol)) throw new Error();
  } catch {
    errors.rasaUrl = "Enter a valid http(s) URL, e.g. http://localhost:5005.";
  }

  return errors;
}
