import { readString, writeString } from './storage';

const KEY = 'valgris-hub:theme:v1';

export function applyTheme(dark = readString(KEY) !== 'light') {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute(
    'content',
    getComputedStyle(document.documentElement).getPropertyValue('--z-black').trim()
  );
}

export function toggleTheme() {
  const dark = document.documentElement.dataset.theme !== 'dark';
  applyTheme(dark);
  writeString(KEY, dark ? 'dark' : 'light');
  return dark;
}
