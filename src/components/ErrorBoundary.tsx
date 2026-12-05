import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('PrimeMoves ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendlyMessage =
        'Something went wrong while loading this view. Please refresh or try again.';
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed?.error && parsed?.operationType) {
          friendlyMessage =
            'We could not complete a database request due to permissions or connectivity. Please sign in with an authorized account or retry.';
        }
      } catch {
        // Use default friendly message
      }

      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center px-6 py-12">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8">
            <h1 className="text-xl font-bold text-[#0B225B] mb-2">
              Unable to load page
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed mb-6">
              {friendlyMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#F95B00] hover:bg-[#DF4F00] rounded-lg transition-colors whitespace-nowrap"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
