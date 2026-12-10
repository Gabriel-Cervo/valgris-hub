import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Castle,
  Check,
  Compass,
  Copy,
  Download,
  FileCode2,
  FileText,
  Layers,
  ScrollText,
  Skull,
  Upload,
  X,
} from 'lucide-react';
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
  THREAT_ROLE_LABELS,
} from './dm-utils';

interface ObsidianSyncModalProps {
  open: boolean;
  state: CampaignState;
  onImportNotes: (parsedItems: ParsedObsidianNote[]) => void;
  onClose: () => void;
}

interface PendingImportFile {
  id: string;
  sourceLabel: string;
  parsed: ParsedObsidianNote;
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
  const [dragActive, setDragActive] = useState(false);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const [exportSection, setExportSection] = useState<'threats' | 'challenges' | 'sheets' | 'castle'>(
    'threats'
  );
  const [previewMarkdown, setPreviewMarkdown] = useState<string>('');
  const [previewTitle, setPreviewTitle] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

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

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files?.length) {
      void readFiles(e.dataTransfer.files);
    }
  };

  const handleConfirmImport = () => {
    if (validPending.length === 0) return;
    const notes = validPending.map((item) => item.parsed);
    const { summary } = mergeImportedNotesIntoCampaign(state, notes);
    onImportNotes(notes);
    const parts: string[] = [];
    const threatTotal = summary.threatsAdded + summary.threatsUpdated;
    const challengeTotal = summary.challengesAdded + summary.challengesUpdated;
    const sheetTotal = summary.sheetsAdded + summary.sheetsUpdated;
    const cardTotal = summary.cardsAdded + summary.cardsUpdated;
    if (threatTotal > 0) parts.push(pluralizePt(threatTotal, 'ameaça', 'ameaças'));
    if (challengeTotal > 0) parts.push(pluralizePt(challengeTotal, 'desafio', 'desafios'));
    if (sheetTotal > 0) parts.push(pluralizePt(sheetTotal, 'ficha de PJ', 'fichas de PJ'));
    if (cardTotal > 0) parts.push(pluralizePt(cardTotal, 'carta', 'cartas'));
    setImportMessage(`Importado com sucesso: ${parts.join(', ')}.`);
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

  const threats = state.dm?.threats ?? [];
  const challenges = state.dm?.challenges ?? [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="obsidian-sync-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="dossier-frame dossier-modal-surface animate-dossier-in flex max-h-[90dvh] w-full max-w-4xl flex-col"
      >
        {/* Cabeçalho */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <FileCode2 className="h-5 w-5 shrink-0 text-brass" aria-hidden="true" />
            <div className="min-w-0">
              <h2
                id="obsidian-sync-title"
                className="font-display text-[22px] font-semibold leading-tight text-ink"
              >
                Sincronização Obsidian (.md e statblock)
              </h2>
              <p className="mt-0.5 text-[13px] text-ink-muted">
                Importe notas ou blocos statblock/card do vault França Medieval ou exporte em Markdown.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <div
              role="group"
              aria-label="Modo de sincronização"
              className="inline-flex divide-x divide-line rounded-[2px] border border-line bg-canvas"
            >
              <button
                type="button"
                aria-pressed={mode === 'import'}
                onClick={() => setMode('import')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-medium ${
                  mode === 'import'
                    ? 'bg-crimson-wash text-ink'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <Upload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Importar
              </button>
              <button
                type="button"
                aria-pressed={mode === 'export'}
                onClick={() => setMode('export')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-medium ${
                  mode === 'export'
                    ? 'bg-crimson-wash text-ink'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Exportar
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="btn-ghost p-1.5 text-ink-muted"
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
                  className="border-l-2 border-l-[#4E9F6E] bg-canvas px-4 py-2.5 text-[13px] font-medium text-[#7FD39F]"
                >
                  {importMessage}
                </div>
              ) : null}

              {/* Zona de soltar arquivos */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
                className={`rounded-[2px] border border-dashed p-5 text-center ${
                  dragActive
                    ? 'border-crimson bg-crimson-wash'
                    : 'border-line-strong bg-canvas hover:border-ink-muted'
                }`}
              >
                <Upload className="mx-auto mb-2 h-5 w-5 text-brass" aria-hidden="true" />
                <p className="text-[14px] font-medium text-ink">
                  Arraste arquivos <code className="font-mono text-brass">.md</code> do Obsidian aqui
                </p>
                <p className="mt-1 text-[13px] text-ink-muted">
                  Detecta automaticamente Criaturas, Pontos de Interesse, Fichas de PJ e Cartas.
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".md,.markdown,.txt"
                  onChange={(e) => {
                    if (e.target.files?.length) void readFiles(e.target.files);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="btn-secondary mt-3 inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[13px] font-medium"
                >
                  <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Selecionar arquivos (.md)
                </button>
              </div>

              {/* Colar Markdown */}
              <div>
                <label className="block text-[13px] font-medium text-ink-secondary">
                  Ou cole Markdown / bloco <code className="font-mono text-brass">statblock</code> /{' '}
                  <code className="font-mono text-brass">card</code> diretamente
                  <textarea
                    rows={6}
                    value={pastedText}
                    onChange={(e) => {
                      setPastedText(e.target.value);
                      setImportMessage(null);
                    }}
                    placeholder={`---\ntipo: criatura\n…\n---\n\n\`\`\`statblock\nlayout: OP2 - Criatura Sangue\nname: Exemplo\n…\n\`\`\``}
                    className="dossier-input mt-1.5 w-full px-3 py-2 font-mono text-[13px]"
                  />
                </label>
              </div>

              {/* Pré-visualização */}
              {allPending.length > 0 ? (
                <div className="border-t border-line pt-4">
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
                      className="btn-ghost px-2 py-1 text-[13px] text-ink-muted"
                    >
                      Limpar fila
                    </button>
                  </div>

                  <div className="divide-y divide-line-subtle border-y border-line bg-canvas">
                    {allPending.map((item) => {
                      const p = item.parsed;
                      if (p.kind === 'unknown') {
                        return (
                          <div
                            key={item.id}
                            className="px-3.5 py-2.5 text-[13px] text-crimson-text"
                          >
                            <span className="font-medium">{item.sourceLabel}</span> — formato não
                            reconhecido (precisa de frontmatter <code>tipo</code>, bloco{' '}
                            <code>statblock</code> ou <code>card</code>).
                          </div>
                        );
                      }

                      if (p.kind === 'threat') {
                        const isUpdate = existingIds.threats.has(p.threat.id);
                        return (
                          <div
                            key={item.id}
                            className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-[13px]"
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <Skull className="h-4 w-4 shrink-0 text-crimson-text" aria-hidden="true" />
                              <span className="font-medium text-ink">{p.threat.name}</span>
                              <span className="text-ink-muted">
                                Ameaça · {ELEMENTS[p.threat.element].label} ·{' '}
                                {THREAT_ROLE_LABELS[p.threat.role]} · PV {p.threat.pv}
                              </span>
                            </div>
                            <span
                              className={`shrink-0 font-medium ${
                                isUpdate ? 'text-brass' : 'text-[#7FD39F]'
                              }`}
                            >
                              {isUpdate ? 'Atualizará existente' : 'Nova ameaça'}
                            </span>
                          </div>
                        );
                      }

                      if (p.kind === 'poi') {
                        const isUpdate = existingIds.challenges.has(p.poi.id);
                        return (
                          <div
                            key={item.id}
                            className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-[13px]"
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <Compass className="h-4 w-4 shrink-0 text-brass" aria-hidden="true" />
                              <span className="font-medium text-ink">{p.poi.name}</span>
                              <span className="text-ink-muted">
                                Ponto de Interesse ·{' '}
                                {pluralizePt(p.poi.information.length, 'pista', 'pistas')} ·{' '}
                                {pluralizePt(p.poi.challenges.length, 'bloqueio', 'bloqueios')}
                              </span>
                            </div>
                            <span
                              className={`shrink-0 font-medium ${
                                isUpdate ? 'text-brass' : 'text-[#7FD39F]'
                              }`}
                            >
                              {isUpdate ? 'Atualizará existente' : 'Novo desafio'}
                            </span>
                          </div>
                        );
                      }

                      if (p.kind === 'sheet') {
                        const isUpdate = existingIds.sheets.has(p.sheet.id);
                        return (
                          <div
                            key={item.id}
                            className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-[13px]"
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <ScrollText
                                className="h-4 w-4 shrink-0 text-ink-secondary"
                                aria-hidden="true"
                              />
                              <span className="font-medium text-ink">{p.sheet.name}</span>
                              <span className="text-ink-muted">
                                Ficha PJ · {p.sheet.profile} ({p.sheet.vocation}) Nv.{p.sheet.level}
                                {p.cards.length > 0
                                  ? ` · +${pluralizePt(p.cards.length, 'carta', 'cartas')}`
                                  : ''}
                              </span>
                            </div>
                            <span
                              className={`shrink-0 font-medium ${
                                isUpdate ? 'text-brass' : 'text-[#7FD39F]'
                              }`}
                            >
                              {isUpdate ? 'Atualizará ficha' : 'Nova ficha'}
                            </span>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={item.id}
                          className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-[13px]"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <Layers className="h-4 w-4 shrink-0 text-brass" aria-hidden="true" />
                            <span className="font-medium text-ink">
                              {pluralizePt(p.cards.length, 'carta', 'cartas')}
                            </span>
                            <span className="truncate text-ink-muted">
                              ({p.cards.map((c) => c.titulo).slice(0, 3).join(', ')}
                              {p.cards.length > 3 ? '…' : ''})
                            </span>
                          </div>
                          <span className="shrink-0 font-medium text-[#7FD39F]">Baralho</span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-4 flex justify-end">
                    <button
                      type="button"
                      disabled={validPending.length === 0}
                      onClick={handleConfirmImport}
                      className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-medium"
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
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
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
                        className={`inline-flex items-center gap-1.5 border-b-2 pb-1 text-[13px] ${
                          active
                            ? 'border-crimson font-medium text-ink'
                            : 'border-transparent text-ink-muted hover:text-ink'
                        }`}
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
                  className="btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[13px] font-medium"
                >
                  <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Baixar pacote (.md)
                </button>
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                {/* Lista de exportação */}
                <div className="max-h-[400px] divide-y divide-line-subtle overflow-y-auto border-y border-line bg-canvas">
                  {exportSection === 'threats' &&
                    threats.map((t) => {
                      const md = exportThreatToMarkdown(t);
                      return (
                        <div
                          key={t.id}
                          className="flex items-center justify-between gap-2 px-3 py-2.5 text-[13px]"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setPreviewTitle(`${t.name}.md`);
                              setPreviewMarkdown(md);
                            }}
                            className="min-w-0 flex-1 text-left"
                          >
                            <div className="truncate font-medium text-ink">{t.name}</div>
                            <div className="text-ink-muted">
                              {ELEMENTS[t.element].label} · PV {t.pv}
                            </div>
                          </button>
                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() => void copyMarkdown(t.id, md)}
                              className="btn-secondary p-1.5"
                              aria-label={`Copiar ${t.name}`}
                            >
                              {copiedKey === t.id ? (
                                <Check className="h-3.5 w-3.5 text-[#4E9F6E]" aria-hidden="true" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => downloadMarkdownFile(`${t.name}.md`, md)}
                              className="btn-secondary p-1.5"
                              aria-label={`Baixar ${t.name}`}
                            >
                              <Download className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      );
                    })}

                  {exportSection === 'challenges' &&
                    challenges.map((poi) => {
                      const md = exportPoiToMarkdown(poi);
                      return (
                        <div
                          key={poi.id}
                          className="flex items-center justify-between gap-2 px-3 py-2.5 text-[13px]"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setPreviewTitle(`${poi.name}.md`);
                              setPreviewMarkdown(md);
                            }}
                            className="min-w-0 flex-1 text-left"
                          >
                            <div className="truncate font-medium text-ink">{poi.name}</div>
                            <div className="truncate text-ink-muted">
                              {poi.caseName || 'Avulso'} {poi.scene ? `· ${poi.scene}` : ''}
                            </div>
                          </button>
                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() => void copyMarkdown(poi.id, md)}
                              className="btn-secondary p-1.5"
                              aria-label={`Copiar ${poi.name}`}
                            >
                              {copiedKey === poi.id ? (
                                <Check className="h-3.5 w-3.5 text-[#4E9F6E]" aria-hidden="true" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => downloadMarkdownFile(`${poi.name}.md`, md)}
                              className="btn-secondary p-1.5"
                              aria-label={`Baixar ${poi.name}`}
                            >
                              <Download className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      );
                    })}

                  {exportSection === 'sheets' &&
                    state.sheets.map((sheet) => {
                      const assigned = state.cards.filter(
                        (c) =>
                          c.ownerSheetId === sheet.id || sheet.assignedCardIds.includes(c.id)
                      );
                      const md = exportSheetToMarkdown(sheet, assigned);
                      return (
                        <div
                          key={sheet.id}
                          className="flex items-center justify-between gap-2 px-3 py-2.5 text-[13px]"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setPreviewTitle(`${sheet.name}.md`);
                              setPreviewMarkdown(md);
                            }}
                            className="min-w-0 flex-1 text-left"
                          >
                            <div className="truncate font-medium text-ink">
                              {sheet.alias ? `${sheet.name} (${sheet.alias})` : sheet.name}
                            </div>
                            <div className="text-ink-muted">
                              {sheet.profile} · {sheet.vocation} · PV {sheet.pv.current}/
                              {sheet.pv.max}
                            </div>
                          </button>
                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() => void copyMarkdown(sheet.id, md)}
                              className="btn-secondary p-1.5"
                              aria-label={`Copiar ${sheet.name}`}
                            >
                              {copiedKey === sheet.id ? (
                                <Check className="h-3.5 w-3.5 text-[#4E9F6E]" aria-hidden="true" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => downloadMarkdownFile(`${sheet.name}.md`, md)}
                              className="btn-secondary p-1.5"
                              aria-label={`Baixar ${sheet.name}`}
                            >
                              <Download className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      );
                    })}

                  {exportSection === 'castle' &&
                    (() => {
                      const md = exportCastleStateToMarkdown(state.castle);
                      return (
                        <div className="flex items-center justify-between gap-2 px-3 py-2.5 text-[13px]">
                          <button
                            type="button"
                            onClick={() => {
                              setPreviewTitle(`${state.castle.name}.md`);
                              setPreviewMarkdown(md);
                            }}
                            className="min-w-0 flex-1 text-left"
                          >
                            <div className="font-medium text-ink">{state.castle.name}</div>
                            <div className="text-ink-muted">
                              {state.castle.silver} pratas · Atenção {state.castle.attention} ·{' '}
                              {state.castle.nodes.filter((n) => n.status === 'active').length} alas
                              ativas
                            </div>
                          </button>
                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() => void copyMarkdown('castle', md)}
                              className="btn-secondary p-1.5"
                              aria-label="Copiar Castelo de Valgris"
                            >
                              {copiedKey === 'castle' ? (
                                <Check className="h-3.5 w-3.5 text-[#4E9F6E]" aria-hidden="true" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                downloadMarkdownFile(`${state.castle.name}.md`, md)
                              }
                              className="btn-secondary p-1.5"
                              aria-label="Baixar Castelo de Valgris"
                            >
                              <Download className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      );
                    })()}
                </div>

                {/* Prévia do Markdown */}
                <div className="flex flex-col border border-line bg-canvas p-3">
                  <div className="mb-2 flex items-center justify-between gap-2 text-[13px]">
                    <span className="truncate font-medium text-ink">
                      {previewTitle || 'Prévia do Markdown Obsidian'}
                    </span>
                    {previewMarkdown ? (
                      <button
                        type="button"
                        onClick={() => void copyMarkdown('preview', previewMarkdown)}
                        className="btn-ghost inline-flex shrink-0 items-center gap-1 px-2 py-0.5 text-[13px]"
                      >
                        {copiedKey === 'preview' ? (
                          <Check className="h-3.5 w-3.5 text-[#4E9F6E]" aria-hidden="true" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span className="btn-swap-label">
                          <span className={copiedKey === 'preview' ? 'invisible' : ''}>Copiar</span>
                          <span className={copiedKey === 'preview' ? '' : 'invisible'}>
                            Copiado
                          </span>
                        </span>
                      </button>
                    ) : null}
                  </div>
                  <pre className="max-h-[350px] flex-1 overflow-auto whitespace-pre-wrap bg-void p-3 font-mono text-[13px] leading-relaxed text-ink-secondary">
                    {previewMarkdown ||
                      'Clique em qualquer item à esquerda para inspecionar o Markdown pronto para o vault.'}
                  </pre>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
