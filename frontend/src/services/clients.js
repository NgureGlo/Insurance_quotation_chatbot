import { createStore } from "./store";

const store = createStore("quoteease.clients", []);

export const useClients = () => store.use();

export const CLIENT_TYPES = ["Insured", "Broker", "Reinsured"];

export function validateClient(client, existing, editingId) {
  const errors = {};
  const name = client.name.trim();

  if (!name) {
    errors.name = "Client name is required.";
  } else if (
    existing.some(
      (item) =>
        item.id !== editingId &&
        item.name.trim().toLowerCase() === name.toLowerCase()
    )
  ) {
    errors.name = "A client with this name already exists.";
  }

  if (client.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(client.email.trim())) {
    errors.email = "Enter a valid email address.";
  }

  if (client.phone.trim() && !/^\+?[0-9\s()-]{7,20}$/.test(client.phone.trim())) {
    errors.phone = "Enter a valid phone number.";
  }

  return errors;
}

export function saveClient(client, editingId) {
  const clean = Object.fromEntries(
    Object.entries(client).map(([key, value]) => [key, value.trim()])
  );

  store.set((list) => {
    if (editingId) {
      return list.map((item) =>
        item.id === editingId ? { ...item, ...clean } : item
      );
    }

    return [
      { id: `client_${Date.now()}`, createdAt: new Date().toISOString(), ...clean },
      ...list,
    ];
  });
}

export function deleteClient(id) {
  store.set((list) => list.filter((item) => item.id !== id));
}

export function clearClients() {
  store.set([]);
}
