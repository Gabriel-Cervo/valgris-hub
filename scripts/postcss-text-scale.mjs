/**
 * Legibilidade ajustável: todo `font-size` absoluto (px/rem) gerado pelo Tailwind ou escrito no CSS
 * passa a multiplicar por `--text-scale` (padrão 1). Assim o "Tamanho do texto" vale para o app
 * inteiro sem trocar as centenas de `text-[13px]`. Cartas e folhas de impressão voltam a 1 (`theme.css`).
 * Valores em `em`, `%`, `var()` e herdados ficam como estão (já acompanham o pai).
 */
export default function textScale() {
  return {
    postcssPlugin: 'valgris-text-scale',
    OnceExit(root) {
      root.walkDecls('font-size', (decl) => {
        decl.value = scaleFontSize(decl.value);
      });
    },
  };
}

export function scaleFontSize(value) {
  const absolute = /^-?[\d.]+(px|rem)$/.test(value) || /^(clamp|min|max)\(.*(px|rem)/.test(value);
  if (!absolute || value.includes('var(')) return value;
  return `calc(${value} * var(--text-scale, 1))`;
}
