import React, { useEffect, useMemo, useState } from 'react';
import { FileCode2, X } from 'lucide-react';
import type { CardData, CardVisibility, CharacterSheet } from '../../types';
import { extractCardsFromMarkdown } from '../../lib/obsidian-parser';
import { formatSheetLabel, GROUP_OWNER_ID } from './cardLogic';

interface MarkdownImportModalProps {
  sheets: CharacterSheet[];
  onImport: (cards: CardData[]) => void;
  onClose: () => void;
}

const EXAMPLE_SNIPPET = `\`\`\`card
tipo: item
titulo: Frasco de Água do Solstício
subtitulo: Consumível · A Noite de Yule
elemento: conhecimento
icone: droplet
custo: "1 ação"
cargas: unico
efeito: Ao aspergir sobre uma soleira ou ferida, concede **+1 passo** no próximo teste de \`Disciplina\` ou recupera **1d4 PD**.
flavor: "Colhida na queda d'água que não congelou no solstício."
tamanho: poker
\`\`\``;

const pluralRules = new Intl.PluralRules('pt-BR');

export const MarkdownImportModal: React.FC<MarkdownImportModalProps> = ({
  sheets,
  onImport,
  onClose,
}) => {
  const [markdown, setMarkdown] = useState(EXAMPLE_SNIPPET);
  const [defaultOwner, setDefaultOwner] = useState<string>('');
  const [defaultVisibility, setDefaultVisibility] = useState<CardVisibility>('public');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const detected = useMemo(() => {
    const parsed = extractCardsFromMarkdown(markdown, 'Importado via Obsidian');
    return parsed.map((card) => ({
      ...card,
      ownerSheetId: card.ownerSheetId ?? (defaultOwner || null),
      visibility: card.visibility === 'dm_only' ? 'dm_only' : defaultVisibility,
      hidden: card.hidden || defaultVisibility === 'dm_only',
      custom: true,
    }));
  }, [markdown, defaultOwner, defaultVisibility]);

  const detectedLabel =
    pluralRules.select(detected.length) === 'one'
      ? `Adicionar ${detected.length} carta`
      : `Adicionar ${detected.length} cartas`;

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-black/80 backdrop-blur-[4px] flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="md-import-title"
        className="dossier-frame dossier-modal-surface animate-dossier-in max-w-2xl w-full overflow-hidden flex flex-col text-ink"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-line">
          <div className="flex items-center gap-2.5">
            <FileCode2 size={18} aria-hidden="true" className="text-ink-muted shrink-0" />
            <div>
              <h2
                id="md-import-title"
                className="font-display font-semibold text-[22px] leading-[1.15]"
              >
                Colar blocos <code>```card</code> do Obsidian
              </h2>
              <p className="text-[13px] mt-0.5 text-ink-muted">
                Cole uma nota inteira ou blocos <code>```card</code> — convertidos e adicionados ao baralho.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal (Esc)"
            className="btn-ghost p-2 text-ink-muted"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
            <label className="block">
              <span className="font-medium text-ink-secondary">
                Dono padrão (se não vier no bloco)
              </span>
              <select
                value={defaultOwner}
                onChange={(e) => setDefaultOwner(e.target.value)}
                className="dossier-input mt-1 w-full px-2.5 py-2 text-[13px]"
              >
                <option value="">Catálogo geral</option>
                <option value={GROUP_OWNER_ID}>Grupo (compartilhado)</option>
                {sheets.map((s) => (
                  <option key={s.id} value={s.id}>
                    {formatSheetLabel(s)}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="font-medium text-ink-secondary">
                Visibilidade padrão
              </span>
              <select
                value={defaultVisibility}
                onChange={(e) => setDefaultVisibility(e.target.value as CardVisibility)}
                className="dossier-input mt-1 w-full px-2.5 py-2 text-[13px]"
              >
                <option value="public">Visível aos jogadores</option>
                <option value="dm_only">Oculta (Só Mestre)</option>
              </select>
            </label>
          </div>

          <textarea
            rows={12}
            spellCheck={false}
            value={markdown}
            onChange={(e) => setMarkdown(e.target.value)}
            aria-label="Blocos card em Markdown"
            className="dossier-input w-full font-mono text-[13px] p-3"
            placeholder="Cole seus blocos ```card aqui…"
          />

          <div className="flex items-center justify-between text-[13px] border-t border-line-subtle pt-3">
            <span className="text-ink-secondary">
              Cartas detectadas:{' '}
              <strong className="font-medium text-ink tabular-nums">
                {detected.length}
              </strong>
              {detected.length > 0 ? (
                <span className="ml-2 text-ink-muted">
                  ({detected.map((c) => c.titulo).join(', ')})
                </span>
              ) : null}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-line bg-surface">
          <button
            type="button"
            onClick={onClose}
            className="btn-ghost px-4 py-2 text-[13px] font-medium"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={detected.length === 0}
            onClick={() => onImport(detected)}
            className="btn-primary px-4 py-2 text-[13px] font-medium"
          >
            {detectedLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
