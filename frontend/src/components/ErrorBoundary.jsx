import { Component } from "react";

class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    console.error("Page error:", error);
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <div className="placeholder-page">
        <h2>Something went wrong</h2>
        <p>This page failed to load. Your saved data is not affected.</p>
        <button
          className="primary-btn"
          onClick={() => this.setState({ error: null })}
        >
          Try again
        </button>
      </div>
    );
  }
}

export default ErrorBoundary;
