import React from 'react';
import ReactDOM from 'react-dom/client';
// Fontes servidas pelo próprio app (sem Google Fonts), subconjunto latino (sistema Zine do Fim / v5)
import '@fontsource/unifrakturcook/latin-700.css';
import '@fontsource/anton/latin-400.css';
import '@fontsource/special-elite/latin-400.css';
// EB Garamond mantida para faces de carta (CardFace) e folhas A4 do Ateliê
import '@fontsource/eb-garamond/latin-400.css';
import '@fontsource/eb-garamond/latin-400-italic.css';
import '@fontsource/eb-garamond/latin-500.css';
import '@fontsource/eb-garamond/latin-600.css';
import './styles/theme.css';
import './styles/print.css';
import { App } from './App';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
