import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full bg-[#eae5dc] text-[#181715] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[#f8f5ef] border border-[#181715]/20 p-6 space-y-4">
            <h1 className="font-display text-2xl font-semibold">Portfolio View Interrupted</h1>
            <p className="text-sm text-[#4a4640] leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-[#181715] text-[#f8f5ef] text-xs font-semibold hover:bg-[#2d2924] transition-colors"
            >
              Reload Galleria
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
