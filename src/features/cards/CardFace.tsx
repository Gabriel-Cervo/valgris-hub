import { useLayoutEffect, useRef } from 'react';
import type { CardData, CardSize } from '../../types/cards';
import { CardIcon } from './CardIcon';
import { getTotalCharges } from './cardLogic';
import { CARD_TYPE_LABELS, ELEMENT_PALETTES } from './palettes';
import { RichText } from './RichText';
import './codex-card.css';

function CardText({ text }: { text: string }) {
  return <RichText text={text} codeBg="transparent" codeColor="currentColor" />;
}

interface CardFaceProps {
  card: CardData;
  displaySize?: CardSize;
  chargesUsed?: number;
}

function heading(card: CardData) {
  const label = CARD_TYPE_LABELS[card.tipo];
  switch (card.tipo) {
    case 'item':
      return [card.subtitulo?.split(' · ')[0] || label, card.custo];
    case 'condicao':
      return [card.subtitulo || label, card.codigo || card.custo];
    case 'ritual':
      return [
        [label, card.circulo].filter(Boolean).join(' · '),
        [card.custo ?? '3 PD', card.dt ?? 'DT 7'].join(' · '),
      ];
    case 'ala':
      return [card.subtitulo || label, card.ativa ? 'Ativa' : 'Ruínas'];
    case 'boato':
      return [card.subtitulo || label, card.custo];
  }
}

function Details({ card }: { card: CardData }) {
  if (card.tipo === 'ritual') {
    return (
      <div className="codex-details">
        {card.subtitulo && <div className="codex-label">{card.subtitulo}</div>}
        <div>
          <b>Execução</b> {card.execucao ?? '2 ações (1 c/ símbolo)'}
        </div>
        <div>
          <b>Alcance</b> {card.alcance ?? 'Curto'} · <b>Duração</b> {card.duracao ?? 'Cena'}
        </div>
      </div>
    );
  }
  if (card.tipo === 'ala' && card.custo) {
    return (
      <div className="codex-details">
        <b>Obra</b> · <CardText text={card.custo} />
      </div>
    );
  }
  if (card.tipo === 'condicao' && card.codigo && card.custo) {
    return (
      <div className="codex-details">
        <CardText text={card.custo} />
      </div>
    );
  }
  return null;
}

export function CardFace({ card, displaySize = card.tamanho, chargesUsed = 0 }: CardFaceProps) {
  const [category, cost] = heading(card);
  const wing = card.tipo === 'ala';
  const face = useRef<HTMLDivElement>(null);
  const total = getTotalCharges(card);
  const single = card.cargas === 'unico';

  // O tamanho-base acompanha a largura do papel. Ajusta só quando a redação
  // não cabe, inclusive após carregar as fontes ou redimensionar a galeria.
  useLayoutEffect(() => {
    const node = face.current!;
    const fit = () => {
      if (!node.clientHeight) return;
      node.style.removeProperty('font-size');
      for (let step = 1; step <= 8 && node.scrollHeight > node.clientHeight + 1; step++) {
        node.style.fontSize = `${(100 - 4 * step) / 304}cqw`;
      }
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(node);
    document.fonts.addEventListener('loadingdone', fit);
    return () => {
      observer.disconnect();
      document.fonts.removeEventListener('loadingdone', fit);
    };
  }, [card]);

  return (
    <div className="codex-card texto-fixo" data-size={displaySize} data-kind={card.tipo}>
      <div className="codex-page" data-card-body="true" ref={face}>
        <div className="codex-meta">
          <span>{category}</span>
          {cost && (
            <div className="codex-cost">
              <CardText text={cost} />
            </div>
          )}
        </div>
        <div className="codex-icon" aria-hidden="true">
          <CardIcon name={card.icone} size={44} strokeWidth={1.5} />
        </div>
        <div className="codex-title">{card.titulo}</div>
        <Details card={card} />
        {card.exemplo && !/exemplo editável/i.test(card.subtitulo ?? '') && (
          <div className="codex-label">Molde editável</div>
        )}
        {wing && <div className="codex-label">Benefício permanente</div>}
        <div className="codex-effect">
          <CardText text={wing ? card.beneficio || card.efeito : card.efeito} />
        </div>
        {wing && card.preparo && (
          <div className="codex-extra">
            <div className="codex-label">Preparo · 1× por jornada</div>
            <CardText text={card.preparo} />
          </div>
        )}
        {card.tipo === 'ritual' && (
          <div className="codex-extra">
            <b>Pagar com a Vida.</b> Se faltar PD, zere os PD, pague o restante em PV e role
            <b> 1d10</b> na Tabela do Preço (−1 cumulativo).
          </div>
        )}
        {card.flavor && (
          <div className="codex-note">
            <CardText text={card.flavor} />
          </div>
        )}
        {wing && (
          <div className="codex-meta codex-training">
            <span>Morador</span>
            <span className="codex-uses">
              Treino
              {Array.from({ length: card.relogio ?? 4 }, (_, index) => (
                <i key={index} />
              ))}
            </span>
          </div>
        )}
        <div className="codex-meta codex-foot">
          <span>{ELEMENT_PALETTES[card.elemento].label}</span>
          {total ? (
            <span className="codex-uses">
              {single ? (chargesUsed ? 'Usado' : 'Uso único') : 'Cargas'}
              <span className="sr-only">
                {chargesUsed} de {total} gastas
              </span>
              {Array.from({ length: total }, (_, index) => (
                <i key={index} className={index < chargesUsed ? 'bg-z-black' : undefined} />
              ))}
            </span>
          ) : (
            <span>{wing ? 'Ala do Castelo' : 'Valgris'}</span>
          )}
        </div>
      </div>
    </div>
  );
}
