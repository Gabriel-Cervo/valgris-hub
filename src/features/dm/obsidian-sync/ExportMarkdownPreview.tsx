import React from 'react';
import { Check, Copy } from 'lucide-react';

interface ExportMarkdownPreviewProps {
  title: string;
  markdown: string;
  copied: boolean;
  onCopy: () => void;
}

/** Painel de prévia do Markdown selecionado na exportação. */
export const ExportMarkdownPreview: React.FC<ExportMarkdownPreviewProps> = ({
  title,
  markdown,
  copied,
  onCopy,
}) => (
  <div className="flex flex-col border border-z-rule bg-[#1d1915] p-3">
    <div className="mb-2 flex items-center justify-between gap-2 text-[13px]">
      <span className="truncate font-medium text-ink">
        {title || 'Prévia do Markdown Obsidian'}
      </span>
      {markdown ? (
        <button type="button" onClick={onCopy} className="z-btn-ghost ctl-sm shrink-0 gap-1">
          {copied ? (
            <Check className="h-3.5 w-3.5 text-[#6bbd7a]" aria-hidden="true" />
          ) : (
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span className="btn-swap-label">
            <span className={copied ? 'invisible' : ''}>Copiar</span>
            <span className={copied ? '' : 'invisible'}>Copiado</span>
          </span>
        </button>
      ) : null}
    </div>
    <pre className="max-h-[350px] flex-1 overflow-auto whitespace-pre-wrap bg-z-black p-3 font-mono text-[13px] leading-relaxed text-z-ink2">
      {markdown ||
        'Clique em qualquer item à esquerda para inspecionar o Markdown pronto para o vault.'}
    </pre>
  </div>
);
