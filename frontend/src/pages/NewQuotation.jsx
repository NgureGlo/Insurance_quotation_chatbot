import Header from "../components/Header";
import ChatWindow from "../components/ChatWindow";
import QuoteSummary from "../components/QuoteSummary";

function NewQuotation({ sessionApi }) {
  const { session, addMessages, applySlots, applyQuote, reset } = sessionApi;

  return (
    <>
      <Header
        title="New Quotation"
        subtitle="Start a new Professional Indemnity insurance quotation."
      />

      <div className="quotation-layout">
        <ChatWindow
          session={session}
          addMessages={addMessages}
          applySlots={applySlots}
          applyQuote={applyQuote}
        />
        <QuoteSummary session={session} onReset={reset} />
      </div>
    </>
  );
}

export default NewQuotation;
