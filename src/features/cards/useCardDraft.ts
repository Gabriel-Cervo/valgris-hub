import { useMemo, useState } from 'react';
import type {
  CardData,
  CardSize,
  CardType,
  CardVisibility,
  ConditionCategory,
  ElementType,
} from '../../types';
import { newId } from '../../lib/id';
import { slugify } from '../../lib/obsidian-parser';
import { DEFAULT_SIZE_BY_TYPE } from './palettes';

/** Rascunho do editor de cartas: campos do formulário e a carta de prévia derivada deles. */
export function useCardDraft(initialCard: CardData | null, defaultType: CardType, defaultSize: CardSize) {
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
        newId(`${tipo}-${slugify(titulo || 'nova-carta')}`),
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

  return {
    tipo, setTipo, titulo, setTitulo, subtitulo, setSubtitulo, elemento, setElemento,
    icone, setIcone, tamanho, setTamanho, manualSizeTouched, setManualSizeTouched,
    custo, setCusto, cargasRaw, setCargasRaw, efeito, setEfeito, flavor, setFlavor,
    circulo, setCirculo, dt, setDt, execucao, setExecucao, alcance, setAlcance, duracao,
    setDuracao, ativa, setAtiva, beneficio, setBeneficio, preparo, setPreparo, relogio,
    setRelogio, codigo, setCodigo, categoriaCondicao, setCategoriaCondicao,
    ownerSheetId, setOwnerSheetId, visibility, setVisibility, handleTypeChange,
    previewCard,
  };
}
