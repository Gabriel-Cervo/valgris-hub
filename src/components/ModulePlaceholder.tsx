import React from 'react';
import { Castle, Compass, Layers, ScrollText, ShieldAlert } from 'lucide-react';
import { useCampaign } from '../lib/store';
import type { AppTab } from '../types';

interface ModulePlaceholderProps {
  tab: AppTab;
}

const MODULE_META: Record<
  AppTab,
  {
    title: string;
    subtitle: string;
    featurePath: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  sheets: {
    title: 'Fichas de Personagem',
    subtitle: 'Fichas interativas OP2 Beta 1.2 com rolador de passos, PV/PD/PA, Dado de Pavor, Lesões e Traumas.',
    featurePath: 'src/features/sheets',
    icon: ScrollText,
  },
  cards: {
    title: 'Cartas & Ateliê de Impressão',
    subtitle: 'Baralho digital atribuível aos PJs e estúdio A4 Valgris Press com versos elementais.',
    featurePath: 'src/features/cards',
    icon: Layers,
  },
  castle: {
    title: 'Castelo de Valgris',
    subtitle: 'Árvore de melhorias em filigrana obsidiana, recursos da base e Biblioteca Infinita (Tarot).',
    featurePath: 'src/features/castle',
    icon: Castle,
  },
  hexcrawl: {
    title: 'Mapa 3D dos Vosges',
    subtitle: 'Exploração Hexcrawl 3D com miniaturas KayKit e Fog of War em 4 níveis sincronizado.',
    featurePath: 'src/features/hexcrawl',
    icon: Compass,
  },
  dm: {
    title: 'Escudo do Mestre',
    subtitle: 'Rastreador de combate por fases do Beta 1.2, bestiário de ameaças, pontos de interesse e controle de Membrana.',
    featurePath: 'src/features/dm',
    icon: ShieldAlert,
  },
};

export const ModulePlaceholder: React.FC<ModulePlaceholderProps> = ({ tab }) => {
  const { state } = useCampaign();
  const meta = MODULE_META[tab];
  const Icon = meta.icon;

  const stats: { label: string; value: string }[] = (() => {
    switch (tab) {
      case 'sheets':
        return [
          { label: 'Personagens ativos', value: String(state.sheets.length) },
          { label: 'Pratas do grupo', value: String(state.resources.silver) },
          { label: 'Rolagens registradas', value: String(state.rollHistory.length) },
        ];
      case 'cards':
        return [
          { label: 'Cartas disponíveis', value: String(state.cards.length) },
          { label: 'Versos elementais', value: '8 artes PNG' },
          { label: 'Impressão', value: 'A4 pronta' },
        ];
      case 'castle': {
        const activeCount = state.castle.nodes.filter((n) => n.status === 'active').length;
        const availableCount = state.castle.nodes.filter((n) => n.status === 'available').length;
        const lockedCount = state.castle.nodes.filter((n) => n.status === 'locked').length;
        return [
          { label: 'Alas ativas', value: String(activeCount) },
          { label: 'Disponíveis / Bloqueadas', value: `${availableCount} / ${lockedCount}` },
          { label: 'Pratas · Atenção · Suprimento', value: `${state.castle.silver} · ${state.castle.attention} · ${state.castle.supplyDie}` },
        ];
      }
      case 'hexcrawl':
        return [
          { label: 'Região carregada', value: state.hexcrawl.title },
          { label: 'Hexágonos no mapa', value: String(state.hexcrawl.hexes.length) },
          { label: 'Atmosfera', value: state.hexcrawl.atmosphere },
        ];
      case 'dm':
        return [
          { label: 'Ameaças no bestiário', value: String(state.dm?.threats.length ?? 0) },
          { label: 'Pontos de interesse', value: String(state.dm?.challenges.length ?? 0) },
          { label: 'Membrana atual', value: state.dm?.encounter.membraneState ?? state.castle.membraneState },
        ];
    }
  })();

  return (
    <section className="mx-auto max-w-5xl px-4 py-10">
      <div className="grimoire-panel-filigree animate-grimoire-in rounded-lg p-7">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md border border-cobalt-500/40 bg-cobalt-900/30 text-ivory-50">
            <Icon className="h-6 w-6 text-ivory-50" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-semibold text-ivory-50">{meta.title}</h1>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ivory-300">
              {meta.subtitle}
            </p>
          </div>
        </div>

        <div className="grimoire-divider my-6" />

        <div className="grid gap-4 sm:grid-cols-3">
          {stats.map((item) => (
            <div
              key={item.label}
              className="rounded-md border border-slate-800 bg-obsidian-950/65 px-4 py-3"
            >
              <div className="text-xs text-ivory-400">{item.label}</div>
              <div className="mt-1 text-lg font-semibold text-ivory-50 tabular-nums">
                {item.value}
              </div>
            </div>
          ))}
        </div>

        <p className="mt-6 text-xs text-ivory-400">
          Fundação conectada ao estado reativo da campanha. Módulo aguardando montagem em{' '}
          <code className="rounded bg-obsidian-950 px-1.5 py-0.5 text-cobalt-300">
            {meta.featurePath}
          </code>
          .
        </p>
      </div>
    </section>
  );
};
