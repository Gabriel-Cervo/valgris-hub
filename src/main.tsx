import React from 'react';
import ReactDOM from 'react-dom/client';
// Fontes servidas pelo próprio app (sem Google Fonts), subconjunto latino (sistema Zine do Fim / v5)
import '@fontsource/unifrakturcook/latin-700.css';
import '@fontsource/anton/latin-400.css';
import '@fontsource/special-elite/latin-400.css';
import './styles/theme.css';
import './styles/print.css';
import { App } from './App';
import { applyLegibility, loadLegibility } from './lib/legibility';
import { applyTheme } from './lib/theme';

applyTheme();
// Antes da primeira pintura, para o texto não "pular" de tamanho
applyLegibility(loadLegibility());

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
