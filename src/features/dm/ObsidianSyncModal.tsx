import React, { useMemo, useState } from 'react';
import { useEscapeKey } from '../../lib/useEscapeKey';
import { Castle, Compass, Download, FileCode2, ScrollText, Skull, Upload, X } from 'lucide-react';
import {
  exportCastleStateToMarkdown,
  exportPoiToMarkdown,
  exportSheetToMarkdown,
  exportThreatToMarkdown,
} from '../../lib/obsidian-exporter';
import type { ParsedObsidianNote } from '../../lib/obsidian-parser';
import { ELEMENTS } from '../../lib/op2-rules';
import type { CampaignState } from '../../types';
import {
  buildCampaignMarkdownBundle,
  downloadMarkdownFile,
  mergeImportedNotesIntoCampaign,
  parseObsidianInput,
  pluralizePt,
} from './dm-utils';
import { ExportItemRow } from './obsidian-sync/ExportItemRow';
import { ExportMarkdownPreview } from './obsidian-sync/ExportMarkdownPreview';
import { buildImportSuccessMessage } from './obsidian-sync/import-message';
import { ImportDropZone } from './obsidian-sync/ImportDropZone';
import { PendingImportRow } from './obsidian-sync/PendingImportRow';
import type { ExportSection, PendingImportFile } from './obsidian-sync/types';

interface ObsidianSyncModalProps {
  open: boolean;
  state: CampaignState;
  onImportNotes: (parsedItems: ParsedObsidianNote[]) => void;
  onClose: () => void;
}

