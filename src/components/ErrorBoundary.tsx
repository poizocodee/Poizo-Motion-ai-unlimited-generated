import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Terjadi kesalahan saat menampilkan aplikasi.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('[ErrorBoundary]', error);
  }

  handleReset = () => {
    try {
      localStorage.removeItem('gerak-studio-project-v5');
      localStorage.removeItem('gerak-studio-project-v4');
    } catch {
      // Ignore storage errors
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-screen bg-[#0D0F12] text-[#F1F5F9] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-xl bg-[#14171C] border border-[#252A34] p-6 space-y-4">
            <h1 className="font-display text-lg font-semibold text-[#FDE68A]">
              Studio mengalami gangguan tampilan
            </h1>
            <p className="text-xs text-[#CBD5E1] leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={this.handleReset}
              className="w-full py-2.5 px-4 rounded-lg bg-[#E8A838] hover:bg-[#F0B84F] text-[#0D0F12] text-xs font-semibold transition-colors"
            >
              Muat Ulang &amp; Bersihkan Cache Proyek
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
