import { Component } from 'react';
import { sanitizeUserError } from '../utils/errorMessages.js';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: sanitizeUserError(
        error?.message,
        'ALICE encountered an unexpected interface issue. Your saved session remains safe.'
      ),
    };
  }

  componentDidCatch() {
    // Keep error handling quiet without exposing raw stack traces to users
  }

  handleRecover = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="min-h-screen bg-[#F7F5F0] dark:bg-[#0E151B] text-[#263238] dark:text-[#F1F5F8] flex items-center justify-center p-6"
        >
          <div className="max-w-md w-full rounded-3xl bg-white dark:bg-[#17212B] border border-[#E2DFD6] dark:border-[#2C3C4B] p-6 sm:p-8 shadow-xs space-y-4">
            <h1 className="font-display text-xl font-bold">
              Something interrupted the screen
            </h1>
            <p className="text-sm sm:text-base text-[#4E5B61] dark:text-[#B6C5D3] leading-relaxed">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={this.handleRecover}
              className="inline-flex items-center justify-center min-h-[48px] px-5 py-2.5 rounded-xl bg-[#0F6668] hover:bg-[#0B4E50] dark:bg-[#2CA8AA] dark:hover:bg-[#218F91] text-white dark:text-[#0E151B] font-semibold text-base transition-colors cursor-pointer"
            >
              Return to ALICE
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
