import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(): void {
    // Prevent blank screen in production builds
  }

  handleReload = (): void => {
    window.location.reload();
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="h-full w-full flex flex-col items-center justify-center bg-[#0b0e2e] text-white px-6 text-center">
          <h1 className="font-display font-black text-2xl text-amber-300 mb-2">
            BLOCK MASTER
          </h1>
          <p className="text-sm text-indigo-200/90 max-w-xs mb-6">
            Something went wrong displaying this screen. Your progress is safely saved on your device.
          </p>
          <button
            type="button"
            onClick={this.handleReload}
            className="bm-btn-gold rounded-2xl px-6 py-3 font-display font-extrabold text-sm"
          >
            Reload Game
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
