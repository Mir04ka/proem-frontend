<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';

  let status = $state<'loading' | 'success' | 'error'>('loading');
  let errorMessage = $state('');

  onMount(async () => {
    const token = page.url.searchParams.get('token');
    if (!token) {
      status = 'error';
      errorMessage = 'Токен не найден в ссылке';
      return;
    }

    try {
      const res = await fetch(`http://localhost:8080/api/v1/auth/verify?token=${token}`);
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Ошибка подтверждения');
      }
      status = 'success';
    } catch (e: any) {
      status = 'error';
      errorMessage = e.message;
    }
  });
</script>

<div class="max-w-md mx-auto my-24 p-8 bg-white dark:bg-neutral-900 rounded-3xl border border-neutral-200 dark:border-neutral-800 text-center shadow-sm">
  {#if status === 'loading'}
    <div class="text-neutral-500">Подтверждаем почту...</div>
  {:else if status === 'success'}
    <div class="w-12 h-12 bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4 text-xl">✓</div>
    <h2 class="text-xl font-bold mb-2">Email подтвержден!</h2>
    <p class="text-sm text-neutral-500 mb-6">Теперь вы можете авторизоваться и публиковать статьи.</p>
    <a href="/" class="inline-block px-4 py-2 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 rounded-xl text-sm font-medium">На главную</a>
  {:else}
    <div class="w-12 h-12 bg-red-100 dark:bg-red-950/40 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4 text-xl">✕</div>
    <h2 class="text-xl font-bold mb-2">Ошибка подтверждения</h2>
    <p class="text-sm text-red-500 mb-6">{errorMessage}</p>
    <a href="/" class="text-sm text-neutral-500 underline">Вернуться назад</a>
  {/if}
</div>