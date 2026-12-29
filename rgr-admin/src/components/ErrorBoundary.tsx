import { Component, ErrorInfo, ReactNode } from 'react'

interface State {
  hasError: boolean
  message: string
}

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false, message: '' }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Unexpected error' }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Admin UI ErrorBoundary:', error, info)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#09090B] text-[#FAFAFA] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl bg-[#111113] border border-[#EF4444]/30 p-6 text-center">
            <h2 className="text-lg font-semibold text-[#EF4444]">Something went wrong</h2>
            <p className="text-sm text-[#A1A1AA] mt-2">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 px-4 py-2 rounded-xl bg-[#F5B82E] text-[#09090B] text-sm font-semibold cursor-pointer"
            >
              Reload Console
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
