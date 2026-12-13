import React, { useState } from 'react';
import { useDesktopSheet } from './useDesktopSheet';

interface BackSectionProps {
  id: string;
  title: string;
  actions: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function BackSection({ id, title, actions, children, className }: BackSectionProps) {
  const desktop = useDesktopSheet();
  const [collapsed, setCollapsed] = useState(false);
  const open = !desktop || !collapsed;

  return (
    <section aria-labelledby={id} className={className}>
      <div className="flex min-h-9 flex-wrap items-center justify-between gap-2">
        <h2 id={id} className="z-title text-[36px] lg:text-[42px]">
          {desktop ? (
            <button
              className="zine-th text-left"
              type="button"
              aria-expanded={open}
              aria-controls={`${id}-content`}
              onClick={() => setCollapsed((value) => !value)}
            >
              {title}
              <span aria-hidden="true" className="zine-th-arrow">
                {open ? '▾' : '▸'}
              </span>
            </button>
          ) : (
            title
          )}
        </h2>
        {open && actions}
      </div>
      {/* Recolher mantém os formulários montados e preserva o rascunho. */}
      <div id={`${id}-content`} hidden={!open}>
        {children}
      </div>
    </section>
  );
}
