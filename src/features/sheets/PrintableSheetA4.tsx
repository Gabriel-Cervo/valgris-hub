import { clamp } from '../../lib/math';
import { useEscapeKey } from '../../lib/useEscapeKey';
import React, { useMemo, useState } from 'react';
import { Printer, X } from 'lucide-react';
import { DIE_SIDES, SKILLS } from '../../lib/op2-rules';
import type { CardData, CharacterSheet } from '../../types';
import { AttributesColumn } from './printable-a4/AttributesColumn';
import { BackPage } from './printable-a4/BackPage';
import { FooterStrip } from './printable-a4/FooterStrip';
import { IdentityColumn } from './printable-a4/IdentityColumn';
import { SkillsColumn } from './printable-a4/SkillsColumn';
import type { PrintableSkillRow } from './printable-a4/types';
import { profileAccent } from './sheet-utils';

interface PrintableSheetA4Props {
  sheet: CharacterSheet;
  personalCards: CardData[];
  ritualCards: CardData[];
  inkSaver?: boolean;
}

/**
 * Folha A4 paisagem Zine do Fim (297mm × 210mm, fundo #14110f): frente em 3 colunas e verso
 * (história, vínculos e relógios), para imprimir frente e verso.
 * Campos preenchíveis à mão usam apenas linha sublinhada ou quadrados vazados (zero caixas brancas).
 * NUNCA inclui `dmNotes` nem `secretNotes` para evitar vazamento na mesa física.
 */
export const PrintableSheetA4: React.FC<PrintableSheetA4Props> = ({
  sheet,
  personalCards,
  ritualCards,
  inkSaver = false,
}) => {
  const accent = profileAccent(sheet.profile);

  const sortedSkills = useMemo<PrintableSkillRow[]>(() => {
    const rows: PrintableSkillRow[] = SKILLS.map((def) => ({
      key: def.id,
      label: def.label,
      die: sheet.skills[def.id],
      attrDie: sheet.attributes[def.attribute],
    }));
    sheet.aptitudes.forEach((apt, idx) => {
      rows.push({
        key: `apt:${apt.name}:${idx}`,
        label: apt.name,
        die: apt.die,
        attrDie: sheet.attributes.mente,
      });
    });
    sheet.crafts.forEach((crf, idx) => {
      rows.push({
        key: `crf:${crf.name}:${idx}`,
        label: crf.name,
        die: crf.die,
        attrDie: sheet.attributes.mente,
      });
    });
    rows.sort((a, b) => {
      const diff = DIE_SIDES[b.die] - DIE_SIDES[a.die];
      if (diff !== 0) return diff;
      return a.label.localeCompare(b.label, 'pt-BR');
    });
    return rows;
  }, [sheet.skills, sheet.attributes, sheet.aptitudes, sheet.crafts]);

  // O alforge da frente mostra o que couber na sobra da coluna; o resto continua no verso.
  const [alforgeFit, setAlforgeFit] = useState<number | null>(null);
  const alforgeSpill = alforgeFit === null ? [] : personalCards.slice(alforgeFit);
  const nameFontSize = sheet.name.length > 14 ? '54px' : sheet.name.length > 9 ? '72px' : '92px';
  const pvCount = clamp(sheet.pv.max, 0, 20);
  const pdCount = clamp(sheet.pd.max, 0, 20);
  const paCount = clamp(sheet.pa.max, 0, 10);

  return (
    <div className={`a4-preview-wrapper${inkSaver ? ' print-ink-saver' : ''}`}>
      <div className="a4-scale-box">
        <article
          className="a4-sheet-zine"
          style={{
            display: 'flex',
            flexDirection: 'column',
            padding: '22px 24px 12px',
            fontFamily: 'var(--font-typewriter)',
          }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '296px 330px 1fr',
              gridTemplateRows: 'minmax(0, 1fr)',
              gap: '24px',
              flex: 1,
              minHeight: 0,
            }}
          >
            <IdentityColumn sheet={sheet} accent={accent} nameFontSize={nameFontSize} />
            <AttributesColumn
              sheet={sheet}
              accent={accent}
              alforgeCards={personalCards}
              alforgeFit={alforgeFit}
              onAlforgeFit={setAlforgeFit}
              pvCount={pvCount}
              pdCount={pdCount}
              paCount={paCount}
            />
            <SkillsColumn
              sheet={sheet}
              accent={accent}
              sortedSkills={sortedSkills}
              ritualCards={ritualCards}
            />
          </div>

          <FooterStrip sheet={sheet} accent={accent} />
        </article>
      </div>
      <div className="a4-scale-box">
        <BackPage sheet={sheet} accent={accent} alforgeSpill={alforgeSpill} />
      </div>
    </div>
  );
};

interface PrintPreviewModalProps {
  open: boolean;
  sheet: CharacterSheet;
  personalCards: CardData[];
  ritualCards: CardData[];
  onClose: () => void;
}

export const PrintPreviewModal: React.FC<PrintPreviewModalProps> = ({
  open,
  sheet,
  personalCards,
  ritualCards,
  onClose,
}) => {
  const [inkSaver, setInkSaver] = useState(false);
  useEscapeKey(onClose, open);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-z-black/95 print:static print:block print:bg-z-black"
      role="dialog"
      aria-modal="true"
      aria-label={`Prévia A4 para impressão — ${sheet.name}`}
    >
      <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-z-paper bg-z-black px-5 py-3">
        <div>
          <h2 className="z-title text-[24px] leading-tight text-z-paper">
            Folha A4 Zine — {sheet.name}
          </h2>
          <p className="font-typewriter text-[12px] text-z-ink3">
            A4 paisagem em 2 páginas, frente e verso (ativa “Gráficos de segundo plano” no diálogo de impressão; sem notas secretas do Mestre).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={inkSaver}
            onClick={() => setInkSaver((v) => !v)}
            title="Converte fundo escuro para claro ao imprimir em casa (menos tinta; padrão A3 preservado)"
            className={`z-btn ctl-lg ${inkSaver ? 'is-active' : ''}`}
          >
            Modo econômico
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="z-btn-primary ctl-lg gap-1.5"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            <span>Imprimir / Salvar PDF A4</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="z-btn ctl-lg gap-1.5"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            <span>Fechar</span>
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto print:overflow-visible">
        <PrintableSheetA4
          sheet={sheet}
          personalCards={personalCards}
          ritualCards={ritualCards}
          inkSaver={inkSaver}
        />
      </div>
    </div>
  );
};
