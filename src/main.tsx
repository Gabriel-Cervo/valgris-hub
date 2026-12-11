import React from 'react';
import ReactDOM from 'react-dom/client';
// Fontes servidas pelo próprio app (sem Google Fonts), subconjunto latino (sistema Zine do Fim / v5)
import '@fontsource/unifrakturcook/latin-700.css';
import '@fontsource/anton/latin-400.css';
import '@fontsource/special-elite/latin-400.css';
import './styles/theme.css';
import './styles/print.css';
import { App } from './App';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
