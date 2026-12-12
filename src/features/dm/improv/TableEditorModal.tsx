import React, { useEffect, useRef, useState } from 'react';
import { newId } from '../../../lib/id';
import { X } from 'lucide-react';
import { exportTableToMarkdown } from '../../../lib/obsidian-exporter';
import { parseTableBlock } from '../../../lib/obsidian-parser';
import { uncoveredRolls } from '../../../lib/roll-tables';
import type { RollTable } from '../../../types';

interface TableEditorModalProps {
  /** Tabela a editar; `null` cria uma nova */
  table: RollTable | null;
  onSave: (table: RollTable) => void;
  onClose: () => void;
}

const HELP =
  'Uma linha por resultado. Com dado: "1: texto", "2-3: texto". Sem dado: "- texto" (sorteio simples).';

/** Edita a tabela no mesmo formato do bloco ```tabela``` do Obsidian. */
export const TableEditorModal: React.FC<TableEditorModalProps> = ({ table, onSave, onClose }) => {
  const initial = table
    ? exportTableToMarkdown(table).split('\n').slice(1, -1).join('\n')
    : 'nome: \ndado: 1d6\ncategoria: \n1: \n2: \n3: \n4: \n5: \n6: ';
  const [text, setText] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleSave = () => {
    const parsed = parseTableBlock(text);
    if (!parsed) {
      setError('Preencha "nome:" e pelo menos uma linha de resultado.');
      return;
    }
    const base: RollTable = table
      ? { ...parsed, id: table.id, origin: table.origin === 'fabrica' ? 'custom' : table.origin, sourceFile: table.sourceFile }
      : { ...parsed, id: newId('tabela'), origin: 'custom' };
    if (!base.sourceFile) delete base.sourceFile;
    const gaps = uncoveredRolls(base);
    if (gaps.length > 0) {
      setError(
        `O dado ${base.dice} tem números sem resultado (${gaps.slice(0, 6).join(', ')}${gaps.length > 6 ? '…' : ''}). Complete as faixas ou use "- texto" para sorteio simples.`
      );
      return;
    }
    onSave(base);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="table-editor-title"
      onClick={onClose}
    >
      <div className="z-panel flex max-h-[90dvh] w-full max-w-xl flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-3 border-b-[3px] border-z-rule px-4 py-3">
          <h2 id="table-editor-title" className="z-title text-[24px] leading-none text-z-app">
            {table ? 'editar tabela' : 'nova tabela'}
          </h2>
          <button type="button" onClick={onClose} className="z-btn-ghost flex h-8 w-8 items-center justify-center p-0" aria-label="Fechar">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="space-y-2 overflow-y-auto px-4 py-4">
          <label className="block font-typewriter text-[13px] text-z-ink2" htmlFor="table-editor-text">
            Tabela (mesmo formato do bloco <code>tabela</code> do Obsidian)
          </label>
          <textarea
            id="table-editor-text"
            ref={ref}
            rows={14}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setError(null);
            }}
            className="z-input w-full px-3 py-2 font-typewriter text-[14px] leading-relaxed"
            spellCheck={false}
          />
          <p className="font-typewriter text-[13px] text-z-ink3">{HELP} Chaves: nome, dado (1d4 1d6 1d8 1d10 1d12 1d20 2d6 d66), categoria, elemento, regiao.</p>
          {error ? (
            <p role="alert" className="font-typewriter text-[13px] text-z-app2">
              {error}
            </p>
          ) : null}
        </div>
        <div className="flex justify-end gap-2 border-t-[3px] border-z-rule px-4 py-3">
          <button type="button" onClick={onClose} className="z-btn-ghost ctl-md">
            Cancelar
          </button>
          <button type="button" onClick={handleSave} className="z-btn-primary ctl-md">
            Salvar tabela
          </button>
        </div>
      </div>
    </div>
  );
};
