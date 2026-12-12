import React from 'react';
import { X } from 'lucide-react';

interface EditorDialogFrameProps {
  /** id do <h2>, usado em `aria-labelledby`. */
  titleId: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  /** `compact`: diálogo estreito, título em destaque (editor de tabelas). */
  variant?: 'default' | 'compact';
  /** Corpo (rolável) e rodapé do formulário. */
  children: React.ReactNode;
}

const VARIANTS = {
  default: {
    panel: 'z-panel z-panel--shadow flex max-h-[90dvh] w-full max-w-3xl flex-col',
    header: 'flex items-start justify-between gap-3 border-b-2 border-z-paper px-6 py-4',
    title: 'z-title text-[24px] leading-tight text-z-paper',
    closeLabel: 'Fechar editor',
  },
  compact: {
    panel: 'z-panel flex max-h-[90dvh] w-full max-w-xl flex-col',
    header: 'flex items-center justify-between gap-3 border-b-[3px] border-z-rule px-4 py-3',
    title: 'z-title text-[24px] leading-none text-z-app',
    closeLabel: 'Fechar',
  },
} as const;

/** Moldura comum dos editores do Mestre: fundo, diálogo acessível, cabeçalho e botão de fechar. */
export const EditorDialogFrame: React.FC<EditorDialogFrameProps> = ({
  titleId,
  title,
  subtitle,
  onClose,
  onSubmit,
  variant = 'default',
  children,
}) => {
  const styles = VARIANTS[variant];
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={onClose}
    >
      <form onSubmit={onSubmit} onClick={(e) => e.stopPropagation()} className={styles.panel}>
        <div className={styles.header}>
          <div className="min-w-0">
            <h2 id={titleId} className={styles.title}>
              {title}
            </h2>
            {subtitle ? <p className="mt-1 font-typewriter text-[12px] text-z-ink3">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="z-btn-ghost flex h-8 w-8 items-center justify-center p-0"
            aria-label={styles.closeLabel}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        {children}
      </form>
    </div>
  );
};
