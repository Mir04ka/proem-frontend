import { browser } from '$app/env';
import type { User } from './api';

function parseJwtExp(token: string): number | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const payload = JSON.parse(atob(padded));
    return typeof payload.exp === 'number' ? payload.exp : null;
  } catch {
    return null;
  }
}

export function isTokenExpired(token: string): boolean {
  const exp = parseJwtExp(token);
  if (exp === null) return true;
  return exp * 1000 <= Date.now();
}

class AuthState {
  user = $state<User | null>(null);
  token = $state<string | null>(null);
  isReady = $state(false);

  constructor() {
    if (browser) {
      const savedToken = localStorage.getItem('auth_token');
      const savedUser = localStorage.getItem('auth_user');
      if (savedToken && savedUser && !isTokenExpired(savedToken)) {
        try {
          this.token = savedToken;
          this.user = JSON.parse(savedUser);
        } catch {
          this.logout();
        }
      } else if (savedToken || savedUser) {
        this.logout();
      }
      this.isReady = true;
    }
  }

  setAuth(token: string, user: User) {
    this.token = token;
    this.user = user;
    if (browser) {
      localStorage.setItem('auth_token', token);
      localStorage.setItem('auth_user', JSON.stringify(user));
    }
  }

  logout() {
    this.token = null;
    this.user = null;
    if (browser) {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('auth_user');
    }
  }
}

export const auth = new AuthState();