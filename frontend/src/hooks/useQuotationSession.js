import { useCallback, useRef, useState } from "react";
import {
  completeQuotation,
  slotsToFields,
  upsertDraft,
} from "../services/quotations";

export const WELCOME_MESSAGE = {
  sender: "bot",
  text: "Hello! Welcome to QuoteEase. I can help you generate a Professional Indemnity insurance quotation. Say \"new quotation\" to begin.",
};

const newId = (prefix) =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

const createSession = () => ({
  // Rasa conversation (tracker) id; a new one gives a clean Rasa state.
  senderId: newId("quoteease"),
  // Saved quotation record id; changes when a new quotation starts in the same chat.
  quoteId: newId("quote"),
  messages: [WELCOME_MESSAGE],
  slots: {},
  result: null,
});

// Holds the quotation conversation above the pages so it survives navigation.
export function useQuotationSession() {
  const [session, setSession] = useState(createSession);
  const ref = useRef(session);

  const update = useCallback((changes) => {
    ref.current = { ...ref.current, ...changes };
    setSession(ref.current);
  }, []);

  const addMessages = useCallback(
    (messages) => update({ messages: [...ref.current.messages, ...messages] }),
    [update]
  );

  const applySlots = useCallback(
    (slots) => {
      let current = ref.current;

      // Rasa clears the slots when a new quotation starts; once the previous
      // one is finished, that begins a separate saved quotation.
      if (current.result && !slots.business_profession) {
        update({ quoteId: newId("quote"), result: null, slots: {} });
        current = ref.current;
      }

      if (!current.result) {
        upsertDraft(current.quoteId, slotsToFields(slots));
        update({ slots });
      }
    },
    [update]
  );

  const applyQuote = useCallback(
    (payload) => {
      completeQuotation(ref.current.quoteId, payload.inputs, payload.quote);
      update({ result: payload, slots: {} });
    },
    [update]
  );

  const reset = useCallback(() => update(createSession()), [update]);

  return { session, addMessages, applySlots, applyQuote, reset };
}
