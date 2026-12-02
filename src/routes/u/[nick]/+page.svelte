<script lang="ts">
  import { page } from '$app/state';
  import { api, type UserProfile, type Article } from '#lib/api.js';
  import { auth } from '#lib/auth.svelte.js';
  import ArticleCard from '#lib/components/ArticleCard.svelte';
  import Pagination from '#lib/components/Pagination.svelte';
  import PasswordInput from '#lib/components/PasswordInput.svelte';
  import { t } from 'svelte-i18n';
  import { Calendar } from '@lucide/svelte';

  const PAGE_SIZE = 10;

  let profile = $state<UserProfile | null>(null);
  let articles = $state<Article[]>([]);
  let totalArticles = $state(0);
  let loading = $state(true);
  let errorMsg = $state<string | null>(null);

  let oldPassword = $state('');
  let newPassword = $state('');
  let passSuccess = $state<string | null>(null);
  let passError = $state<string | null>(null);

  const nick = $derived(page.params.nick);
  const isOwner = $derived(Boolean(auth.user && profile && auth.user.id === profile.id));

  const filterTab = $derived.by<'all' | 'public' | 'unlisted'>(() => {
    const raw = page.url.searchParams.get('tab');
    if (raw === 'public' || raw === 'unlisted') return raw;
    return 'all';
  });

  const currentPage = $derived.by(() => {
    const raw = Number(page.url.searchParams.get('page') ?? '1');
    return Number.isFinite(raw) && raw >= 1 ? Math.floor(raw) : 1;
  });

  function buildProfileUrl(tab: 'all' | 'public' | 'unlisted', pageNum: number): string {
    const params = new URLSearchParams();
    if (tab !== 'all') params.set('tab', tab);
    if (pageNum > 1) params.set('page', String(pageNum));
    const qs = params.toString();
    return qs ? `/u/${nick}?${qs}` : `/u/${nick}`;
  }

  let latestRequestId = 0;

  async function fetchUserData(
    username: string,
    tab: 'all' | 'public' | 'unlisted',
    pageNum: number
  ) {
    const reqId = ++latestRequestId;
    loading = true;
    errorMsg = null;
    try {
      const prof = profile?.username === username ? profile : await api.users.getByNick(username);
      const offset = (pageNum - 1) * PAGE_SIZE;
      const owner = Boolean(auth.user && auth.user.id === prof.id);

      const res = owner
        ? await api.users.getMyArticles(PAGE_SIZE, offset, tab)
        : await api.users.getArticles(prof.id, PAGE_SIZE, offset, 'all');

      if (reqId === latestRequestId) {
        profile = prof;
        articles = res.items;
        totalArticles = res.total;
      }
    } catch (e: any) {
      if (reqId === latestRequestId) {
        profile = null;
        articles = [];
        totalArticles = 0;
        errorMsg = e.message;
      }
    } finally {
      if (reqId === latestRequestId) {
        loading = false;
      }
    }
  }

  $effect(() => {
    if (!auth.isReady) return;
    const _userId = auth.user?.id;
    const tab = filterTab;
    const p = currentPage;
    if (nick) {
      fetchUserData(nick, tab, p);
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
  {#if loading && !profile}
    <div class="py-20 text-center text-neutral-400">{$t('user.loading')}</div>
  {:else if errorMsg || !profile}
    <div class="p-6 rounded-2xl bg-red-50 dark:bg-red-950/20 text-red-500 text-center">
      {errorMsg || $t('user.notFound')}
    </div>
  {:else}
    <div class="p-8 rounded-3xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm mb-10 flex flex-col sm:flex-row items-center gap-6">
      <div class="w-20 h-20 rounded-full bg-blue-100 dark:bg-blue-950/50 flex items-center justify-center text-blue-600 dark:text-blue-400 text-3xl font-extrabold uppercase">
        {profile.username ? profile.username.charAt(0) : 'U'}
      </div>

      <div class="flex-1 text-center sm:text-left">
        <h1 class="text-2xl font-bold text-neutral-900 dark:text-neutral-100 mb-1">
          {profile.username}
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
            <PasswordInput
              id="old-pass"
              autocomplete="current-password"
              bind:value={oldPassword}
              required
              class="w-full px-3 py-2 pr-10 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-sm outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label for="new-pass" class="block text-xs font-semibold text-neutral-500 mb-1">{$t('auth.newPassword')}</label>
            <PasswordInput
              id="new-pass"
              autocomplete="new-password"
              bind:value={newPassword}
              minlength={8}
              required
              class="w-full px-3 py-2 pr-10 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-sm outline-none focus:ring-2 focus:ring-blue-500"
            />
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
      <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h2 class="text-xl font-bold tracking-tight">
          {$t('user.articles')} ({totalArticles})
        </h2>

        {#if isOwner}
          <div class="inline-flex gap-1 p-1 rounded-xl bg-neutral-100 dark:bg-neutral-800/70 text-xs font-semibold">
            <a
              href={buildProfileUrl('all', 1)}
              class="px-3 py-1.5 rounded-lg transition-colors {filterTab === 'all'
                ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-sm'
                : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'}"
            >
              {$t('user.allTab')}
            </a>
            <a
              href={buildProfileUrl('public', 1)}
              class="px-3 py-1.5 rounded-lg transition-colors {filterTab === 'public'
                ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-sm'
                : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'}"
            >
              {$t('user.publicTab')}
            </a>
            <a
              href={buildProfileUrl('unlisted', 1)}
              class="px-3 py-1.5 rounded-lg transition-colors {filterTab === 'unlisted'
                ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-sm'
                : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'}"
            >
              {$t('user.unlistedTab')}
            </a>
          </div>
        {/if}
      </div>

      {#if loading}
        <div class="py-12 text-center text-neutral-400 text-sm">{$t('home.loading')}</div>
      {:else if articles.length === 0}
        <div class="text-center py-12 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-2xl text-xs text-neutral-400">
          {$t('user.noArticles')}
        </div>
      {:else}
        <div class="space-y-4">
          {#each articles as article (article.id)}
            <ArticleCard {article} showAuthor={false} showStatus={isOwner} />
          {/each}
        </div>

        <Pagination
          {currentPage}
          totalItems={totalArticles}
          pageSize={PAGE_SIZE}
          getPageHref={(p) => buildProfileUrl(filterTab, p)}
        />
      {/if}
    </div>
  {/if}
</div>