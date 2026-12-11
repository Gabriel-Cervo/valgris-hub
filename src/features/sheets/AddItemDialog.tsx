import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, PackagePlus, Search, X } from 'lucide-react';
import type { CardData, CharacterSheet, PlayerSheetPatch, QuickCardInput } from '../../types';

interface AddItemDialogProps {
  sheet: CharacterSheet;
  allCards: CardData[];
  onClose: () => void;
  onUpdateOperational: (patch: PlayerSheetPatch) => void;
}

type Step = 'choose' | 'existing' | 'new';

/** Gera um id seguro (minúsculas, números e hífens) para a carta rápida. */
function makeQuickCardId(title: string): string {
  const slug = title
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 28);
  const rand = Math.random().toString(36).slice(2, 7);
  return `${slug || 'item'}-${Date.now().toString(36)}${rand}`;
}

/** Cartas que o jogador pode pegar: itens liberados pelo Mestre, sem dono e ainda fora da ficha. */
export function listReleasedItemCards(allCards: CardData[], sheet: CharacterSheet): CardData[] {
  return allCards.filter(
    (c) =>
      c.tipo === 'item' &&
      c.visibility !== 'dm_only' &&
      !c.hidden &&
      !c.ownerSheetId &&
      !sheet.assignedCardIds.includes(c.id)
  );
}

/**
 * "+" do alforge para jogadores: escolhe entre pegar um item que já existe (liberado pelo Mestre)
 * ou criar uma carta rápida (nome, efeito e cargas) já ligada à ficha.
 */
export const AddItemDialog: React.FC<AddItemDialogProps> = ({
  sheet,
  allCards,
  onClose,
  onUpdateOperational,
}) => {
  const [step, setStep] = useState<Step>('choose');
  const [search, setSearch] = useState('');
  const [titulo, setTitulo] = useState('');
  const [efeito, setEfeito] = useState('');
  const [cargas, setCargas] = useState<string>('0');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const available = useMemo(() => listReleasedItemCards(allCards, sheet), [allCards, sheet]);
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return available.filter((c) => !q || c.titulo.toLowerCase().includes(q));
  }, [available, search]);

  const handlePick = (card: CardData) => {
    onUpdateOperational({ addCardIds: [card.id] });
    onClose();
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const name = titulo.trim();
    if (!name) return;
    const card: QuickCardInput = {
      id: makeQuickCardId(name),
      titulo: name,
      efeito: efeito.trim(),
    };
    if (cargas === 'unico') card.cargas = 'unico';
    else if (Number(cargas) > 0) card.cargas = Number(cargas);
    onUpdateOperational({ newCards: [card] });
    onClose();
  };

  const content = (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-item-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="z-panel z-panel--shadow flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b-[3px] border-z-rule px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            {step !== 'choose' ? (
              <button
                type="button"
                onClick={() => setStep('choose')}
                aria-label="Voltar"
                className="z-btn-ghost inline-flex h-8 w-8 shrink-0 items-center justify-center p-0"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}
            <h2 id="add-item-title" className="font-gothic text-[26px] leading-none text-z-paper">
              {step === 'choose' ? 'Adicionar ao alforge' : step === 'existing' ? 'Item existente' : 'Novo item'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="z-btn-ghost inline-flex h-8 w-8 shrink-0 items-center justify-center p-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {step === 'choose' ? (
          <div className="grid gap-3 p-4">
            <button
              type="button"
              data-testid="add-item-new"
              onClick={() => setStep('new')}
              className="z-panel flex items-start gap-3 p-3 text-left hover:border-[var(--main)]"
            >
              <PackagePlus className="mt-0.5 h-5 w-5 shrink-0" style={{ color: 'var(--main)' }} aria-hidden="true" />
              <span>
                <span className="block font-anton text-[18px] text-z-paper">Novo item</span>
                <span className="block font-typewriter text-[14px] text-z-ink2">
                  Cria uma carta rápida: nome, efeito e cargas.
                </span>
              </span>
            </button>
            <button
              type="button"
              data-testid="add-item-existing"
              onClick={() => setStep('existing')}
              className="z-panel flex items-start gap-3 p-3 text-left hover:border-[var(--main)]"
            >
              <Search className="mt-0.5 h-5 w-5 shrink-0" style={{ color: 'var(--main)' }} aria-hidden="true" />
              <span>
                <span className="block font-anton text-[18px] text-z-paper">Item existente</span>
                <span className="block font-typewriter text-[14px] text-z-ink2">
                  Escolhe entre as cartas que o Mestre liberou ({available.length}).
                </span>
              </span>
            </button>
          </div>
        ) : null}

        {step === 'existing' ? (
          <div className="flex min-h-0 flex-col gap-2 p-4">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar item…"
              aria-label="Buscar item liberado"
              className="z-input px-2.5 py-1 text-[16px]"
              autoFocus
            />
            <div className="min-h-0 max-h-[50dvh] divide-y divide-z-rule overflow-y-auto">
              {filtered.length === 0 ? (
                <p className="py-4 text-center font-typewriter text-[14px] text-z-ink3">
                  {available.length === 0
                    ? 'O Mestre ainda não liberou itens para pegar.'
                    : 'Nenhum item com esse nome.'}
                </p>
              ) : (
                filtered.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handlePick(c)}
                    className="flex w-full items-start justify-between gap-3 px-2 py-2 text-left text-z-ink2 hover:text-z-paper"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-anton text-[16px]">{c.titulo}</span>
                      {c.efeito ? (
                        <span className="line-clamp-2 block font-typewriter text-[13px] text-z-ink3">
                          {c.efeito}
                        </span>
                      ) : null}
                    </span>
                    <span className="shrink-0 font-anton text-[13px]" style={{ color: 'var(--main)' }}>
                      + Pegar
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        ) : null}

        {step === 'new' ? (
          <form onSubmit={handleCreate} className="grid gap-3 p-4">
            <label className="grid gap-1">
              <span className="font-anton text-[14px] text-z-ink2">Nome</span>
              <input
                type="text"
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                maxLength={60}
                required
                autoFocus
                className="z-input px-2.5 py-1.5 text-[16px]"
              />
            </label>
            <label className="grid gap-1">
              <span className="font-anton text-[14px] text-z-ink2">Efeito (opcional)</span>
              <textarea
                rows={3}
                value={efeito}
                onChange={(e) => setEfeito(e.target.value)}
                maxLength={600}
                className="z-input px-2.5 py-1.5 text-[16px]"
              />
            </label>
            <label className="grid gap-1">
              <span className="font-anton text-[14px] text-z-ink2">Cargas</span>
              <select
                value={cargas}
                onChange={(e) => setCargas(e.target.value)}
                className="z-input px-2.5 py-1.5 text-[16px]"
              >
                <option value="0">Sem cargas</option>
                <option value="unico">Uso único</option>
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={String(n)}>
                    {n} {n === 1 ? 'carga' : 'cargas'}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={onClose} className="z-btn-ghost ctl-sm">
                Cancelar
              </button>
              <button type="submit" data-testid="add-item-create" disabled={!titulo.trim()} className="z-btn ctl-sm disabled:opacity-50">
                Adicionar à ficha
              </button>
            </div>
          </form>
        ) : null}
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
};
