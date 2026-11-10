<script lang="ts">
  import { api } from '#lib/api.js';
  import { auth } from '#lib/auth.svelte.js';
  import { goto } from '$app/navigation';

  let email = $state('');
  let password = $state('');
  let errorMsg = $state<string | null>(null);
  let loading = $state(false);

  async function handleLogin(e: SubmitEvent) {
    e.preventDefault();
    errorMsg = null;
    loading = true;

    try {
      const { token, user } = await api.auth.login(email, password);
      auth.setAuth(token, user);
      goto('/editor');
    } catch (err: any) {
      errorMsg = err.message;
    } finally {
      loading = false;
    }
  }
</script>

<div class="max-w-md mx-auto my-16 px-4">
  <div class="rounded-3xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-8 shadow-sm">
    <h1 class="text-2xl font-bold tracking-tight mb-2">Вход в аккаунт</h1>
    <p class="text-xs text-neutral-500 mb-6">Введите почту и пароль для доступа к публикациям</p>

    {#if errorMsg}
      <div class="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 text-xs">
        {errorMsg}
      </div>
    {/if}

    <form onsubmit={handleLogin} class="space-y-4">
      <div>
        <label for="email" class="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1">Email</label>
        <input
          id="email"
          type="email"
          bind:value={email}
          required
          placeholder="name@example.com"
          class="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/50 text-sm outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div>
        <label for="password" class="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1">Пароль</label>
        <input
          id="password"
          type="password"
          bind:value={password}
          required
          placeholder="••••••••"
          class="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/50 text-sm outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        class="w-full mt-2 py-2.5 px-4 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 font-medium text-sm hover:opacity-90 disabled:opacity-50 transition-opacity"
      >
        {loading ? 'Вход...' : 'Войти'}
      </button>
    </form>

    <div class="mt-6 text-center text-xs text-neutral-500">
      Нет аккаунта?
      <a href="/register" class="text-blue-600 dark:text-blue-400 font-semibold hover:underline">Зарегистрироваться</a>
    </div>
  </div>
</div>