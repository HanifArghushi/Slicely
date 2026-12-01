'use client'

import React, { Component, ErrorInfo, ReactNode } from 'react'
import { Button } from '@/components/ui'

interface Props {
  children: ReactNode
  fallback?: ReactNode
}

interface State {
  hasError: boolean
  error: Error | null
}

// error translations
const translations = {
  fi: {
    title: 'Jotain meni pieleen',
    message: 'Pahoittelut! Sivulla tapahtui virhe.',
    tryAgain: 'Yritä uudelleen',
    goHome: 'Palaa etusivulle',
  },
  en: {
    title: 'Something went wrong',
    message: 'Sorry! An error occurred on this page.',
    tryAgain: 'Try again',
    goHome: 'Go to homepage',
  },
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // log error for debugging 
    console.error('ErrorBoundary caught an error:', error, errorInfo)
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null })
  }

  handleGoHome = () => {
    window.location.href = '/'
  }

  render() {
    if (this.state.hasError) {
      // if custom fallback is provided, use it
      if (this.props.fallback) {
        return this.props.fallback
      }

      // get language from localStorage (since we can't use hooks in class component)
      let language: 'fi' | 'en' = 'fi'
      if (typeof window !== 'undefined') {
        try {
          const stored = localStorage.getItem('language-storage')
          if (stored) {
            const parsed = JSON.parse(stored)
            language = parsed.state?.language || 'fi'
          }
        } catch {
          // ignore parsing errors
        }
      }

      const t = translations[language]

      return (
        <div className="min-h-[50vh] flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-lg shadow-lg border border-red-200 p-6 text-center">
            {/* error icon */}
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg 
                className="w-8 h-8 text-red-600" 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path 
                  strokeLinecap="round" 
                  strokeLinejoin="round" 
                  strokeWidth={2} 
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" 
                />
              </svg>
            </div>

            {/* error message */}
            <h2 className="text-xl font-bold text-gray-900 mb-2">{t.title}</h2>
            <p className="text-gray-600 mb-6">{t.message}</p>

            {/* debug info in development */}
            {process.env.NODE_ENV === 'development' && this.state.error && (
              <div className="bg-gray-100 rounded p-3 mb-6 text-left">
                <p className="text-xs font-mono text-red-600 break-all">
                  {this.state.error.message}
                </p>
              </div>
            )}

            {/* action buttons */}
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button onClick={this.handleRetry} variant="primary">
                {t.tryAgain}
              </Button>
              <Button onClick={this.handleGoHome} variant="secondary">
                {t.goHome}
              </Button>
            </div>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}

export default ErrorBoundary
