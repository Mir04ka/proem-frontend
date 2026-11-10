import { browser } from '$app/environment';
import type { User } from './api';

class AuthState {
  user = $state<User | null>(null);
  token = $state<string | null>(null);
  isReady = $state(false);

  constructor() {
    if (browser) {
      const savedToken = localStorage.getItem('auth_token');
      const savedUser = localStorage.getItem('auth_user');
      if (savedToken && savedUser) {
        try {
          this.token = savedToken;
          this.user = JSON.parse(savedUser);
        } catch {
          this.logout();
        }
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