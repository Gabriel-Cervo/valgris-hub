import React from 'react';
import { AlertTriangle, RotateCw } from 'lucide-react';

interface WebGLErrorBoundaryProps {
  children: React.ReactNode;
  onRetry?: () => void;
}

interface WebGLErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export function checkWebGLSupport(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext('webgl', { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext('experimental-webgl');
    return Boolean(gl);
  } catch {
    return false;
  }
}

export class WebGLErrorBoundary extends React.Component<
  WebGLErrorBoundaryProps,
  WebGLErrorBoundaryState
> {
  constructor(props: WebGLErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): WebGLErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Falha ao inicializar o contexto gráfico WebGL.',
    };
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '' });
    this.props.onRetry?.();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full items-center justify-center bg-void p-6">
          <div className="dossier-frame max-w-md rounded-[3px] p-6 text-center">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-[2px] border border-crimson-line bg-crimson-wash text-crimson-text">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-display text-[22px] font-semibold leading-tight text-ink">
              Mapa 3D indisponível neste dispositivo
            </h2>
            <p className="mt-2 text-[14px] leading-relaxed text-ink-secondary">
              O navegador não conseguiu iniciar a aceleração gráfica WebGL necessária para o
              tabuleiro cartográfico.
            </p>
            {this.state.message ? (
              <p className="mt-3 rounded-[2px] border border-line bg-input px-3 py-2 font-mono text-[13px] text-ink-muted">
                {this.state.message}
              </p>
            ) : null}
            <button
              type="button"
              onClick={this.handleReset}
              className="btn-primary mt-5 inline-flex items-center gap-2 px-4 py-2 text-[13px] font-medium"
            >
              <RotateCw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Tentar novamente
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
