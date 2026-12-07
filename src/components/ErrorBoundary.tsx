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

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'Something went wrong.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
          <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-sky-400/60 rounded-2xl p-6 text-center shadow-lg">
            <h1 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Something interrupted the planner
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-2">
              Please reload to restore your workspace safely.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-3d-sky mt-4 px-4 py-2 text-xs font-semibold bg-sky-600 hover:bg-sky-700 text-white rounded-lg"
            >
              Reload Planner
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
