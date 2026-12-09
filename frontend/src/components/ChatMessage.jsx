function ChatMessage({ message }) {
  return (
    <div className={`chat-message ${message.sender}`}>
      <div className="message-avatar">
        {message.sender === "bot" ? "Q" : "U"}
      </div>

      <div className="message-content">
        <span className="message-sender">
          {message.sender === "bot" ? "QuoteEase Assistant" : "You"}
        </span>
        <div className="message-bubble">{message.text}</div>
      </div>
    </div>
  );
}

export default ChatMessage;
