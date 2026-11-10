<script lang="ts">
  import { onMount } from 'svelte';
  import { api, type Article } from '#lib/api.js';
  import { Calendar, User, ArrowRight, ThumbsUp } from '@lucide/svelte';

  let articles = $state<Article[]>([]);
  let loading = $state(true);
  let errorMsg = $state<string | null>(null);

  onMount(async () => {
    try {
      articles = await api.articles.list();
    } catch (e: any) {
      errorMsg = e.message;
    } finally {
      loading = false;
    }
  });
</script>

<div class="max-w-4xl mx-auto px-4 py-12">
  <div class="mb-10 text-center">
    <h1 class="text-4xl font-extrabold tracking-tight mb-3">Статьи и публикации</h1>
    <p class="text-neutral-500 text-sm max-w-lg mx-auto">
      Сообщество авторов. Читайте свежие материалы или делитесь своими знаниями.
    </p>
  </div>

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
      <p class="text-neutral-400 text-sm mb-4">Пока нет публикаций.</p>
    </div>
  {:else}
    <div class="space-y-4">
      {#each articles as article (article.id)}
        <a
          href="/articles/{article.id}"
          class="block p-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-neutral-400 dark:hover:border-neutral-700 transition-all group"
        >
          <div class="flex items-center justify-between mb-2">
            <h2 class="text-xl font-bold tracking-tight group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
              {article.title}
            </h2>
            {#if article.rating_score !== undefined}
              <span class="inline-flex items-center gap-1 text-xs font-mono font-bold {article.rating_score >= 0 ? 'text-emerald-500' : 'text-red-500'}">
                <ThumbsUp size={12} />
                {article.rating_score}
              </span>
            {/if}
          </div>

          <p class="text-neutral-600 dark:text-neutral-400 text-sm line-clamp-2 mb-4">
            {article.content.replace(/^[#*-]\s+/gm, '').replace(/\{#[^}]+\}/g, '').slice(0, 200)}...
          </p>

          <div class="flex items-center justify-between text-xs text-neutral-400 pt-3 border-t border-neutral-100 dark:border-neutral-800">
            <div class="flex items-center gap-4">
              <span class="flex items-center gap-1 font-medium">
                <User size={13} />
                {article.author_username || article.author_email}
              </span>
              <span class="flex items-center gap-1">
                <Calendar size={13} />
                {new Date(article.created_at).toLocaleDateString()}
              </span>
            </div>
            <span class="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 font-medium">
              Читать <ArrowRight size={13} />
            </span>
          </div>
        </a>
      {/each}
    </div>
  {/if}
</div>