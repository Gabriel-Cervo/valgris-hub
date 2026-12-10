import React from 'react';

interface RichTextProps {
  text: string;
  className?: string;
  codeBg?: string;
  codeColor?: string;
}

/**
 * Lightweight inline Markdown renderer for card text (**bold**, *italic*, `code`).
 */
export const RichText: React.FC<RichTextProps> = ({
  text,
  className,
  codeBg,
  codeColor,
}) => {
  const tokens: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      tokens.push(text.slice(lastIdx, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      tokens.push(
        <strong key={key++} className="font-bold">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      tokens.push(
        <em key={key++} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      tokens.push(
        <span
          key={key++}
          className="font-sans font-semibold px-1 rounded-[2px]"
          style={{
            backgroundColor: codeBg ?? 'rgba(60, 49, 39, 0.1)',
            color: codeColor,
            fontSize: '0.92em',
          }}
        >
          {token.slice(1, -1)}
        </span>
      );
    }
    lastIdx = regex.lastIndex;
  }

  if (lastIdx < text.length) {
    tokens.push(text.slice(lastIdx));
  }

  return <span className={className}>{tokens}</span>;
};
