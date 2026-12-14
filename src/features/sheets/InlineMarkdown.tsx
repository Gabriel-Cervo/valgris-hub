import React from 'react';

export type InlineMarkdownToken =
  | { type: 'text'; value: string }
  | { type: 'bold'; children: InlineMarkdownToken[] }
  | { type: 'italic'; children: InlineMarkdownToken[] }
  | { type: 'code'; value: string };

const INLINE_PATTERN_SOURCE =
  '(\\*{2}[^*]+?\\*{2}|`[^`]+?`|\\*(?!\\s)[^*]+?(?<!\\s)\\*|\\[\\[[^\\]]+\\]\\])';

/**
 * Converte marcação inline de Obsidian/Markdown (`**negrito**`, `*itálico*`, `` `código` ``, `[[link|alias]]`)
 * em uma árvore de tokens segura para renderização em React (sem HTML bruto).
 */
export function parseInlineMarkdown(input: string, depth = 0): InlineMarkdownToken[] {
  if (!input) return [];
  if (depth > 3) return [{ type: 'text', value: input }];

  const regex = new RegExp(INLINE_PATTERN_SOURCE, 'g');
  const tokens: InlineMarkdownToken[] = [];
  let lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = regex.exec(input)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', value: input.slice(lastIndex, match.index) });
    }

    const raw = match[0];
    if (raw.startsWith('**') && raw.endsWith('**') && raw.length > 4) {
      tokens.push({
        type: 'bold',
        children: parseInlineMarkdown(raw.slice(2, -2), depth + 1),
      });
    } else if (raw.startsWith('`') && raw.endsWith('`') && raw.length > 2) {
      tokens.push({ type: 'code', value: raw.slice(1, -1) });
    } else if (raw.startsWith('*') && raw.endsWith('*') && raw.length > 2) {
      tokens.push({
        type: 'italic',
        children: parseInlineMarkdown(raw.slice(1, -1), depth + 1),
      });
    } else if (raw.startsWith('[[') && raw.endsWith(']]') && raw.length > 4) {
      const inner = raw.slice(2, -2);
      const alias = inner.includes('|') ? inner.split('|').slice(1).join('|') : inner;
      tokens.push({ type: 'text', value: alias.trim() });
    } else {
      tokens.push({ type: 'text', value: raw });
    }

    lastIndex = match.index + raw.length;
  }

  if (lastIndex < input.length) {
    tokens.push({ type: 'text', value: input.slice(lastIndex) });
  }

  return tokens;
}

function renderTokens(
  tokens: InlineMarkdownToken[],
  variant: 'screen' | 'print',
  keyPrefix: string
): React.ReactNode {
  return tokens.map((token, idx) => {
    const key = `${keyPrefix}-${idx}`;
    switch (token.type) {
      case 'text':
        return <React.Fragment key={key}>{token.value}</React.Fragment>;
      case 'bold':
        return (
          <strong
            key={key}
            className={variant === 'screen' ? 'font-semibold text-ink' : undefined}
            style={variant === 'print' ? { fontWeight: 700, color: '#09090B' } : undefined}
          >
            {renderTokens(token.children, variant, key)}
          </strong>
        );
      case 'italic':
        return (
          <em key={key} className={variant === 'screen' ? 'italic text-ink-secondary' : undefined}>
            {renderTokens(token.children, variant, key)}
          </em>
        );
      case 'code':
        return variant === 'screen' ? (
          <code
            key={key}
            className="tabular-nums border border-z-rule bg-surface px-1 py-0.5 font-typewriter text-[0.94em] text-z-paper"
          >
            {token.value}
          </code>
        ) : (
          <code
            key={key}
            className="tabular-nums"
            style={{
              fontFamily: 'var(--font-typewriter)',
              color: 'var(--z-paper)',
              backgroundColor: 'var(--bg-surface-hover)',
              border: '1px solid var(--line-default)',
              padding: '0 3px',
              fontSize: '0.92em',
            }}
          >
            {token.value}
          </code>
        );
    }
  });
}

interface InlineMarkdownProps {
  text: string;
  variant?: 'screen' | 'print';
}

export const InlineMarkdown: React.FC<InlineMarkdownProps> = ({ text, variant = 'screen' }) => {
  const tokens = parseInlineMarkdown(text);
  return <>{renderTokens(tokens, variant, 'md')}</>;
};
