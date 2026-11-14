<script lang="ts">
  import { onMount } from 'svelte';
  import { api, type UserProfile } from '#lib/api.js';
  import { Calendar, ArrowRight, Users as UsersIcon } from '@lucide/svelte';

  const LIMIT = 20;

  let users = $state<UserProfile[]>([]);
  let loading = $state(true);
  let loadingMore = $state(false);
  let hasMore = $state(false);
  let errorMsg = $state<string | null>(null);

  onMount(async () => {
    try {
      const data = await api.users.list(LIMIT, 0);
      users = data;
      hasMore = data.length === LIMIT;
    } catch (e: any) {
      errorMsg = e.message;
    } finally {
      loading = false;
    }
  });

  async function loadMore() {
    loadingMore = true;
    try {
      const next = await api.users.list(LIMIT, users.length);
      users = [...users, ...next];
      hasMore = next.length === LIMIT;
    } catch (e: any) {
      errorMsg = e.message;
    } finally {
      loadingMore = false;
    }
  }
</script>

<div class="max-w-4xl mx-auto px-4 py-12">
  <div class="mb-8 flex items-center gap-3">
    <div class="w-10 h-10 rounded-2xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center">
      <UsersIcon size={20} />
    </div>
    <div>
      <h1 class="text-2xl font-extrabold tracking-tight">Авторы платформы</h1>
      <p class="text-xs text-neutral-500">Зарегистрированные пользователи Proem</p>
    </div>
  </div>

  {#if loading}
    <div class="py-20 text-center text-neutral-400 text-sm">Загрузка пользователей...</div>
  {:else if errorMsg}
    <div class="p-4 rounded-2xl bg-red-50 dark:bg-red-950/20 text-red-500 text-sm text-center">
      {errorMsg}
    </div>
  {:else if users.length === 0}
    <div class="py-16 text-center border border-dashed border-neutral-200 dark:border-neutral-800 rounded-3xl text-sm text-neutral-400">
      Пользователей пока нет.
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
            <div class="font-bold text-neutral-900 dark:text-neutral-100 truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
              @{user.username}
            </div>
            <div class="flex items-center gap-1 text-xs text-neutral-400 mt-0.5">
              <Calendar size={12} />
              <span>с {new Date(user.created_at).toLocaleDateString()}</span>
            </div>
          </div>
          <ArrowRight size={16} class="text-neutral-300 group-hover:text-blue-500 transition-colors shrink-0" />
        </a>
      {/each}
    </div>

    {#if hasMore}
      <div class="mt-6 flex justify-center">
        <button
          type="button"
          onclick={loadMore}
          disabled={loadingMore}
          class="px-5 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 text-xs font-semibold hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-50"
        >
          {loadingMore ? 'Загрузка...' : 'Показать ещё'}
        </button>
      </div>
    {/if}
  {/if}
</div>