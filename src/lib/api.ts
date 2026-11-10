const API_BASE_URL = 'http://localhost:8080/api/v1';

export interface User {
  id: string;
  username: string;
  email: string;
  is_verified: boolean;
}

export interface UserProfile {
  id: string;
  username: string;
  created_at: string;
}

export interface Article {
  id: string;
  author_id: string;
  author_username?: string;
  author_email?: string;
  title: string;
  content: string;
  is_published: boolean;
  rating: number;
  tags?: string[];
  created_at: string;
  updated_at: string;
}

export interface Comment {
  id: string;
  article_id: string;
  author_id: string;
  author_username: string;
  content: string;
  created_at: string;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;

  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>)
  };

  // Если это не FormData, устанавливаем JSON content-type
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
    login: (email: string, password: string) =>
      request<{ token: string; user: User }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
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
    getProfile: (id: string) => request<UserProfile>(`/users/${id}`),
    getArticles: (id: string, limit = 20, offset = 0) =>
      request<Article[]>(`/users/${id}/articles?limit=${limit}&offset=${offset}`)
  },
  articles: {
    list: (limit = 20, offset = 0) =>
      request<Article[]>(`/articles?limit=${limit}&offset=${offset}`),
    getById: (id: string) => request<Article>(`/articles/${id}`),
    publish: (title: string, content: string, tags: string[] = []) =>
      request<Article>('/articles', {
        method: 'POST',
        body: JSON.stringify({ title, content, tags })
      }),
    update: (id: string, title: string, content: string, tags: string[] = []) =>
      request<Article>(`/articles/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ title, content, tags })
      }),
    vote: (id: string, value: 1 | -1) =>
      request<{ rating_score: number }>(`/articles/${id}/vote`, {
        method: 'POST',
        body: JSON.stringify({ value })
      }),
    getComments: (id: string) =>
      request<Comment[]>(`/articles/${id}/comments`),
    addComment: (id: string, content: string) =>
      request<Comment>(`/articles/${id}/comments`, {
        method: 'POST',
        body: JSON.stringify({ content })
      })
  }
};