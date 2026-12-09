import { getSettings } from "./settings";

const REQUEST_TIMEOUT_MS = 30000;

const baseUrl = () => getSettings().rasaUrl.replace(/\/+$/, "");

async function request(path, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    return await fetch(`${baseUrl()}${path}`, {
      ...options,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function sendMessage(message, sender) {
  const response = await request("/webhooks/rest/webhook", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sender, message }),
  });

  if (!response.ok) {
    throw new Error(`Rasa returned an error: ${response.status}`);
  }

  return await response.json();
}

export async function getTracker(sender) {
  const response = await request(`/conversations/${sender}/tracker`);

  if (!response.ok) {
    throw new Error(`Could not retrieve tracker: ${response.status}`);
  }

  return await response.json();
}

export async function checkConnection() {
  try {
    const response = await request("/");
    return response.ok;
  } catch {
    return false;
  }
}
