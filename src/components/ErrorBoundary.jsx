import { Component } from 'react';

// Shows the real error on screen instead of a blank white page.
export default class ErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div style={{ padding: 24, fontFamily: 'sans-serif', maxWidth: 640, margin: '40px auto' }}>
        <h1>Something went wrong</h1>
        <pre style={{ whiteSpace: 'pre-wrap', background: '#fee2e2', padding: 12, borderRadius: 8 }}>
          {String(this.state.error?.message || this.state.error)}
        </pre>
        <button onClick={() => location.reload()}>Reload</button>
      </div>
    );
  }
}
