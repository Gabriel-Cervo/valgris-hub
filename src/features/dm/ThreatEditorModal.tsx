import React, { useEffect, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { ImagePicker } from '../../components/ImagePicker';
import { slugify } from '../../lib/obsidian-parser';
import { ATTRIBUTES, DIE_STEPS, ELEMENTS } from '../../lib/op2-rules';
import type {
  AttributeKey,
  DieStep,
  ElementType,
  NamedDescription,
  ThreatEntry,
  ThreatRole,
} from '../../types';
import { THREAT_ROLE_LABELS } from './dm-utils';

interface ThreatEditorModalProps {
  initialThreat: ThreatEntry;
  isNew: boolean;
  onSave: (threat: ThreatEntry) => void;
  onClose: () => void;
}

const ELEMENT_LIST: ElementType[] = [
  'mundano',
  'sangue',
  'morte',
  'conhecimento',
  'energia',
  'medo',
];

const ROLE_LIST: ThreatRole[] = ['lacaio', 'chefe', 'forca-invencivel', 'npc'];

export const ThreatEditorModal: React.FC<ThreatEditorModalProps> = ({
  initialThreat,
  isNew,
  onSave,
  onClose,
}) => {
  const [draft, setDraft] = useState<ThreatEntry>(() => structuredClone(initialThreat));

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const updateField = <K extends keyof ThreatEntry>(key: K, value: ThreatEntry[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const updateAttribute = (attr: AttributeKey, die: DieStep) => {
    setDraft((prev) => ({
      ...prev,
      attributes: { ...prev.attributes, [attr]: die },
    }));
  };

  const updateListEntry = (
    field: 'attacks' | 'abilities' | 'strategy' | 'anchors',
    index: number,
    patch: Partial<NamedDescription>
  ) => {
    setDraft((prev) => ({
      ...prev,
      [field]: prev[field].map((item, i) => (i === index ? { ...item, ...patch } : item)),
    }));
  };

  const addListEntry = (
    field: 'attacks' | 'abilities' | 'strategy' | 'anchors',
    template: NamedDescription
  ) => {
    setDraft((prev) => ({
      ...prev,
      [field]: [...prev[field], template],
    }));
  };

  const removeListEntry = (
    field: 'attacks' | 'abilities' | 'strategy' | 'anchors',
    index: number
  ) => {
    setDraft((prev) => ({
      ...prev,
      [field]: prev[field].filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = draft.name.trim();
    if (!cleanName) return;

    const finalThreat: ThreatEntry = {
      ...draft,
      id: isNew ? `threat-${slugify(cleanName) || Date.now().toString(36)}` : draft.id,
      name: cleanName,
      pv: Math.max(1, Number(draft.pv) || 1),
      level: Math.max(1, Number(draft.level) || 1),
      attacks: draft.attacks.filter((a) => a.name.trim() || a.desc.trim()),
      abilities: draft.abilities.filter((a) => a.name.trim() || a.desc.trim()),
      strategy: draft.strategy.filter((s) => s.name.trim() || s.desc.trim()),
      anchors: draft.anchors.filter((a) => a.name.trim() || a.desc.trim()),
    };

    onSave(finalThreat);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="threat-editor-title"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="z-panel z-panel--shadow flex max-h-[90dvh] w-full max-w-3xl flex-col"
      >
        <div className="flex items-start justify-between gap-3 border-b-2 border-z-paper px-6 py-4">
          <div className="min-w-0">
            <h2
              id="threat-editor-title"
              className="z-title text-[24px] leading-tight text-z-paper"
            >
              {isNew ? 'Nova ameaça (OP2 — Criatura)' : `Editar ${initialThreat.name}`}
            </h2>
            <p className="mt-1 font-typewriter text-[12px] text-z-ink3">
              Compatível com Template - Criatura.md e Fantasy Statblocks do Obsidian.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="z-btn-ghost flex h-8 w-8 items-center justify-center p-0"
            aria-label="Fechar editor"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {/* Imagem (só o Mestre vê o escudo, então só ele envia) */}
          <div className="flex flex-wrap items-center gap-3">
            {draft.imageUrl ? (
              <img
                src={draft.imageUrl}
                alt=""
                className="h-16 w-16 shrink-0 border-2 border-z-paper object-cover"
              />
            ) : null}
            <div>
              <p className="text-[13px] text-z-ink2">Imagem da ameaça (opcional)</p>
              <ImagePicker
                className="mt-1"
                value={draft.imageUrl}
                subject={`imagem de ${draft.name || 'ameaça'}`}
                onChange={(imageUrl) => updateField('imageUrl', imageUrl ?? undefined)}
              />
            </div>
          </div>

          {/* Identidade */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block text-[13px] text-z-ink2 sm:col-span-2">
              Nome da ameaça *
              <input
                type="text"
                required
                value={draft.name}
                onChange={(e) => updateField('name', e.target.value)}
                placeholder="Ex.: Lobo da Névoa…"
                className="z-input mt-1 w-full px-3 py-2 text-[14px]"
              />
            </label>
            <label className="block text-[13px] text-z-ink2">
              Elemento
              <select
                value={draft.element}
                onChange={(e) => updateField('element', e.target.value as ElementType)}
                className="z-input mt-1 w-full px-3 py-2 text-[14px]"
              >
                {ELEMENT_LIST.map((el) => (
                  <option key={el} value={el}>
                    {ELEMENTS[el].label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-[13px] text-z-ink2">
              Papel
              <select
                value={draft.role}
                onChange={(e) => updateField('role', e.target.value as ThreatRole)}
                className="z-input mt-1 w-full px-3 py-2 text-[14px]"
              >
                {ROLE_LIST.map((r) => (
                  <option key={r} value={r}>
                    {THREAT_ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Valores numéricos + Caso */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <label className="block text-[13px] text-z-ink2">
              Nível
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={20}
                value={draft.level}
                onChange={(e) => updateField('level', Number(e.target.value))}
                className="z-input mt-1 w-full px-3 py-2 text-[14px] tabular-nums"
              />
            </label>
            <label className="block text-[13px] text-z-ink2">
              PV
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={999}
                value={draft.pv}
                onChange={(e) => updateField('pv', Number(e.target.value))}
                className="z-input mt-1 w-full px-3 py-2 text-[14px] tabular-nums"
              />
            </label>
            <label className="block text-[13px] text-z-ink2">
              RD / Armadura
              <input
                type="text"
                value={draft.rd}
                onChange={(e) => updateField('rd', e.target.value)}
                placeholder="Ex.: 2 ou —…"
                className="z-input mt-1 w-full px-3 py-2 text-[14px]"
              />
            </label>
            <label className="block text-[13px] text-z-ink2 sm:col-span-2">
              Caso / Sessão
              <input
                type="text"
                value={draft.caseName ?? ''}
                onChange={(e) => updateField('caseName', e.target.value)}
                placeholder="Ex.: A Noite de Yule…"
                className="z-input mt-1 w-full px-3 py-2 text-[14px]"
              />
            </label>
          </div>

          {/* Atributos */}
          <div className="grid gap-3 sm:grid-cols-3">
            {(['fisico', 'mente', 'emocao'] as AttributeKey[]).map((attr) => (
              <label key={attr} className="block text-[13px] text-z-ink2">
                {ATTRIBUTES[attr].label}
                <select
                  value={draft.attributes[attr]}
                  onChange={(e) => updateAttribute(attr, e.target.value as DieStep)}
                  className="z-input mt-1 w-full px-3 py-2 text-[14px] font-medium"
                >
                  {DIE_STEPS.map((die) => (
                    <option key={die} value={die}>
                      {die}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>

          {/* Presença, Perícias, Imunidades, Opressão */}
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-[13px] text-z-ink2">
              Presença Perturbadora
              <input
                type="text"
                value={draft.presence}
                onChange={(e) => updateField('presence', e.target.value)}
                placeholder="2d4 PD (Disciplina DT 7 reduz à metade)…"
                className="z-input mt-1 w-full px-3 py-2 text-[14px]"
              />
            </label>
            <label className="block text-[13px] text-z-ink2">
              Perícias
              <input
                type="text"
                value={draft.skillsText}
                onChange={(e) => updateField('skillsText', e.target.value)}
                placeholder="Acrobacia d6, Luta d8, Percepção d6…"
                className="z-input mt-1 w-full px-3 py-2 text-[14px]"
              />
            </label>
            <label className="block text-[13px] text-z-ink2">
              Imunidades
              <input
                type="text"
                value={draft.immunities ?? ''}
                onChange={(e) => updateField('immunities', e.target.value)}
                placeholder="Dano de Morte, veneno (ou —)…"
                className="z-input mt-1 w-full px-3 py-2 text-[14px]"
              />
            </label>
            <label className="block text-[13px] text-z-ink2">
              Opressão elemental
              <input
                type="text"
                value={draft.oppression ?? ''}
                onChange={(e) => updateField('oppression', e.target.value)}
                placeholder="Oprimida por Energia (+1 passo e ignora RD)…"
                className="z-input mt-1 w-full px-3 py-2 text-[14px]"
              />
            </label>
          </div>

          {/* Descrição */}
          <label className="block text-[13px] text-z-ink2">
            Descrição narrável (exibida e exportada em MAIÚSCULAS)
            <textarea
              rows={3}
              value={draft.description ?? ''}
              onChange={(e) => updateField('description', e.target.value)}
              placeholder="Aparência concreta da criatura para narrar aos jogadores…"
              className="z-input mt-1 w-full px-3 py-2 text-[14px]"
            />
          </label>

          {/* Listas dinâmicas separadas por fio 1px (sem caixas aninhadas) */}
          {(
            [
              {
                key: 'attacks',
                title: 'Ataques',
                namePlaceholder: 'Ataque corpo a corpo — Garras…',
                descPlaceholder: 'Teste d8 + d6 · Dano RA + 2…',
              },
              {
                key: 'abilities',
                title: 'Habilidades',
                namePlaceholder: 'Nome da habilidade (Fase geral)…',
                descPlaceholder: 'Teste, efeito e reação dos personagens…',
              },
              {
                key: 'strategy',
                title: 'Estratégia e roteiro por rodada',
                namePlaceholder: 'Rodada 1 (ou Tática)…',
                descPlaceholder: 'Como a criatura age sob pressão…',
              },
              {
                key: 'anchors',
                title: 'Âncoras / Enigma de Medo',
                namePlaceholder: 'Âncora — Nome…',
                descPlaceholder: 'Onde está · Pistas · Como destruir · Efeito…',
              },
            ] as const
          ).map((section) => (
            <div key={section.key} className="border-t border-z-rule pt-4">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <span className="text-[14px] font-medium text-ink">{section.title}</span>
                <button
                  type="button"
                  onClick={() => addListEntry(section.key, { name: '', desc: '' })}
                  className="z-btn ctl-sm gap-1"
                >
                  <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Adicionar
                </button>
              </div>
              {draft[section.key].length === 0 ? (
                <p className="text-[13px] text-z-ink3">Nenhum item adicionado.</p>
              ) : (
                <div className="space-y-2">
                  {draft[section.key].map((item, idx) => (
                    <div key={idx} className="flex flex-col gap-2 sm:flex-row">
                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) =>
                          updateListEntry(section.key, idx, { name: e.target.value })
                        }
                        placeholder={section.namePlaceholder}
                        className="z-input px-2.5 py-1.5 text-[13px] sm:w-2/5"
                      />
                      <input
                        type="text"
                        value={item.desc}
                        onChange={(e) =>
                          updateListEntry(section.key, idx, { desc: e.target.value })
                        }
                        placeholder={section.descPlaceholder}
                        className="z-input flex-1 px-2.5 py-1.5 text-[13px]"
                      />
                      <button
                        type="button"
                        onClick={() => removeListEntry(section.key, idx)}
                        className="z-btn-ghost self-end p-1.5 text-z-ink3 hover:text-z-app2 sm:self-center"
                        aria-label="Remover item"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}

          {/* Lenda & Notas */}
          <div className="grid gap-3 border-t border-z-rule pt-4 sm:grid-cols-2">
            <label className="block text-[13px] text-z-ink2">
              Lenda (medo que moldou a criatura)
              <textarea
                rows={2}
                value={draft.legend ?? ''}
                onChange={(e) => updateField('legend', e.target.value)}
                placeholder="História contada com medo que afinou a Membrana…"
                className="z-input mt-1 w-full px-3 py-2 text-[14px]"
              />
            </label>
            <label className="block text-[13px] text-z-ink2">
              Notas do Mestre (escala, uso em mesa)
              <textarea
                rows={2}
                value={draft.dmNotes ?? ''}
                onChange={(e) => updateField('dmNotes', e.target.value)}
                placeholder="Ajustes de escala, segredos ou consequências…"
                className="z-input mt-1 w-full px-3 py-2 text-[14px]"
              />
            </label>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t-2 border-z-paper px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="z-btn ctl-lg"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={!draft.name.trim()}
            className="z-btn-primary ctl-lg"
          >
            {isNew ? 'Criar ameaça' : 'Salvar alterações'}
          </button>
        </div>
      </form>
    </div>
  );
};
