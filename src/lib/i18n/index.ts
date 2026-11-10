import { register, init, getLocaleFromNavigator } from 'svelte-i18n';

register('en', () => import('./locales/en.json'));
register('ru', () => import('./locales/ru.json'));

export function setupI18n() {
  init({
    initialLocale: 'en',
    fallbackLocale: 'ru',
  });
}