import React from 'react';
import { Compass, Dices, History, Layers, ScrollText, Skull, Users } from 'lucide-react';
import { ELEMENTS } from '../../../lib/op2-rules';
import { pluralizePt, THREAT_ROLE_LABELS } from '../dm-utils';
import type { PendingImportFile } from './types';

export interface ExistingIds {
  threats: Set<string>;
  challenges: Set<string>;
  sheets: Set<string>;
  cards: Set<string>;
}

const ROW_CLASS =
  'flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-[13px]';

const StatusLabel: React.FC<{ isUpdate: boolean; update: string; fresh: string }> = ({
  isUpdate,
  update,
  fresh,
}) => (
  <span className={`shrink-0 font-medium ${isUpdate ? 'text-z-app' : 'text-[#6bbd7a]'}`}>
    {isUpdate ? update : fresh}
  </span>
);

/** Linha da fila de importação: resume o que cada nota reconhecida vai gerar. */
export const PendingImportRow: React.FC<{ item: PendingImportFile; existingIds: ExistingIds }> = ({
  item,
  existingIds,
}) => {
  const p = item.parsed;
  if (p.kind === 'unknown') {
    return (
      <div className="px-3.5 py-2.5 text-[13px] text-z-app2">
        <span className="font-medium">{item.sourceLabel}</span> — formato não
        reconhecido (precisa de frontmatter <code>tipo</code>, bloco{' '}
        <code>statblock</code>, <code>card</code>, <code>tabela</code> ou a seção Segredos e Pistas).
      </div>
    );
  }

  if (p.kind === 'threat') {
    const isUpdate = existingIds.threats.has(p.threat.id);
    return (
      <div className={ROW_CLASS}>
        <div className="flex min-w-0 items-center gap-2">
          <Skull className="h-4 w-4 shrink-0 text-z-app2" aria-hidden="true" />
          <span className="font-medium text-ink">{p.threat.name}</span>
          <span className="text-z-ink3">
            Ameaça · {ELEMENTS[p.threat.element].label} ·{' '}
            {THREAT_ROLE_LABELS[p.threat.role]} · PV {p.threat.pv}
          </span>
        </div>
        <StatusLabel isUpdate={isUpdate} update="Atualizará existente" fresh="Nova ameaça" />
      </div>
    );
  }

  if (p.kind === 'poi') {
    const isUpdate = existingIds.challenges.has(p.poi.id);
    return (
      <div className={ROW_CLASS}>
        <div className="flex min-w-0 items-center gap-2">
          <Compass className="h-4 w-4 shrink-0 text-z-app" aria-hidden="true" />
          <span className="font-medium text-ink">{p.poi.name}</span>
          <span className="text-z-ink3">
            Ponto de Interesse ·{' '}
            {pluralizePt(p.poi.information.length, 'pista', 'pistas')} ·{' '}
            {pluralizePt(p.poi.challenges.length, 'bloqueio', 'bloqueios')}
          </span>
        </div>
        <StatusLabel isUpdate={isUpdate} update="Atualizará existente" fresh="Novo desafio" />
      </div>
    );
  }

  if (p.kind === 'sheet') {
    const isUpdate = existingIds.sheets.has(p.sheet.id);
    return (
      <div className={ROW_CLASS}>
        <div className="flex min-w-0 items-center gap-2">
          <ScrollText className="h-4 w-4 shrink-0 text-z-ink2" aria-hidden="true" />
          <span className="font-medium text-ink">{p.sheet.name}</span>
          <span className="text-z-ink3">
            Ficha PJ · {p.sheet.profile} ({p.sheet.vocation}) Nv.{p.sheet.level}
            {p.cards.length > 0 ? ` · +${pluralizePt(p.cards.length, 'carta', 'cartas')}` : ''}
          </span>
        </div>
        <StatusLabel isUpdate={isUpdate} update="Atualizará ficha" fresh="Nova ficha" />
      </div>
    );
  }

  if (p.kind === 'npc' || p.kind === 'timeline' || p.kind === 'reputation') {
    const Icon = p.kind === 'timeline' ? History : Users;
    return (
      <div className={ROW_CLASS}>
        <div className="flex min-w-0 items-center gap-2">
          <Icon className="h-4 w-4 shrink-0 text-z-app" aria-hidden="true" />
          <span className="font-medium text-ink">
            {p.kind === 'npc' ? p.npc.name : p.kind === 'timeline' ? p.entry.title : item.sourceLabel}
          </span>
          <span className="text-z-ink3">
            {p.kind === 'npc'
              ? 'NPC'
              : p.kind === 'timeline'
                ? p.entry.kind === 'sessao'
                  ? 'Sessão'
                  : 'Evento'
                : pluralizePt(p.rows.length, 'vínculo de reputação', 'vínculos de reputação')}
          </span>
        </div>
        <span className="shrink-0 font-medium text-[#6bbd7a]">Crônica</span>
      </div>
    );
  }

  if (p.kind === 'prep') {
    return (
      <div className={ROW_CLASS}>
        <div className="flex min-w-0 items-center gap-2">
          <Dices className="h-4 w-4 shrink-0 text-z-app" aria-hidden="true" />
          <span className="font-medium text-ink">{item.sourceLabel}</span>
          <span className="text-z-ink3">
            {pluralizePt(p.tables.length, 'tabela', 'tabelas')} ·{' '}
            {pluralizePt(p.secrets.length, 'segredo', 'segredos')}
          </span>
        </div>
        <span className="shrink-0 font-medium text-[#6bbd7a]">Improviso</span>
      </div>
    );
  }

  return (
    <div className={ROW_CLASS}>
      <div className="flex min-w-0 items-center gap-2">
        <Layers className="h-4 w-4 shrink-0 text-z-app" aria-hidden="true" />
        <span className="font-medium text-ink">{pluralizePt(p.cards.length, 'carta', 'cartas')}</span>
        <span className="truncate text-z-ink3">
          ({p.cards.map((c) => c.titulo).slice(0, 3).join(', ')}
          {p.cards.length > 3 ? '…' : ''})
        </span>
      </div>
      <span className="shrink-0 font-medium text-[#6bbd7a]">Baralho</span>
    </div>
  );
};
