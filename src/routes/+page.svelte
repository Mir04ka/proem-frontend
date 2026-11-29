<script lang="ts">
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import { untrack } from 'svelte';
  import { t } from 'svelte-i18n';
  import { api, type Article } from '#lib/api.js';
  import ArticleCard from '#lib/components/ArticleCard.svelte';
  import Pagination from '#lib/components/Pagination.svelte';
  import { Search, X } from '@lucide/svelte';

  const PAGE_SIZE = 10;

  let articles = $state<Article[]>([]);
  let totalArticles = $state(0);
  let loading = $state(true);
  let errorMsg = $state<string | null>(null);

  function parseTags(params: Pick<URLSearchParams, 'getAll'>): string[] {
    const seen = new Set<string>();
    const result: string[] = [];
    for (const raw of params.getAll('tag')) {
      for (const part of raw.split(',')) {
        const clean = part.trim().replace(/^#/, '');
        if (!clean) continue;
        const lower = clean.toLowerCase();
        if (!seen.has(lower)) {
          seen.add(lower);
          result.push(clean);
        }
      }
    }
    return result;
  }

  function parsePage(params: Pick<URLSearchParams, 'get'>): number {
    const raw = Number(params.get('page') ?? '1');
    return Number.isFinite(raw) && raw >= 1 ? Math.floor(raw) : 1;
  }

  const selectedTags = $derived(parseTags(page.url.searchParams));
  const urlQuery = $derived(page.url.searchParams.get('q') ?? '');
  const currentPage = $derived(parsePage(page.url.searchParams));

  let searchQuery = $state('');
  let searchInputEl = $state<HTMLInputElement>();
  let lastSyncedUrlQuery = '';
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  let latestRequestId = 0;

  function buildFilterUrl(q: string, tags: string[], pageNum = 1): string {
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    for (const tg of tags) {
      if (tg.trim()) params.append('tag', tg.trim());
    }
    if (pageNum > 1) params.set('page', String(pageNum));
    const qs = params.toString();
    return qs ? `/?${qs}` : '/';
  }

  async function fetchArticles(q: string, tags: string[], pageNum: number) {
    const reqId = ++latestRequestId;
    loading = true;
    errorMsg = null;
    try {
      const offset = (pageNum - 1) * PAGE_SIZE;
      const res = await api.articles.list(PAGE_SIZE, offset, q, tags);
      if (reqId === latestRequestId) {
        articles = res.items;
        totalArticles = res.total;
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
    const tags = selectedTags;
    const p = currentPage;

    untrack(() => {
      if (q !== lastSyncedUrlQuery) {
        lastSyncedUrlQuery = q;
        searchQuery = q;
      }
    });

    fetchArticles(q, tags, p);
  });

  function applySearch(immediate = false) {
    if (debounceTimer) clearTimeout(debounceTimer);
    const run = async () => {
      const nextUrl = buildFilterUrl(searchQuery, selectedTags, 1);
      lastSyncedUrlQuery = searchQuery.trim();
      if (page.url.pathname + page.url.search === nextUrl) {
        fetchArticles(searchQuery, selectedTags, 1);
      } else {
        const wasFocused =
          typeof document !== 'undefined' && document.activeElement === searchInputEl;
        await goto(nextUrl, { replaceState: true });
        if (wasFocused && searchInputEl && document.activeElement !== searchInputEl) {
          searchInputEl.focus();
        }
      }
    };

    if (immediate) {
      run();
    } else {
      debounceTimer = setTimeout(run, 300);
    }
  }

  function handleSearchSubmit(e: SubmitEvent) {
    e.preventDefault();
    applySearch(true);
  }

  function getTagHref(tag: string): string {
    const lower = tag.toLowerCase();
    const exists = selectedTags.some((item) => item.toLowerCase() === lower);
    const nextTags = exists
      ? selectedTags.filter((item) => item.toLowerCase() !== lower)
      : [...selectedTags, tag];
    return buildFilterUrl(searchQuery, nextTags, 1);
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
        bind:this={searchInputEl}
        bind:value={searchQuery}
        oninput={() => applySearch(false)}
        placeholder={$t('home.searchPlaceholder')}
        class="w-full pl-11 pr-24 py-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-sm outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
      />
      {#if searchQuery || selectedTags.length > 0}
        <a
          href="/"
          onclick={() => { searchQuery = ''; lastSyncedUrlQuery = ''; }}
          class="absolute right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-sm font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
          title={$t('home.resetFilters')}
        >
          <X size={14} />
        </a>
      {/if}
    </div>

    {#if selectedTags.length > 0}
      <div class="mt-3 flex flex-wrap items-center gap-2 text-xs text-neutral-500">
        <span>{$t('home.tagFilter')}</span>
        {#each selectedTags as tag}
          <a
            href={getTagHref(tag)}
            class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 font-semibold hover:opacity-80"
          >
            #{tag}
            <X size={12} />
          </a>
        {/each}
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
        {searchQuery || selectedTags.length > 0 ? $t('home.emptySearch') : $t('home.empty')}
      </p>
      {#if searchQuery || selectedTags.length > 0}
        <a
          href="/"
          onclick={() => { searchQuery = ''; lastSyncedUrlQuery = ''; }}
          class="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
        >
          {$t('home.resetFilters')}
        </a>
      {/if}
    </div>
  {:else}
    <div class="space-y-4">
      {#each articles as article (article.id)}
        <ArticleCard {article} activeTags={selectedTags} {getTagHref} />
      {/each}
    </div>

    <Pagination
      {currentPage}
      totalItems={totalArticles}
      pageSize={PAGE_SIZE}
      getPageHref={(p) => buildFilterUrl(urlQuery, selectedTags, p)}
    />
  {/if}
</div>