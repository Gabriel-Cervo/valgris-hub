import autoprefixer from 'autoprefixer';
import tailwindcss from 'tailwindcss';
import textScale from './scripts/postcss-text-scale.mjs';

export default {
  plugins: [tailwindcss(), textScale(), autoprefixer()],
};
