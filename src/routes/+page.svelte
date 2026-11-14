<script lang="ts">
  import { onMount } from 'svelte';
  import { api, type Article } from '#lib/api.js';
  import { Calendar, User, ArrowRight, ThumbsUp, Eye, MessageSquare, Search, X, Star } from '@lucide/svelte';

  let articles = $state<Article[]>([]);
  let loading = $state(true);
  let errorMsg = $state<string | null>(null);

  let searchQuery = $state('');
  let selectedTag = $state('');
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;

  async function fetchArticles(q = searchQuery, tag = selectedTag) {
    loading = true;
    errorMsg = null;
    try {
      articles = await api.articles.list(20, 0, q, tag);
    } catch (e: any) {
      errorMsg = e.message;
    } finally {
      loading = false;
    }
  }

  onMount(() => {
    fetchArticles();
  });

  function handleSearchInput() {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      fetchArticles(searchQuery, selectedTag);
    }, 300);
  }

  function handleSearchSubmit(e: SubmitEvent) {
    e.preventDefault();
    if (debounceTimer) clearTimeout(debounceTimer);
    fetchArticles(searchQuery, selectedTag);
  }

  function selectTag(e: MouseEvent, tag: string) {
    e.preventDefault();
    e.stopPropagation();
    selectedTag = selectedTag === tag ? '' : tag;
    fetchArticles(searchQuery, selectedTag);
  }

  function clearFilters() {
    searchQuery = '';
    selectedTag = '';
    fetchArticles('', '');
  }
</script>

<div class="max-w-4xl mx-auto px-4 py-12">
  <div class="mb-8 text-center">
    <h1 class="text-4xl font-extrabold tracking-tight mb-3">Публикации</h1>
  </div>

  <!-- Поиск по названию и тегам -->
  <form onsubmit={handleSearchSubmit} class="mb-8">
    <div class="relative flex items-center">
      <Search size={18} class="absolute left-4 text-neutral-400 pointer-events-none" />
      <input
        type="text"
        bind:value={searchQuery}
        oninput={handleSearchInput}
        placeholder="Поиск по названию или тегам..."
        class="w-full pl-11 pr-24 py-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-sm outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
      />
      {#if searchQuery || selectedTag}
        <button
          type="button"
          onclick={clearFilters}
          class="absolute right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-sm font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
        >
          <X size={14} />
        </button>
      {/if}
    </div>

    {#if selectedTag}
      <div class="mt-3 flex items-center gap-2 text-xs text-neutral-500">
        <span>Фильтр по тегу:</span>
        <button
          type="button"
          onclick={() => { selectedTag = ''; fetchArticles(searchQuery, ''); }}
          class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 font-semibold"
        >
          #{selectedTag}
          <X size={12} />
        </button>
      </div>
    {/if}
  </form>

  {#if loading}
    <div class="flex justify-center items-center py-20 text-neutral-400 text-sm">
      Загрузка статей...
    </div>
  {:else if errorMsg}
    <div class="p-4 rounded-2xl bg-red-50 dark:bg-red-950/20 text-red-500 text-sm text-center">
      {errorMsg}
    </div>
  {:else if articles.length === 0}
    <div class="text-center py-20 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-3xl">
      <p class="text-neutral-400 text-sm mb-2">
        {searchQuery || selectedTag ? 'По вашему запросу ничего не найдено.' : 'Пока нет публикаций.'}
      </p>
      {#if searchQuery || selectedTag}
        <button
          type="button"
          onclick={clearFilters}
          class="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
        >
          Сбросить фильтры
        </button>
      {/if}
    </div>
  {:else}
    <div class="space-y-4">
      {#each articles as article (article.id)}
        <a
          href="/a/{article.id}"
          class="block p-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-neutral-400 dark:hover:border-neutral-700 transition-all group"
        >
          <h2 class="text-xl font-bold tracking-tigh transition-colors mb-2">
            {article.title}
          </h2>

          <p class="text-neutral-600 dark:text-neutral-400 text-sm line-clamp-2 mb-4">
            {article.preview}
          </p>

          {#if article.tags && article.tags.length > 0}
            <div class="flex flex-wrap gap-1.5 mb-4">
              {#each article.tags as tag}
                <button
                  type="button"
                  onclick={(e) => selectTag(e, tag)}
                  class="px-2 py-0.5 rounded-md text-xs font-medium transition-colors {selectedTag.toLowerCase() === tag.toLowerCase()
                    ? 'bg-blue-600 text-white'
                    : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 hover:text-blue-600 dark:hover:text-blue-400'}"
                >
                  #{tag}
                </button>
              {/each}
            </div>
          {/if}

          <div class="flex flex-wrap items-center justify-between gap-3 text-xs text-neutral-400 pt-3 border-t border-neutral-100 dark:border-neutral-800">
            <div class="flex flex-wrap items-center gap-4">
              <span class="flex items-center gap-1 font-medium">
                <User size={16} />
                {article.author_username || article.author_email}
              </span>
              <span class="flex items-center gap-1">
                <Calendar size={16} />
                {new Date(article.created_at).toLocaleDateString()}
              </span>
              <span class="flex items-center gap-1" title="Просмотры">
                <Eye size={16} />
                {article.views_count ?? 0}
              </span>
              <span class="flex items-center gap-1" title="Комментарии">
                <MessageSquare size={16} />
                {article.comments_count ?? 0}
              </span>
              <span class="flex items-center gap-1">
                <Star size={16} />
                {article.rating}
              </span>
            </div>
          </div>
        </a>
      {/each}
    </div>
  {/if}
</div>