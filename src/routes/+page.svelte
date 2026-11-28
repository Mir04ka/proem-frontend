<script lang="ts">
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import { t } from 'svelte-i18n';
  import { api, type Article } from '#lib/api.js';
  import ArticleCard from '#lib/components/ArticleCard.svelte';
  import { Search, X } from '@lucide/svelte';

  let articles = $state<Article[]>([]);
  let loading = $state(true);
  let errorMsg = $state<string | null>(null);

  const selectedTag = $derived(page.url.searchParams.get('tag') ?? '');
  const urlQuery = $derived(page.url.searchParams.get('q') ?? '');

  let searchQuery = $state('');
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  let latestRequestId = 0;

  function buildFilterUrl(q: string, tag: string): string {
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (tag.trim()) params.set('tag', tag.trim());
    const qs = params.toString();
    return qs ? `/?${qs}` : '/';
  }

  async function fetchArticles(q: string, tag: string) {
    const reqId = ++latestRequestId;
    loading = true;
    errorMsg = null;
    try {
      const data = await api.articles.list(20, 0, q, tag);
      if (reqId === latestRequestId) {
        articles = data;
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
    const q = urlQuery;
    const tag = selectedTag;
    searchQuery = q;
    fetchArticles(q, tag);
  });

  function handleSearchInput() {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      goto(buildFilterUrl(searchQuery, selectedTag), {
        replaceState: true,
        keepFocus: true,
        noScroll: true
      });
    }, 300);
  }

  function handleSearchSubmit(e: SubmitEvent) {
    e.preventDefault();
    if (debounceTimer) clearTimeout(debounceTimer);
    const nextUrl = buildFilterUrl(searchQuery, selectedTag);
    if (page.url.pathname + page.url.search === nextUrl) {
      fetchArticles(searchQuery, selectedTag);
    } else {
      goto(nextUrl, { replaceState: true, keepFocus: true, noScroll: true });
    }
  }

  function getTagHref(tag: string): string {
    const isSame = selectedTag.toLowerCase() === tag.toLowerCase();
    return buildFilterUrl(searchQuery, isSame ? '' : tag);
  }
</script>

<div class="max-w-4xl mx-auto px-4 py-12">
  <div class="mb-8 text-center">
    <h1 class="text-4xl font-extrabold tracking-tight mb-3">{$t('home.title')}</h1>
  </div>

  <form onsubmit={handleSearchSubmit} class="mb-8">
    <div class="relative flex items-center">
      <Search size={18} class="absolute left-4 text-neutral-400 pointer-events-none" />
      <input
        type="text"
        bind:value={searchQuery}
        oninput={handleSearchInput}
        placeholder={$t('home.searchPlaceholder')}
        class="w-full pl-11 pr-24 py-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-sm outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
      />
      {#if searchQuery || selectedTag}
        <a
          href="/"
          class="absolute right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-sm font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
          title={$t('home.resetFilters')}
        >
          <X size={14} />
        </a>
      {/if}
    </div>

    {#if selectedTag}
      <div class="mt-3 flex items-center gap-2 text-xs text-neutral-500">
        <span>{$t('home.tagFilter')}</span>
        <a
          href={buildFilterUrl(searchQuery, '')}
          class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 font-semibold hover:opacity-80"
        >
          #{selectedTag}
          <X size={12} />
        </a>
      </div>
    {/if}
  </form>

  {#if loading}
    <div class="flex justify-center items-center py-20 text-neutral-400 text-sm">
      {$t('home.loading')}
    </div>
  {:else if errorMsg}
    <div class="p-4 rounded-2xl bg-red-50 dark:bg-red-950/20 text-red-500 text-sm text-center">
      {errorMsg}
    </div>
  {:else if articles.length === 0}
    <div class="text-center py-20 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-3xl">
      <p class="text-neutral-400 text-sm mb-2">
        {searchQuery || selectedTag ? $t('home.emptySearch') : $t('home.empty')}
      </p>
      {#if searchQuery || selectedTag}
        <a
          href="/"
          class="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
        >
          {$t('home.resetFilters')}
        </a>
      {/if}
    </div>
  {:else}
    <div class="space-y-4">
      {#each articles as article (article.id)}
        <ArticleCard {article} activeTag={selectedTag} {getTagHref} />
      {/each}
    </div>
  {/if}
</div>