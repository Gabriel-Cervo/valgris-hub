import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Check, Copy, Eye, EyeOff, Ruler, X } from 'lucide-react';
import type {
  CardData,
  CardSize,
  CardType,
  CardVisibility,
  CharacterSheet,
  ConditionCategory,
  ElementType,
} from '../../types';
import { exportCardToMarkdown } from '../../lib/obsidian-exporter';
import { slugify } from '../../lib/obsidian-parser';
import {
  AVAILABLE_ICONS,
  DEFAULT_SIZE_BY_TYPE,
  ELEMENT_PALETTES,
  ICON_LABELS_PT,
} from './palettes';
import { formatSheetLabel, GROUP_OWNER_ID } from './cardLogic';
import { CardFace } from './CardFace';
import { CardBack } from './CardBack';
import { CardIcon } from './CardIcon';
import type { ElementBackStyles } from './RitualCardBack';

interface CardEditorModalProps {
  initialCard: CardData | null;
  defaultType: CardType;
  defaultSize: CardSize;
  sheets: CharacterSheet[];
  customRitualBacks?: Partial<Record<ElementType, string>>;
  ritualBackVariants?: ElementBackStyles;
  onSave: (card: CardData) => void;
  onClose: () => void;
}

export const CardEditorModal: React.FC<CardEditorModalProps> = ({
  initialCard,
  defaultType,
  defaultSize,
  sheets,
  customRitualBacks,
  ritualBackVariants,
  onSave,
  onClose,
}) => {
  const [tipo, setTipo] = useState<CardType>(initialCard?.tipo ?? defaultType);
  const [titulo, setTitulo] = useState(initialCard?.titulo ?? '');
  const [subtitulo, setSubtitulo] = useState(initialCard?.subtitulo ?? '');
  const [elemento, setElemento] = useState<ElementType>(
    initialCard?.elemento ?? (defaultType === 'ritual' ? 'conhecimento' : 'mundano')
  );
  const [icone, setIcone] = useState(initialCard?.icone ?? 'sparkles');
  const [tamanho, setTamanho] = useState<CardSize>(initialCard?.tamanho ?? defaultSize);
  const [manualSizeTouched, setManualSizeTouched] = useState(Boolean(initialCard));
  const [custo, setCusto] = useState(initialCard?.custo ?? '');
  const [cargasRaw, setCargasRaw] = useState(
    initialCard?.cargas !== undefined ? String(initialCard.cargas) : ''
  );
  const [efeito, setEfeito] = useState(initialCard?.efeito ?? '');
  const [flavor, setFlavor] = useState(initialCard?.flavor ?? '');
  const [circulo, setCirculo] = useState(initialCard?.circulo ?? '1º Círculo');
  const [dt, setDt] = useState(initialCard?.dt ?? 'DT 7');
  const [execucao, setExecucao] = useState(
    initialCard?.execucao ?? '2 ações (1 c/ símbolo)'
  );
  const [alcance, setAlcance] = useState(initialCard?.alcance ?? 'Curto');
  const [duracao, setDuracao] = useState(initialCard?.duracao ?? 'Cena');
  const [ativa, setAtiva] = useState(initialCard?.ativa ?? false);
  const [beneficio, setBeneficio] = useState(initialCard?.beneficio ?? '');
  const [preparo, setPreparo] = useState(initialCard?.preparo ?? '');
  const [relogio, setRelogio] = useState(initialCard?.relogio ?? 4);
  const [codigo, setCodigo] = useState(initialCard?.codigo ?? '');
  const [categoriaCondicao, setCategoriaCondicao] = useState<ConditionCategory>(
    initialCard?.categoriaCondicao ?? 'essencial'
  );
  const [ownerSheetId, setOwnerSheetId] = useState<string>(
    initialCard?.ownerSheetId ?? ''
  );
  const [visibility, setVisibility] = useState<CardVisibility>(
    initialCard?.visibility === 'dm_only' || initialCard?.hidden ? 'dm_only' : 'public'
  );

  const [showBack, setShowBack] = useState(false);
  const [showSafeGuides, setShowSafeGuides] = useState(false);
  const [hasOverflow, setHasOverflow] = useState(false);
  const [copied, setCopied] = useState(false);

  const previewRef = useRef<HTMLDivElement>(null);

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

  const handleTypeChange = (nextTipo: CardType) => {
    setTipo(nextTipo);
    if (!initialCard && !manualSizeTouched) {
      setTamanho(DEFAULT_SIZE_BY_TYPE[nextTipo]);
    }
    if (!initialCard && nextTipo === 'ritual' && elemento === 'mundano') {
      setElemento('conhecimento');
    }
  };

  const previewCard = useMemo<CardData>(() => {
    let parsedCargas: number | 'unico' | undefined;
    const trimC = cargasRaw.trim().toLowerCase();
    if (trimC === 'unico' || trimC === 'único') {
      parsedCargas = 'unico';
    } else if (trimC && !Number.isNaN(Number(trimC)) && Number(trimC) > 0) {
      parsedCargas = Math.min(Number.parseInt(trimC, 10), 10);
    }

    return {
      id:
        initialCard?.id ??
        `${tipo}-${slugify(titulo || 'nova-carta')}-${Date.now().toString(36)}`,
      tipo,
      titulo: titulo.trim() || 'Nova Carta',
      subtitulo: subtitulo.trim() || undefined,
      elemento,
      icone,
      custo: custo.trim() || undefined,
      cargas: tipo === 'item' ? parsedCargas : undefined,
      cargasUsadas: initialCard?.cargasUsadas,
      efeito: efeito.trim(),
      flavor: flavor.trim() || undefined,
      tamanho,
      circulo: tipo === 'ritual' ? circulo.trim() || undefined : undefined,
      dt: tipo === 'ritual' ? dt.trim() || undefined : undefined,
      execucao: tipo === 'ritual' ? execucao.trim() || undefined : undefined,
      alcance: tipo === 'ritual' ? alcance.trim() || undefined : undefined,
      duracao: tipo === 'ritual' ? duracao.trim() || undefined : undefined,
      ativa: tipo === 'ala' ? ativa : undefined,
      beneficio: tipo === 'ala' ? beneficio.trim() || undefined : undefined,
      preparo: tipo === 'ala' ? preparo.trim() || undefined : undefined,
      relogio: tipo === 'ala' ? relogio : undefined,
      codigo: tipo === 'condicao' ? codigo.trim() || undefined : undefined,
      categoriaCondicao: tipo === 'condicao' ? categoriaCondicao : undefined,
      visibility,
      hidden: visibility === 'dm_only' ? true : false,
      ownerSheetId: ownerSheetId || null,
      exemplo: false,
      origem: initialCard?.origem ?? 'Ateliê Valgris Press',
      sourceFile: initialCard?.sourceFile,
      custom: true,
    };
  }, [
    initialCard,
    tipo,
    titulo,
    subtitulo,
    elemento,
    icone,
    custo,
    cargasRaw,
    efeito,
    flavor,
    tamanho,
    circulo,
    dt,
    execucao,
    alcance,
    duracao,
    ativa,
    beneficio,
    preparo,
    relogio,
    codigo,
    categoriaCondicao,
    visibility,
    ownerSheetId,
  ]);

  useEffect(() => {
    if (showBack) {
      setHasOverflow(false);
      return;
    }
    const frame = requestAnimationFrame(() => {
      const container = previewRef.current;
      if (!container) return;
      const bodyEl = container.querySelector<HTMLElement>('[data-card-body="true"]');
      if (!bodyEl) {
        setHasOverflow(false);
        return;
      }
      setHasOverflow(bodyEl.scrollHeight > bodyEl.clientHeight + 2);
    });
    return () => cancelAnimationFrame(frame);
  }, [previewCard, showBack]);

  const handleCopyMarkdown = () => {
    const md = exportCardToMarkdown(previewCard);
    navigator.clipboard?.writeText(md);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(previewCard);
  };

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
        aria-labelledby="card-editor-title"
        className="dossier-frame dossier-modal-surface animate-dossier-in max-w-5xl w-full max-h-[92dvh] overflow-hidden flex flex-col text-ink"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-line">
          <div>
            <h2
              id="card-editor-title"
              className="font-display font-semibold text-[24px] leading-[1.12] text-ink"
            >
              {initialCard ? 'Editar carta' : 'Criar nova carta'}
            </h2>
            <p className="text-[13px] mt-0.5 text-ink-muted">
              Suporta <code>**negrito**</code>, <code>*itálico*</code> e{' '}
              <code>`código`</code> — prévia em escala física real.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyMarkdown}
              title="Copiar bloco ```card para Obsidian"
              className="btn-secondary flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-medium"
            >
              {copied ? (
                <Check size={14} aria-hidden="true" className="text-[#4E9F6E]" />
              ) : (
                <Copy size={14} aria-hidden="true" className="text-ink-muted" />
              )}
              <span className="btn-swap-label">
                <span className={copied ? 'invisible' : undefined}>Copiar card</span>
                <span className={copied ? undefined : 'invisible'}>Copiado</span>
              </span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar editor (Esc)"
              className="btn-ghost p-2 text-ink-muted"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-12 md:divide-x md:divide-line-subtle"
        >
          {/* Left Form */}
          <div className="md:col-span-7 p-6 space-y-3.5 text-[13px]">
            {/* Ownership & Visibility Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-3.5 border-b border-line-subtle">
              <label className="block">
                <span className="font-medium text-ink-secondary">
                  Dono / Atribuição
                </span>
                <select
                  value={ownerSheetId}
                  onChange={(e) => setOwnerSheetId(e.target.value)}
                  className="dossier-input mt-1 w-full px-2.5 py-2 text-[13px]"
                >
                  <option value="">Catálogo geral (sem dono)</option>
                  <option value={GROUP_OWNER_ID}>Grupo (compartilhado)</option>
                  {sheets.map((s) => (
                    <option key={s.id} value={s.id}>
                      {formatSheetLabel(s)}
                    </option>
                  ))}
                </select>
              </label>

              <div>
                <span className="font-medium text-ink-secondary block">
                  Visibilidade na mesa
                </span>
                <div className="mt-1 grid grid-cols-2 rounded-[2px] border border-line divide-x divide-line bg-void">
                  <button
                    type="button"
                    onClick={() => setVisibility('public')}
                    className={`flex items-center justify-center gap-1.5 px-2.5 py-2 text-[13px] font-medium ${
                      visibility === 'public'
                        ? 'bg-surface text-ink'
                        : 'text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink'
                    }`}
                  >
                    <Eye size={13} aria-hidden="true" />
                    <span>Jogadores</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisibility('dm_only')}
                    className={`flex items-center justify-center gap-1.5 px-2.5 py-2 text-[13px] font-medium ${
                      visibility === 'dm_only'
                        ? 'bg-brass-wash text-brass'
                        : 'text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink'
                    }`}
                  >
                    <EyeOff size={13} aria-hidden="true" />
                    <span>Só Mestre</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <label className="block">
                <span className="font-medium text-ink-secondary">Tipo</span>
                <select
                  value={tipo}
                  onChange={(e) => handleTypeChange(e.target.value as CardType)}
                  className="dossier-input mt-1 w-full px-2.5 py-2 text-[13px]"
                >
                  <option value="item">Item / Consumível</option>
                  <option value="condicao">Condição / Lesão / Trauma</option>
                  <option value="ritual">Ritual</option>
                  <option value="ala">Ala do Castelo</option>
                  <option value="boato">Boato Secreto</option>
                </select>
              </label>

              <label className="block">
                <span className="font-medium text-ink-secondary">Elemento</span>
                <select
                  value={elemento}
                  onChange={(e) => setElemento(e.target.value as ElementType)}
                  className="dossier-input mt-1 w-full px-2.5 py-2 text-[13px]"
                >
                  {Object.values(ELEMENT_PALETTES).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="font-medium text-ink-secondary">Tamanho</span>
                <select
                  value={tamanho}
                  onChange={(e) => {
                    setTamanho(e.target.value as CardSize);
                    setManualSizeTouched(true);
                  }}
                  className="dossier-input mt-1 w-full px-2.5 py-2 text-[13px]"
                >
                  <option value="poker">Poker (63×88 mm)</option>
                  <option value="tarot">Tarot (70×120 mm)</option>
                  <option value="mini">Mini Euro (45×68 mm)</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="font-medium text-ink-secondary">Título *</span>
                <input
                  type="text"
                  required
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                  placeholder="Ex.: Bálsamo de Confrei…"
                  className="dossier-input mt-1 w-full px-2.5 py-2 text-[13px]"
                />
              </label>
              <label className="block">
                <span className="font-medium text-ink-secondary">Subtítulo</span>
                <input
                  type="text"
                  value={subtitulo}
                  onChange={(e) => setSubtitulo(e.target.value)}
                  placeholder="Ex.: Consumível · Herborista…"
                  className="dossier-input mt-1 w-full px-2.5 py-2 text-[13px]"
                />
              </label>
            </div>

            {/* 30 Vector Icons Picker */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-medium text-ink-secondary">
                  Ícone (30 vetoriais)
                </span>
                <span className="text-[13px] text-ink-muted">
                  {ICON_LABELS_PT[icone] ?? icone}
                </span>
              </div>
              <div className="grid grid-cols-10 gap-1 p-1.5 rounded-[2px] border border-line bg-void">
                {AVAILABLE_ICONS.map((ic) => {
                  const selected = icone === ic;
                  return (
                    <button
                      key={ic}
                      type="button"
                      title={ICON_LABELS_PT[ic] ?? ic}
                      aria-label={ICON_LABELS_PT[ic] ?? ic}
                      aria-pressed={selected}
                      onClick={() => setIcone(ic)}
                      className={`h-8 rounded-[2px] flex items-center justify-center border ${
                        selected
                          ? 'bg-crimson-wash text-ink border-crimson-line'
                          : 'text-ink-muted border-transparent [@media(hover:hover)_and_(pointer:fine)]:hover:bg-surface-hover [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink'
                      }`}
                    >
                      <CardIcon name={ic} size={14} strokeWidth={1.9} />
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              className={`grid gap-3 ${
                tipo === 'condicao'
                  ? 'grid-cols-3'
                  : tipo === 'item' || tipo === 'ritual'
                    ? 'grid-cols-2'
                    : 'grid-cols-1'
              }`}
            >
              <label className="block">
                <span className="font-medium text-ink-secondary">
                  {tipo === 'ritual' ? 'Custo (PD)' : 'Custo / Uso'}
                </span>
                <input
                  type="text"
                  value={custo}
                  onChange={(e) => setCusto(e.target.value)}
                  placeholder={tipo === 'ritual' ? '3 PD' : '1 ação + **1 PD**…'}
                  className="dossier-input mt-1 w-full px-2.5 py-2 text-[13px]"
                />
              </label>

              {tipo === 'item' ? (
                <label className="block">
                  <span className="font-medium text-ink-secondary">
                    Cargas (nº ou unico)
                  </span>
                  <input
                    type="text"
                    value={cargasRaw}
                    onChange={(e) => setCargasRaw(e.target.value)}
                    placeholder="3 ou unico…"
                    className="dossier-input mt-1 w-full px-2.5 py-2 text-[13px]"
                  />
                </label>
              ) : null}

              {tipo === 'condicao' ? (
                <>
                  <label className="block">
                    <span className="font-medium text-ink-secondary">Categoria</span>
                    <select
                      value={categoriaCondicao}
                      onChange={(e) =>
                        setCategoriaCondicao(e.target.value as ConditionCategory)
                      }
                      className="dossier-input mt-1 w-full px-2.5 py-2 text-[13px]"
                    >
                      <option value="essencial">Essencial</option>
                      <option value="lesao">Lesão (0 PV)</option>
                      <option value="trauma">Trauma (0 PD)</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="font-medium text-ink-secondary">Código / d20</span>
                    <input
                      type="text"
                      value={codigo}
                      onChange={(e) => setCodigo(e.target.value)}
                      placeholder="Ex.: d20: 11…"
                      className="dossier-input mt-1 w-full px-2.5 py-2 text-[13px]"
                    />
                  </label>
                </>
              ) : null}

              {tipo === 'ritual' ? (
                <label className="block">
                  <span className="font-medium text-ink-secondary">Círculo</span>
                  <input
                    type="text"
                    value={circulo}
                    onChange={(e) => setCirculo(e.target.value)}
                    placeholder="1º Círculo…"
                    className="dossier-input mt-1 w-full px-2.5 py-2 text-[13px]"
                  />
                </label>
              ) : null}
            </div>

            {tipo === 'ritual' ? (
              <div className="grid grid-cols-12 gap-3">
                <label className="block col-span-2">
                  <span className="font-medium text-ink-secondary">DT</span>
                  <input
                    type="text"
                    value={dt}
                    onChange={(e) => setDt(e.target.value)}
                    className="dossier-input mt-1 w-full px-2 py-2 text-[13px]"
                  />
                </label>
                <label className="block col-span-4">
                  <span className="font-medium text-ink-secondary">Execução</span>
                  <input
                    type="text"
                    value={execucao}
                    onChange={(e) => setExecucao(e.target.value)}
                    className="dossier-input mt-1 w-full px-2.5 py-2 text-[13px]"
                  />
                </label>
                <label className="block col-span-3">
                  <span className="font-medium text-ink-secondary">Alcance</span>
                  <input
                    type="text"
                    value={alcance}
                    onChange={(e) => setAlcance(e.target.value)}
                    className="dossier-input mt-1 w-full px-2.5 py-2 text-[13px]"
                  />
                </label>
                <label className="block col-span-3">
                  <span className="font-medium text-ink-secondary">Duração</span>
                  <input
                    type="text"
                    value={duracao}
                    onChange={(e) => setDuracao(e.target.value)}
                    className="dossier-input mt-1 w-full px-2.5 py-2 text-[13px]"
                  />
                </label>
              </div>
            ) : null}

            {tipo === 'ala' ? (
              <>
                <div className="flex flex-wrap items-center gap-4">
                  <label className="flex items-center gap-2 font-medium cursor-pointer text-ink">
                    <input
                      type="checkbox"
                      checked={ativa}
                      onChange={(e) => setAtiva(e.target.checked)}
                      className="accent-crimson"
                    />
                    <span>Ala ativa / restaurada no Castelo</span>
                  </label>
                  <label className="flex items-center gap-2 font-medium text-ink-secondary">
                    <span>Relógio:</span>
                    <input
                      type="number"
                      min={1}
                      max={6}
                      value={relogio}
                      onChange={(e) => setRelogio(Number(e.target.value) || 4)}
                      className="dossier-input w-16 px-2 py-1 text-[13px] tabular-nums"
                    />
                  </label>
                </div>
                <label className="block">
                  <span className="font-medium text-ink-secondary">
                    Benefício permanente
                  </span>
                  <textarea
                    rows={2}
                    value={beneficio}
                    onChange={(e) => setBeneficio(e.target.value)}
                    className="dossier-input mt-1 w-full px-2.5 py-2 text-[13px]"
                  />
                </label>
                <label className="block">
                  <span className="font-medium text-ink-secondary">
                    Vantagem de preparação (1×/jornada)
                  </span>
                  <textarea
                    rows={2}
                    value={preparo}
                    onChange={(e) => setPreparo(e.target.value)}
                    className="dossier-input mt-1 w-full px-2.5 py-2 text-[13px]"
                  />
                </label>
              </>
            ) : (
              <label className="block">
                <span className="font-medium text-ink-secondary">
                  Efeito / Regra *
                </span>
                <textarea
                  rows={4}
                  required
                  value={efeito}
                  onChange={(e) => setEfeito(e.target.value)}
                  placeholder="Descreva a regra curta e direta…"
                  className="dossier-input mt-1 w-full px-2.5 py-2 text-[13px]"
                />
              </label>
            )}

            <label className="block">
              <span className="font-medium text-ink-secondary">
                Texto de sabor (opcional)
              </span>
              <input
                type="text"
                value={flavor}
                onChange={(e) => setFlavor(e.target.value)}
                placeholder="Frase curta em itálico no rodapé…"
                className="dossier-input mt-1 w-full px-2.5 py-2 text-[13px]"
              />
            </label>
          </div>

          {/* Right Live Preview */}
          <div className="md:col-span-5 flex flex-col items-center justify-center p-6 bg-void gap-4">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <div className="inline-flex rounded-[2px] border border-line divide-x divide-line bg-canvas">
                <button
                  type="button"
                  onClick={() => setShowBack(false)}
                  className={`px-3 py-1.5 text-[13px] font-medium ${
                    !showBack
                      ? 'bg-crimson-wash text-ink'
                      : 'text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink'
                  }`}
                >
                  Frente
                </button>
                <button
                  type="button"
                  onClick={() => setShowBack(true)}
                  className={`px-3 py-1.5 text-[13px] font-medium ${
                    showBack
                      ? 'bg-crimson-wash text-ink'
                      : 'text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink'
                  }`}
                >
                  Verso
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowSafeGuides((v) => !v)}
                aria-pressed={showSafeGuides}
                className={`btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-medium ${
                  showSafeGuides ? 'border-crimson-line bg-crimson-wash text-ink' : ''
                }`}
              >
                <Ruler size={13} aria-hidden="true" />
                <span>Guias 3 mm</span>
              </button>
            </div>

            <div
              ref={previewRef}
              className="relative rounded-[2px] overflow-hidden border border-line-strong"
              style={{
                width:
                  tamanho === 'tarot' ? '70mm' : tamanho === 'mini' ? '45mm' : '63mm',
                height:
                  tamanho === 'tarot' ? '120mm' : tamanho === 'mini' ? '68mm' : '88mm',
              }}
            >
              {showBack ? (
                <CardBack
                  card={previewCard}
                  customRitualBacks={customRitualBacks}
                  ritualBackVariants={ritualBackVariants}
                />
              ) : (
                <CardFace card={previewCard} displaySize={tamanho} />
              )}

              {showSafeGuides ? (
                <div className="pointer-events-none absolute inset-0 z-30">
                  <div
                    className="absolute inset-0"
                    style={{
                      border: '0.4mm solid rgba(201, 42, 51, 0.85)',
                    }}
                  />
                  <div
                    className="absolute"
                    style={{
                      inset: '3mm',
                      border: '0.35mm dashed rgba(96, 150, 255, 0.95)',
                      boxShadow: 'inset 0 0 0 0.2mm rgba(255,255,255,0.4)',
                    }}
                  />
                </div>
              ) : null}
            </div>

            {hasOverflow ? (
              <div className="w-full rounded-[2px] px-3 py-2 text-[13px] flex items-start gap-2 border border-brass-line bg-brass-wash text-ink">
                <AlertTriangle size={14} aria-hidden="true" className="shrink-0 mt-0.5 text-brass" />
                <span>
                  Texto excede o espaço físico da carta — encurte o efeito ou mude o
                  tamanho para <strong className="font-medium">Tarot</strong> ou{' '}
                  <strong className="font-medium">Poker</strong>.
                </span>
              </div>
            ) : null}

            <div className="text-[13px] tabular-nums text-center text-ink-muted">
              Corte final:{' '}
              <strong className="font-medium text-ink">
                {tamanho === 'tarot'
                  ? '70 × 120 mm (Tarot)'
                  : tamanho === 'mini'
                    ? '45 × 68 mm (Mini Euro)'
                    : '63 × 88 mm (Poker)'}
              </strong>
              {showSafeGuides ? (
                <div className="mt-1.5 flex items-center justify-center gap-3 text-[13px]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-crimson inline-block" />
                    Corte
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 border-t border-dashed border-valgris-bright inline-block" />
                    Zona segura 3 mm
                  </span>
                </div>
              ) : null}
            </div>
          </div>

          <div className="md:col-span-12 flex items-center justify-end gap-2 px-6 py-4 border-t border-line bg-surface">
            <button
              type="button"
              onClick={onClose}
              className="btn-ghost px-4 py-2 text-[13px] font-medium"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="btn-primary px-5 py-2 text-[13px] font-medium"
            >
              Salvar carta
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