export const ObsidianSyncModal: React.FC<ObsidianSyncModalProps> = ({
  open,
  state,
  onImportNotes,
  onClose,
}) => {
  const [mode, setMode] = useState<'import' | 'export'>('import');
  const [pastedText, setPastedText] = useState('');
  const [uploadedFiles, setUploadedFiles] = useState<PendingImportFile[]>([]);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const [exportSection, setExportSection] = useState<ExportSection>('threats');
  const [previewMarkdown, setPreviewMarkdown] = useState<string>('');
  const [previewTitle, setPreviewTitle] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEscapeKey(onClose, open);

  const pastedParsed = useMemo<PendingImportFile | null>(() => {
    if (!pastedText.trim()) return null;
    return {
      id: 'pasted-input',
      sourceLabel: 'Texto colado',
      parsed: parseObsidianInput(pastedText, 'colado-manual.md'),
    };
  }, [pastedText]);

  const allPending = useMemo(() => {
    const items = [...uploadedFiles];
    if (pastedParsed) items.push(pastedParsed);
    return items;
  }, [uploadedFiles, pastedParsed]);

  const validPending = useMemo(
    () => allPending.filter((item) => item.parsed.kind !== 'unknown'),
    [allPending]
  );

  const existingIds = useMemo(() => {
    return {
      threats: new Set((state.dm?.threats ?? []).map((t) => t.id)),
      challenges: new Set((state.dm?.challenges ?? []).map((c) => c.id)),
      sheets: new Set(state.sheets.map((s) => s.id)),
      cards: new Set(state.cards.map((c) => c.id)),
    };
  }, [state]);

  if (!open) return null;

  const readFiles = async (fileList: FileList | File[]) => {
    const arr = Array.from(fileList);
    const next: PendingImportFile[] = [];
    for (const file of arr) {
      try {
        const text = await file.text();
        next.push({
          id: `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          sourceLabel: file.name,
          parsed: parseObsidianInput(text, file.name),
        });
      } catch {
        next.push({
          id: `${file.name}-err`,
          sourceLabel: file.name,
          parsed: { kind: 'unknown' },
        });
      }
    }
    setUploadedFiles((prev) => [...prev, ...next]);
    setImportMessage(null);
  };

  const handleConfirmImport = () => {
    if (validPending.length === 0) return;
    const notes = validPending.map((item) => item.parsed);
    const { summary } = mergeImportedNotesIntoCampaign(state, notes);
    onImportNotes(notes);
    setImportMessage(buildImportSuccessMessage(summary));
    setUploadedFiles([]);
    setPastedText('');
  };

  const copyMarkdown = async (key: string, md: string) => {
    try {
      await navigator.clipboard.writeText(md);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      downloadMarkdownFile(`${key}.md`, md);
    }
  };

  const showPreview = (title: string, md: string) => {
    setPreviewTitle(title);
    setPreviewMarkdown(md);
  };

  const threats = state.dm?.threats ?? [];
  const challenges = state.dm?.challenges ?? [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="obsidian-sync-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="z-panel z-panel--shadow flex max-h-[90dvh] w-full max-w-4xl flex-col"
      >
        {/* Cabeçalho */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-z-paper px-6 py-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <FileCode2 className="h-5 w-5 shrink-0 text-z-app" aria-hidden="true" />
            <div className="min-w-0">
              <h2
                id="obsidian-sync-title"
                className="z-title text-[24px] leading-tight text-z-paper"
              >
                Sincronização Obsidian (.md e statblock)
              </h2>
              <p className="mt-0.5 font-typewriter text-[12px] text-z-ink3">
                Importe notas ou blocos statblock/card do vault França Medieval ou exporte em Markdown.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <div
              role="group"
              aria-label="Modo de sincronização"
              className="inline-flex gap-1"
            >
              <button
                type="button"
                aria-pressed={mode === 'import'}
                onClick={() => setMode('import')}
                className={`z-btn ctl-sm gap-1.5 ${mode === 'import' ? 'is-active' : ''}`}
              >
                <Upload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Importar
              </button>
              <button
                type="button"
                aria-pressed={mode === 'export'}
                onClick={() => setMode('export')}
                className={`z-btn ctl-sm gap-1.5 ${mode === 'export' ? 'is-active' : ''}`}
              >
                <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Exportar
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="z-btn-ghost flex h-8 w-8 items-center justify-center p-0"
              aria-label="Fechar sincronização Obsidian"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Corpo */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {mode === 'import' ? (
            <div className="space-y-5">
              {importMessage ? (
                <div
                  role="status"
                  aria-live="polite"
                  className="border-l-2 border-l-[#4E9F6E] bg-[#1d1915] px-4 py-2.5 text-[13px] font-medium text-[#6bbd7a]"
                >
                  {importMessage}
                </div>
              ) : null}

              <ImportDropZone onFiles={(files) => void readFiles(files)} />

              {/* Colar Markdown */}
              <div>
                <label className="block text-[13px] font-medium text-z-ink2">
                  Ou cole Markdown / bloco <code className="font-mono text-z-app">statblock</code> /{' '}
                  <code className="font-mono text-z-app">card</code> diretamente
                  <textarea
                    rows={6}
                    value={pastedText}
                    onChange={(e) => {
                      setPastedText(e.target.value);
                      setImportMessage(null);
                    }}
                    placeholder={`---\ntipo: criatura\n…\n---\n\n\`\`\`statblock\nlayout: OP2 - Criatura Sangue\nname: Exemplo\n…\n\`\`\``}
                    className="z-input mt-1.5 w-full px-3 py-2 font-mono text-[13px]"
                  />
                </label>
              </div>

              {allPending.length > 0 ? (
                <div className="border-t border-z-rule pt-4">
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <h3 className="text-[14px] font-medium text-ink">
                      Pré-visualização ({validPending.length} de {allPending.length} reconhecidos)
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        setUploadedFiles([]);
                        setPastedText('');
                      }}
                      className="z-btn-ghost ctl-sm text-z-ink3"
                    >
                      Limpar fila
                    </button>
                  </div>

                  <div className="divide-y divide-z-rule border-y border-z-rule bg-[#1d1915]">
                    {allPending.map((item) => (
                      <PendingImportRow key={item.id} item={item} existingIds={existingIds} />
                    ))}
                  </div>

                  <div className="mt-4 flex justify-end">
                    <button
                      type="button"
                      disabled={validPending.length === 0}
                      onClick={handleConfirmImport}
                      className="z-btn-primary ctl-lg gap-1.5"
                    >
                      <Upload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      Importar {pluralizePt(validPending.length, 'item', 'itens')}
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="space-y-4">
              {/* Abas de exportação + Baixar Pacote */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-z-rule pb-3">
                <div className="flex flex-wrap items-center gap-4">
                  {(
                    [
                      { id: 'threats', label: `Ameaças (${threats.length})`, icon: Skull },
                      { id: 'challenges', label: `Desafios (${challenges.length})`, icon: Compass },
                      { id: 'sheets', label: `Fichas PJ (${state.sheets.length})`, icon: ScrollText },
                      { id: 'castle', label: 'Castelo de Valgris', icon: Castle },
                    ] as const
                  ).map((tab) => {
                    const Icon = tab.icon;
                    const active = exportSection === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setExportSection(tab.id)}
                        className={`z-btn ctl-sm gap-1.5 ${active ? 'is-active' : ''}`}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    downloadMarkdownFile(
                      `${state.meta.slug}-pacote-obsidian.md`,
                      buildCampaignMarkdownBundle(state)
                    )
                  }
                  className="z-btn-primary ctl-md gap-1.5"
                >
                  <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Baixar pacote (.md)
                </button>
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                {/* Lista de exportação */}
                <div className="max-h-[400px] divide-y divide-z-rule overflow-y-auto border-y border-z-rule bg-[#1d1915]">
                  {exportSection === 'threats' &&
                    threats.map((t) => {
                      const md = exportThreatToMarkdown(t);
                      return (
                        <ExportItemRow
                          key={t.id}
                          title={t.name}
                          subtitle={`${ELEMENTS[t.element].label} · PV ${t.pv}`}
                          copied={copiedKey === t.id}
                          copyLabel={`Copiar ${t.name}`}
                          downloadLabel={`Baixar ${t.name}`}
                          onPreview={() => showPreview(`${t.name}.md`, md)}
                          onCopy={() => void copyMarkdown(t.id, md)}
                          onDownload={() => downloadMarkdownFile(`${t.name}.md`, md)}
                        />
                      );
                    })}

                  {exportSection === 'challenges' &&
                    challenges.map((poi) => {
                      const md = exportPoiToMarkdown(poi);
                      return (
                        <ExportItemRow
                          key={poi.id}
                          title={poi.name}
                          subtitle={`${poi.caseName || 'Avulso'} ${poi.scene ? `· ${poi.scene}` : ''}`}
                          truncateSubtitle
                          copied={copiedKey === poi.id}
                          copyLabel={`Copiar ${poi.name}`}
                          downloadLabel={`Baixar ${poi.name}`}
                          onPreview={() => showPreview(`${poi.name}.md`, md)}
                          onCopy={() => void copyMarkdown(poi.id, md)}
                          onDownload={() => downloadMarkdownFile(`${poi.name}.md`, md)}
                        />
                      );
                    })}

                  {exportSection === 'sheets' &&
                    state.sheets.map((sheet) => {
                      const assigned = state.cards.filter(
                        (c) => c.ownerSheetId === sheet.id || sheet.assignedCardIds.includes(c.id)
                      );
                      const md = exportSheetToMarkdown(sheet, assigned);
                      return (
                        <ExportItemRow
                          key={sheet.id}
                          title={sheet.alias ? `${sheet.name} (${sheet.alias})` : sheet.name}
                          subtitle={`${sheet.profile} · ${sheet.vocation} · PV ${sheet.pv.current}/${sheet.pv.max}`}
                          copied={copiedKey === sheet.id}
                          copyLabel={`Copiar ${sheet.name}`}
                          downloadLabel={`Baixar ${sheet.name}`}
                          onPreview={() => showPreview(`${sheet.name}.md`, md)}
                          onCopy={() => void copyMarkdown(sheet.id, md)}
                          onDownload={() => downloadMarkdownFile(`${sheet.name}.md`, md)}
                        />
                      );
                    })}

                  {exportSection === 'castle' &&
                    (() => {
                      const md = exportCastleStateToMarkdown(state.castle);
                      return (
                        <ExportItemRow
                          title={state.castle.name}
                          truncateTitle={false}
                          subtitle={`${state.castle.silver} pratas · Atenção ${state.castle.attention} · ${
                            state.castle.nodes.filter((n) => n.status === 'active').length
                          } alas ativas`}
                          copied={copiedKey === 'castle'}
                          copyLabel="Copiar Castelo de Valgris"
                          downloadLabel="Baixar Castelo de Valgris"
                          onPreview={() => showPreview(`${state.castle.name}.md`, md)}
                          onCopy={() => void copyMarkdown('castle', md)}
                          onDownload={() => downloadMarkdownFile(`${state.castle.name}.md`, md)}
                        />
                      );
                    })()}
                </div>

                {/* Prévia do Markdown */}
                <ExportMarkdownPreview
                  title={previewTitle}
                  markdown={previewMarkdown}
                  copied={copiedKey === 'preview'}
                  onCopy={() => void copyMarkdown('preview', previewMarkdown)}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
