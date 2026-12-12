import React from 'react';
import { Check, Copy, Download } from 'lucide-react';

interface ExportItemRowProps {
  title: string;
  subtitle: React.ReactNode;
  /** Truncar título/subtítulo (padrão das listas; o Castelo não trunca o título). */
  truncateTitle?: boolean;
  truncateSubtitle?: boolean;
  copied: boolean;
  copyLabel: string;
  downloadLabel: string;
  onPreview: () => void;
  onCopy: () => void;
  onDownload: () => void;
}

/** Linha da lista de exportação: pré-visualizar, copiar e baixar um item em Markdown. */
export const ExportItemRow: React.FC<ExportItemRowProps> = ({
  title,
  subtitle,
  truncateTitle = true,
  truncateSubtitle = false,
  copied,
  copyLabel,
  downloadLabel,
  onPreview,
  onCopy,
  onDownload,
}) => (
  <div className="flex items-center justify-between gap-2 px-3 py-2.5 text-[13px]">
    <button type="button" onClick={onPreview} className="min-w-0 flex-1 text-left">
      <div className={`${truncateTitle ? 'truncate ' : ''}font-medium text-ink`}>{title}</div>
      <div className={`${truncateSubtitle ? 'truncate ' : ''}text-z-ink3`}>{subtitle}</div>
    </button>
    <div className="flex shrink-0 items-center gap-1">
      <button type="button" onClick={onCopy} className="z-btn p-1.5" aria-label={copyLabel}>
        {copied ? (
          <Check className="h-3.5 w-3.5 text-[#6bbd7a]" aria-hidden="true" />
        ) : (
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
        )}
      </button>
      <button type="button" onClick={onDownload} className="z-btn p-1.5" aria-label={downloadLabel}>
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  </div>
);
