<script lang="ts">
  import { page } from '$app/state';
  import { t } from 'svelte-i18n';
  import { api, type UserProfile } from '#lib/api.js';
  import Pagination from '#lib/components/Pagination.svelte';
  import { Calendar, FileText } from '@lucide/svelte';

  const PAGE_SIZE = 20;

  let users = $state<UserProfile[]>([]);
  let totalUsers = $state(0);
  let loading = $state(true);
  let errorMsg = $state<string | null>(null);
  let latestRequestId = 0;

  const currentPage = $derived.by(() => {
    const raw = Number(page.url.searchParams.get('page') ?? '1');
    return Number.isFinite(raw) && raw >= 1 ? Math.floor(raw) : 1;
  });

  async function fetchUsers(pageNum: number) {
    const reqId = ++latestRequestId;
    loading = true;
    errorMsg = null;
    try {
      const res = await api.users.list(PAGE_SIZE, (pageNum - 1) * PAGE_SIZE);
      if (reqId === latestRequestId) {
        users = res.items;
        totalUsers = res.total;
      }
    } catch (e: any) {
      if (reqId === latestRequestId) {
        errorMsg = e.message;
      }
    } finally {
      if (reqId === latestRequestId) {
        loading = false;
      }
    }
  }

  $effect(() => {
    fetchUsers(currentPage);
  });
</script>

<div class="max-w-5xl mx-auto px-4 py-12">
  <div class="mb-8 text-center">
    <h1 class="text-4xl font-extrabold tracking-tight mb-3">{$t('users.title')}</h1>
  </div>

  {#if loading}
    <div class="py-20 text-center text-neutral-400 text-sm">{$t('users.loading')}</div>
  {:else if errorMsg}
    <div class="p-4 rounded-2xl bg-red-50 dark:bg-red-950/20 text-red-500 text-sm text-center">
      {errorMsg}
    </div>
  {:else if users.length === 0}
    <div class="py-16 text-center border border-dashed border-neutral-200 dark:border-neutral-800 rounded-3xl text-sm text-neutral-400">
      {$t('users.empty')}
    </div>
  {:else}
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {#each users as user (user.id)}
        <a
          href="/u/{user.username}"
          class="flex items-center gap-4 p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-neutral-400 dark:hover:border-neutral-700 transition-all group"
        >
          <div class="w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-950/50 flex items-center justify-center text-blue-600 dark:text-blue-400 text-lg font-extrabold uppercase shrink-0">
            {user.username.charAt(0)}
          </div>
          <div class="flex-1 min-w-0">
            <div class="font-bold text-neutral-900 dark:text-neutral-100 truncate transition-colors">
              {user.username}
            </div>
            <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-400 mt-1">
              <span class="inline-flex items-center gap-1">
                <Calendar size={12} />
                <span>{$t('users.since', { values: { date: new Date(user.created_at).toLocaleDateString() } })}</span>
              </span>
              <span class="inline-flex items-center gap-1 text-neutral-500 dark:text-neutral-400 font-medium">
                <FileText size={12} />
                <!-- <span>{$t('users.articlesCount', { values: { count: user.articles_count ?? 0 } })}</span> -->
                <span>{$t('tags.articlesCount', { values: { count: user.articles_count ?? 0 } })}</span>
              </span>
            </div>
          </div>
        </a>
      {/each}
    </div>

    <Pagination
      {currentPage}
      totalItems={totalUsers}
      pageSize={PAGE_SIZE}
      getPageHref={(p) => (p > 1 ? `/users?page=${p}` : '/users')}
    />
  {/if}
</div>