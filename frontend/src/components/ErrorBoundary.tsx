import React from "react";

interface State { hasError: boolean; }

export default class ErrorBoundary extends React.Component<React.PropsWithChildren, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    // Keep production output free of response bodies/tokens.
    if (process.env.NODE_ENV !== "production") {
      console.error("Vastra UI error:", error);
    }
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <main style={{ minHeight: "70vh", display: "grid", placeItems: "center", padding: 24 }}>
        <section style={{ maxWidth: 520, textAlign: "center" }}>
          <h1>Something went wrong</h1>
          <p>Please refresh the page and try again. Your account and cart data are kept on the server.</p>
          <button type="button" onClick={() => window.location.reload()}>
            Refresh Vastra
          </button>
        </section>
      </main>
    );
  }
}
