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

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary capturou uma falha não tratada:', error, errorInfo)
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: undefined })
    window.location.href = '/inicio'
  }

  public render() {
    if (this.state.hasError) {
      return (
        <Erro500
          mensagem={this.state.error?.message || (this.state.error ? String(this.state.error) : undefined)}
          onReset={this.handleReset}
        />
      )
    }

    return this.props.children
  }
}

export default ErrorBoundary
