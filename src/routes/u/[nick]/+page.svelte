<script lang="ts">
  import { page } from '$app/state';
  import { api, type UserProfile, type Article } from '#lib/api.js';
  import { auth } from '#lib/auth.svelte.js';
  import { t } from 'svelte-i18n';
  import { Calendar, Lock, ArrowRight } from '@lucide/svelte';

  let profile = $state<UserProfile | null>(null);
  let articles = $state<Article[]>([]);
  let loading = $state(true);
  let errorMsg = $state<string | null>(null);

  let oldPassword = $state('');
  let newPassword = $state('');
  let passSuccess = $state<string | null>(null);
  let passError = $state<string | null>(null);

  const nick = $derived(page.params.nick);
  const isOwner = $derived(Boolean(auth.user && profile && auth.user.id === profile.id));

  async function fetchUserData(username: string) {
    loading = true;
    errorMsg = null;
    try {
      const prof = await api.users.getByNick(username);
      const arts = await api.users.getArticles(prof.id);
      profile = prof;
      articles = arts;
    } catch (e: any) {
      profile = null;
      articles = [];
      errorMsg = e.message;
    } finally {
      loading = false;
    }
  }

  $effect(() => {
    if (nick) {
      fetchUserData(nick);
    }
  });

  async function handleChangePassword(e: SubmitEvent) {
    e.preventDefault();
    passError = null;
    passSuccess = null;

    try {
      const res = await api.auth.changePassword(oldPassword, newPassword);
      passSuccess = res.message;
      oldPassword = '';
      newPassword = '';
    } catch (err: any) {
      passError = err.message;
    }
  }
</script>

<div class="max-w-4xl mx-auto px-4 py-12">
  {#if loading}
    <div class="py-20 text-center text-neutral-400">Загрузка профиля...</div>
  {:else if errorMsg || !profile}
    <div class="p-6 rounded-2xl bg-red-50 dark:bg-red-950/20 text-red-500 text-center">
      {errorMsg || 'Пользователь не найден'}
    </div>
  {:else}
    <div class="p-8 rounded-3xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm mb-10 flex flex-col sm:flex-row items-center gap-6">
      <div class="w-20 h-20 rounded-full bg-blue-100 dark:bg-blue-950/50 flex items-center justify-center text-blue-600 dark:text-blue-400 text-3xl font-extrabold uppercase">
        {profile.username ? profile.username.charAt(0) : 'U'}
      </div>

      <div class="flex-1 text-center sm:text-left">
        <h1 class="text-2xl font-bold text-neutral-900 dark:text-neutral-100 mb-1">
          @{profile.username}
        </h1>
        <div class="flex items-center justify-center sm:justify-start gap-1.5 text-xs text-neutral-400 font-mono">
          <Calendar size={13} />
          <span>{$t('user.registeredAt')} {new Date(profile.created_at).toLocaleDateString()}</span>
        </div>
      </div>
    </div>

    {#if isOwner}
      <div class="p-8 rounded-3xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm mb-10">
        <h2 class="text-lg font-bold mb-4 flex items-center gap-2">
          <Lock size={18} class="text-blue-500" />
          <span>{$t('auth.changePassword')}</span>
        </h2>

        {#if passSuccess}
          <div class="mb-4 p-3 rounded-xl bg-emerald-50 text-emerald-600 text-xs">{passSuccess}</div>
        {/if}
        {#if passError}
          <div class="mb-4 p-3 rounded-xl bg-red-50 text-red-600 text-xs">{passError}</div>
        {/if}

        <form onsubmit={handleChangePassword} class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label for="old-pass" class="block text-xs font-semibold text-neutral-500 mb-1">{$t('auth.oldPassword')}</label>
            <input id="old-pass" type="password" bind:value={oldPassword} required class="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-sm outline-none" />
          </div>
          <div>
            <label for="new-pass" class="block text-xs font-semibold text-neutral-500 mb-1">{$t('auth.newPassword')}</label>
            <input id="new-pass" type="password" bind:value={newPassword} minlength="8" required class="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-sm outline-none" />
          </div>
          <div class="sm:col-span-2 flex justify-end">
            <button type="submit" class="px-4 py-2 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-semibold rounded-xl">
              {$t('auth.changePassword')}
            </button>
          </div>
        </form>
      </div>
    {/if}

    <div>
      <h2 class="text-xl font-bold tracking-tight mb-4">{$t('user.articles')} ({articles.length})</h2>
      {#if articles.length === 0}
        <div class="text-center py-12 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-2xl text-xs text-neutral-400">
          {$t('user.noArticles')}
        </div>
      {:else}
        <div class="space-y-3">
          {#each articles as article (article.id)}
            <a href="/a/{article.id}" class="block p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-neutral-400 transition-colors">
              <h3 class="font-bold text-base mb-1">{article.title}</h3>
              {#if article.preview}
                <p class="text-xs text-neutral-500 dark:text-neutral-400 line-clamp-2 mb-3">
                  {article.preview}
                </p>
              {/if}
              <div class="flex items-center justify-between text-xs text-neutral-400">
                <span>{new Date(article.created_at).toLocaleDateString()}</span>
                <span class="text-blue-500 inline-flex items-center gap-1 font-medium">Читать <ArrowRight size={12} /></span>
              </div>
            </a>
          {/each}
        </div>
      {/if}
    </div>
  {/if}
</div>