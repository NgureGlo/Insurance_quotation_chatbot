import { useState, useEffect, useRef } from "react";
import ChatMessage from "./ChatMessage";
import { sendMessage, getTracker, checkConnection } from "../services/rasaAPI";

const MAX_MESSAGE_LENGTH = 500;

function ChatWindow({ session, addMessages, applySlots, applyQuote }) {
  const chatMessagesRef = useRef(null);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [online, setOnline] = useState(null);

  useEffect(() => {
    const chatContainer = chatMessagesRef.current;

    if (chatContainer) {
      chatContainer.scrollTop = chatContainer.scrollHeight;
    }
  }, [session.messages, loading]);

  useEffect(() => {
    let active = true;

    const check = async () => {
      const result = await checkConnection();
      if (active) setOnline(result);
    };

    check();
    const timer = setInterval(check, 20000);

    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const submit = async (text) => {
    const message = text.trim();

    if (!message || loading) return;

    addMessages([{ sender: "user", text: message }]);
    setInput("");
    setLoading(true);

    try {
      const responses = await sendMessage(message, session.senderId);
      setOnline(true);

      const botMessages = responses
        .filter((item) => item.text)
        .map((item) => ({ sender: "bot", text: item.text }));

      addMessages(
        botMessages.length > 0
          ? botMessages
          : [
              {
                sender: "bot",
                text: "I received your message but did not receive a response. Please try again.",
              },
            ]
      );

      const quoteItem = responses.find(
        (item) => item.custom && item.custom.type === "quote"
      );

      if (quoteItem) applyQuote(quoteItem.custom);

      try {
        const tracker = await getTracker(session.senderId);
        if (tracker.slots) applySlots(tracker.slots);
      } catch (trackerError) {
        console.error("Could not retrieve Rasa tracker:", trackerError);
      }
    } catch (error) {
      console.error("Rasa request failed:", error);
      setOnline(false);
      setInput(message);
      addMessages([
        {
          sender: "bot",
          text: "I couldn't connect to the quotation assistant. Please check that the Rasa server is running and try again. Your message has been kept in the box so you can resend it.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSend = (event) => {
    event.preventDefault();
    submit(input);
  };

  const showSuggestion = !session.messages.some(
    (message) => message.sender === "user"
  ) || Boolean(session.result);

  return (
    <section className="chat-panel">
      <div className="chat-panel-header">
        <div>
          <h2>Quotation Assistant</h2>
          <p>Professional Indemnity Insurance</p>
        </div>
        <span
          className={`connection-status ${
            online === false ? "offline" : online ? "online" : ""
          }`}
        >
          {online === false ? "Offline" : online ? "Connected" : "Connecting"}
        </span>
      </div>

      <div className="chat-messages" ref={chatMessagesRef} aria-live="polite">
        {session.messages.map((message, index) => (
          <ChatMessage key={index} message={message} />
        ))}

        {loading && (
          <div className="typing-indicator">QuoteEase is typing...</div>
        )}
      </div>

      {showSuggestion && (
        <div className="chat-suggestions">
          <button
            type="button"
            onClick={() => submit("new quotation")}
            disabled={loading}
          >
            Start a new quotation
          </button>
        </div>
      )}

      <form className="chat-input-area" onSubmit={handleSend}>
        <input
          type="text"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Type your message..."
          maxLength={MAX_MESSAGE_LENGTH}
          disabled={loading}
          aria-label="Message"
        />

        <button type="submit" disabled={loading || !input.trim()}>
          Send
        </button>
      </form>
    </section>
  );
}

export default ChatWindow;
