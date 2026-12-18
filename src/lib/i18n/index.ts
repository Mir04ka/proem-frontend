import { register, init, getLocaleFromNavigator } from 'svelte-i18n';
import { browser } from '$app/environment';

register('en', () => import('./locales/en.json'));
register('ru', () => import('./locales/ru.json'));
register('be', () => import('./locales/be.json'));

const SUPPORTED_LOCALES = ['ru', 'be', 'en'] as const;

export function setupI18n() {
  let initialLocale = 'en';

  if (browser) {
    const saved = localStorage.getItem('locale');
    if (saved && SUPPORTED_LOCALES.includes(saved as (typeof SUPPORTED_LOCALES)[number])) {
      initialLocale = saved;
    } else {
      const nav = getLocaleFromNavigator()?.toLowerCase() ?? '';
      if (nav.startsWith('be')) {
        initialLocale = 'be';
      } else if (nav.startsWith('ru')) {
        initialLocale = 'ru';
      }
    }
  }

  init({
    fallbackLocale: 'en',
    initialLocale
  });
}