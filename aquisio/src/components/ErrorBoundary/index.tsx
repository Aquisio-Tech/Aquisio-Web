import { Component, type ErrorInfo, type ReactNode } from 'react'
import Erro500 from '../../pages/Erros/Erro500'

type Props = {
  children: ReactNode
}

type State = {
  hasError: boolean
  error?: Error
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
  }

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  public componentDidCatch(_error: Error, _errorInfo: ErrorInfo) {
    // Do not expose exception objects or stack traces in the browser console.
    console.error('ErrorBoundary capturou uma falha não tratada.')
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: undefined })
    window.location.href = '/inicio'
  }

  public render() {
    if (this.state.hasError) {
      return (
        <Erro500
          onReset={this.handleReset}
        />
      )
    }

    return this.props.children
  }
}

export default ErrorBoundary
