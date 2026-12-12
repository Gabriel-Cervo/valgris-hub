import React, { useRef, useState } from 'react';
import { FileText, Upload } from 'lucide-react';

interface ImportDropZoneProps {
  onFiles: (files: FileList | File[]) => void;
}

/** Zona de soltar/selecionar arquivos .md do Obsidian. */
export const ImportDropZone: React.FC<ImportDropZoneProps> = ({ onFiles }) => {
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files?.length) {
      onFiles(e.dataTransfer.files);
    }
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragActive(true);
      }}
      onDragLeave={() => setDragActive(false)}
      onDrop={handleDrop}
      className={`border-2 border-dashed p-5 text-center ${
        dragActive
          ? 'border-z-app bg-z-black'
          : 'border-z-rule bg-[#1d1915] hover:border-z-paper'
      }`}
    >
      <Upload className="mx-auto mb-2 h-5 w-5 text-z-app" aria-hidden="true" />
      <p className="text-[14px] font-medium text-ink">
        Arraste arquivos <code className="font-mono text-z-app">.md</code> do Obsidian aqui
      </p>
      <p className="mt-1 text-[13px] text-z-ink3">
        Detecta automaticamente Criaturas, Pontos de Interesse, Fichas de PJ e Cartas.
      </p>
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".md,.markdown,.txt"
        onChange={(e) => {
          if (e.target.files?.length) onFiles(e.target.files);
          e.target.value = '';
        }}
        className="hidden"
      />
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        className="z-btn ctl-md mt-3 gap-1.5"
      >
        <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Selecionar arquivos (.md)
      </button>
    </div>
  );
};
