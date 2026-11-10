import { browser } from '$app/environment';

export type Theme = 'light' | 'dark';

class ThemeState {
  current = $state<Theme>('light');

  constructor() {
    if (browser) {
      const saved = localStorage.getItem('app_theme') as Theme | null;
      if (saved) {
        this.current = saved;
      } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
        this.current = 'dark';
      }
      this.applyTheme(this.current);
    }
  }

  toggle() {
    this.setTheme(this.current === 'dark' ? 'light' : 'dark');
  }

  setTheme(theme: Theme) {
    this.current = theme;
    if (browser) {
      localStorage.setItem('app_theme', theme);
      this.applyTheme(theme);
    }
  }

  private applyTheme(theme: Theme) {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }
}

export const theme = new ThemeState();