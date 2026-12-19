import { auth, isTokenExpired } from './auth.svelte';

const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? 'http://localhost:8080/api/v1' : '/api/v1');

export interface User {
  id: string;
  username: string;
  email: string;
  role: 'user' | 'admin' | string;
  is_verified: boolean;
}

export interface UserProfile {
  id: string;
  username: string;
  articles_count?: number;
  created_at: string;
}

export interface Article {
  id: string;
  author_id: string;
  author_username?: string;
  author_email?: string;
  title: string;
  preview: string;
  content: string;
  is_published: boolean;
  visibility: 'unlisted' | 'public';
  moderation_status: 'none' | 'pending' | 'approved' | 'rejected';
  moderation_reason?: string | null;
  views_count: number;
  comments_count: number;
  rating: number;
  user_vote?: 1 | -1 | 0;
  tags?: string[];
  system_tags?: string[];
  created_at: string;
  updated_at: string;
}

export interface Comment {
  id: string;
  article_id: string;
  parent_id?: string | null;
  author_id: string;
  author_username: string;
  content: string;
  replies?: Comment[];
  created_at: string;
  updated_at?: string;
}

export interface TagItem {
  id: string;
  name: string;
  articles_count: number;
  is_system?: boolean;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  let token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;

  if (token && isTokenExpired(token)) {
    auth.logout();
    token = null;
  }

  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>)
  };

  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));

    if (res.status === 401 && token) {
      const isPasswordMismatch =
        path.startsWith('/auth/login') ||
        (path.startsWith('/auth/change-password') &&
          errorData.error === 'invalid current password');

      if (!isPasswordMismatch) {
        auth.logout();
      }
    }

    throw new Error(errorData.error || `Ошибка сервера: ${res.status}`);
  }

  return res.json();
}

export const api = {
  auth: {
    register: (username: string, email: string, password: string) =>
      request<{ message: string }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ username, email, password })
      }),
    login: (login: string, password: string) =>
      request<{ token: string; user: User }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ login, password })
      }),
    forgotPassword: (email: string) =>
      request<{ message: string }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email })
      }),
    resetPassword: (token: string, newPassword: string) =>
      request<{ message: string }>('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, new_password: newPassword })
      }),
    verifyEmail: (token: string) =>
      request<{ message: string }>(`/auth/verify?token=${token}`),
    changePassword: (oldPassword: string, newPassword: string) =>
      request<{ message: string }>('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ old_password: oldPassword, new_password: newPassword })
      })
  },
  media: {
    upload: async (file: File): Promise<{ url: string }> => {
      const formData = new FormData();
      formData.append('image', file);
      return request<{ url: string }>('/media/upload', {
        method: 'POST',
        body: formData
      });
    }
  },
  users: {
    list: (limit = 20, offset = 0) =>
      request<PaginatedResponse<UserProfile>>(`/users?limit=${limit}&offset=${offset}`),
    getProfile: (id: string) => request<UserProfile>(`/users/${id}`),
    getByNick: (nick: string) =>
      request<UserProfile>(`/u/${encodeURIComponent(nick)}`),
    getArticles: (id: string, limit = 10, offset = 0, filter: 'all' | 'public' | 'unlisted' = 'all') =>
      request<PaginatedResponse<Article>>(`/users/${id}/articles?limit=${limit}&offset=${offset}&filter=${filter}`),
    getMyArticles: (limit = 10, offset = 0, filter: 'all' | 'public' | 'unlisted' = 'all') =>
      request<PaginatedResponse<Article>>(`/me/articles?limit=${limit}&offset=${offset}&filter=${filter}`)
  },
  articles: {
    list: (limit = 10, offset = 0, q = '', tags: string[] = []) => {
      const params = new URLSearchParams({
        limit: String(limit),
        offset: String(offset)
      });
      if (q.trim()) params.set('q', q.trim());
      for (const tg of tags) {
        if (tg.trim()) params.append('tag', tg.trim());
      }
      return request<PaginatedResponse<Article>>(`/articles?${params.toString()}`);
    },
    getById: (id: string) => request<Article>(`/a/${id}`),
    publish: (title: string, content: string, tags: string[] = [], isPublic = false) =>
      request<Article>('/articles', {
        method: 'POST',
        body: JSON.stringify({ title, content, tags, is_public: isPublic })
      }),
    update: (id: string, title: string, content: string, tags: string[] = [], isPublic?: boolean) =>
      request<Article>(`/a/${id}`, {
        method: 'PUT',
        body: JSON.stringify({
          title,
          content,
          tags,
          ...(isPublic !== undefined ? { is_public: isPublic } : {})
        })
      }),
    vote: (id: string, value: 1 | -1) =>
      request<{ rating_score: number; user_vote: 1 | -1 | 0 }>(`/a/${id}/vote`, {
        method: 'POST',
        body: JSON.stringify({ value })
      }),
    getComments: (id: string) =>
      request<Comment[]>(`/a/${id}/comments`),
    addComment: (id: string, content: string, parentId?: string | null) =>
      request<Comment>(`/a/${id}/comments`, {
        method: 'POST',
        body: JSON.stringify({
          content,
          ...(parentId ? { parent_id: parentId } : {})
        })
      })
  },
  tags: {
    list: (limit = 24, offset = 0, showSystem = true) =>
      request<PaginatedResponse<TagItem>>(`/tags?limit=${limit}&offset=${offset}&show_system=${showSystem}`)
  },
  admin: {
    listRequests: (limit = 20, offset = 0) =>
      request<Article[]>(`/admin/articles/requests?limit=${limit}&offset=${offset}`),
    approve: (id: string) =>
      request<{ message: string }>(`/admin/articles/${id}/approve`, {
        method: 'POST'
      }),
    reject: (id: string, reason?: string) =>
      request<{ message: string }>(`/admin/articles/${id}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason: reason?.trim() || null })
      }),
    unpublish: (id: string, reason?: string) =>
      request<{ message: string }>(`/admin/articles/${id}/unpublish`, {
        method: 'POST',
        body: JSON.stringify({ reason: reason?.trim() || null })
      })
  }
};