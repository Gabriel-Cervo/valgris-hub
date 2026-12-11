import React, { useId, useState } from 'react';
import { ImageUp, Trash2 } from 'lucide-react';
import { resizeImageToDataUrl } from '../lib/image-resize';

interface ImagePickerProps {
  value?: string;
  onChange: (next: string | null) => void;
  /** Nome do que recebe a imagem, para os rótulos ("retrato de Louis") */
  subject: string;
  className?: string;
}

/** Botões "Enviar/Trocar imagem" e "Remover"; a imagem é reduzida antes de entrar no estado. */
export const ImagePicker: React.FC<ImagePickerProps> = ({ value, onChange, subject, className = '' }) => {
  const inputId = useId();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <div className={className}>
      <div className="flex flex-wrap items-center gap-1.5">
        <label
          htmlFor={inputId}
          className={`btn-secondary inline-flex cursor-pointer items-center gap-1.5 rounded-[2px] px-2.5 py-1.5 text-[13px] font-medium ${
            busy ? 'pointer-events-none opacity-60' : ''
          }`}
        >
          <ImageUp className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
          {busy ? 'Enviando…' : value ? 'Trocar imagem' : 'Enviar imagem'}
          <span className="sr-only"> ({subject})</span>
        </label>
        <input
          id={inputId}
          type="file"
          accept="image/*"
          data-image-picker
          className="sr-only"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (!file) return;
            setBusy(true);
            try {
              onChange(await resizeImageToDataUrl(file));
              setError(null);
            } catch (err) {
              setError(err instanceof Error ? err.message : 'Não foi possível ler a imagem.');
            } finally {
              setBusy(false);
            }
          }}
        />
        {value ? (
          <button
            type="button"
            onClick={() => onChange(null)}
            aria-label={`Remover ${subject}`}
            className="btn-ghost inline-flex items-center gap-1 rounded-[2px] px-2 py-1.5 text-[13px] text-ink-muted"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Remover
          </button>
        ) : null}
      </div>
      {error ? (
        <p role="alert" className="mt-1 text-[13px] text-crimson-text">
          {error}
        </p>
      ) : null}
    </div>
  );
};
