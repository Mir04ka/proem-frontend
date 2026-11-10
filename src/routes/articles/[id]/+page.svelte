<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import { api, type Article, type Comment } from '#lib/api.js';
  import { auth } from '#lib/auth.svelte.js';
  import { renderMarkdown } from '#lib/markdown.js';
  import { t } from 'svelte-i18n';
  import { Calendar, User, Edit3, ArrowLeft, ThumbsUp, ThumbsDown, MessageSquare, Send } from '@lucide/svelte';

  let article = $state<Article | null>(null);
  let comments = $state<Comment[]>([]);
  let newCommentText = $state('');
  let loading = $state(true);
  let errorMsg = $state<string | null>(null);
  let isSendingComment = $state(false);

  const articleId = $derived(page.params.id);

  onMount(async () => {
    try {
      const [art, coms] = await Promise.all([
        api.articles.getById(articleId),
        api.articles.getComments(articleId).catch(() => [])
      ]);
      article = art;
      comments = coms;
    } catch (e: any) {
      errorMsg = e.message;
    } finally {
      loading = false;
    }
  });

  const isAuthor = $derived(
    Boolean(auth.user && article && auth.user.id === article.author_id)
  );

  const parsedHtml = $derived(
    article ? renderMarkdown(article.content) : ''
  );

  async function handleVote(value: 1 | -1) {
    if (!auth.user) {
      alert('Авторизуйтесь, чтобы голосовать');
      return;
    }
    try {
      const res = await api.articles.vote(articleId, value);
      if (article) article.rating_score = res.rating_score;
    } catch (err: any) {
      alert(err.message);
    }
  }

  async function handleAddComment(e: SubmitEvent) {
    e.preventDefault();
    if (!newCommentText.trim()) return;

    isSendingComment = true;
    try {
      const comment = await api.articles.addComment(articleId, newCommentText.trim());
      if (!comment.author_username && auth.user) {
        comment.author_username = auth.user.username;
      }
      comments = [...comments, comment];
      newCommentText = '';
    } catch (err: any) {
      alert(err.message);
    } finally {
      isSendingComment = false;
    }
  }
</script>

<div class="max-w-4xl mx-auto px-4 py-10">
  <a href="/" class="inline-flex items-center gap-1.5 text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 mb-8 transition-colors">
    <ArrowLeft size={14} />
    {$t('article.back')}
  </a>

  {#if loading}
    <div class="py-24 text-center text-neutral-400 text-sm">Загрузка статьи...</div>
  {:else if errorMsg || !article}
    <div class="p-6 rounded-2xl bg-red-50 dark:bg-red-950/20 text-red-500 text-center">
      {errorMsg || 'Статья не найдена'}
    </div>
  {:else}
    <article class="rounded-3xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-8 md:p-12 shadow-sm">
      <div class="flex items-center justify-between pb-6 mb-6 border-b border-neutral-100 dark:border-neutral-800">
        <div class="flex items-center gap-4 text-xs text-neutral-500">
          <a href="/users/{article.author_id}" class="flex items-center gap-1.5 hover:text-blue-500 transition-colors font-medium">
            <User size={14} />
            {article.author_username || article.author_email}
          </a>
          <span class="flex items-center gap-1.5">
            <Calendar size={14} />
            {new Date(article.created_at).toLocaleDateString()}
          </span>
        </div>

        {#if isAuthor}
          <a
            href="/editor?id={article.id}"
            class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
          >
            <Edit3 size={13} />
            {$t('article.edit')}
          </a>
        {/if}
      </div>

      <h1 class="text-3xl md:text-5xl font-extrabold tracking-tight mb-4">
        {article.title}
      </h1>

      <!-- Теги -->
      {#if article.tags && article.tags.length > 0}
        <div class="flex flex-wrap gap-1.5 mb-8">
          {#each article.tags as tag}
            <span class="px-2 py-0.5 rounded-md bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 text-xs font-medium">
              #{tag}
            </span>
          {/each}
        </div>
      {/if}

      <!-- Контент с точными стилями редактора -->
      <div class="milkdown prose prose-neutral dark:prose-invert max-w-none">
        {@html parsedHtml}
      </div>

      <!-- Рейтинг статьи -->
      <div class="flex items-center gap-3 pt-8 mt-12 border-t border-neutral-100 dark:border-neutral-800">
        <span class="text-xs font-semibold text-neutral-400 uppercase tracking-wider mr-2">{$t('article.rating')}:</span>
        <button
          onclick={() => handleVote(1)}
          class="p-2 rounded-xl border border-neutral-200 dark:border-neutral-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 text-emerald-600 transition-colors"
          title="Нравится"
        >
          <ThumbsUp size={16} />
        </button>
        <span class="font-mono font-bold text-sm {(article.rating ?? 0) > 0 ? 'text-emerald-500' : (article.rating_score ?? 0) < 0 ? 'text-red-500' : 'text-neutral-500'}">
          {(article.rating ?? 0) > 0 ? `+${article.rating}` : (article.rating ?? 0)}
        </span>
        <button
          onclick={() => handleVote(-1)}
          class="p-2 rounded-xl border border-neutral-200 dark:border-neutral-800 hover:bg-red-50 dark:hover:bg-red-950/30 text-red-500 transition-colors"
          title="Не нравится"
        >
          <ThumbsDown size={16} />
        </button>
      </div>
    </article>

    <!-- Секция комментариев -->
    <section class="mt-8 rounded-3xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-8 shadow-sm">
      <div class="flex items-center gap-2 text-lg font-bold mb-6">
        <MessageSquare size={20} class="text-blue-500" />
        <span>{$t('article.comments')} ({comments.length})</span>
      </div>

      {#if auth.user}
        <form onsubmit={handleAddComment} class="mb-8">
          <textarea
            bind:value={newCommentText}
            rows="3"
            required
            placeholder={$t('article.writeComment')}
            class="w-full p-3.5 rounded-2xl border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/40 text-sm outline-none focus:ring-2 focus:ring-blue-500 resize-none mb-2"
          ></textarea>
          <div class="flex justify-end">
            <button
              type="submit"
              disabled={isSendingComment || !newCommentText.trim()}
              class="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium text-xs rounded-xl transition-colors shadow-sm"
            >
              <Send size={14} />
              <span>{$t('article.send')}</span>
            </button>
          </div>
        </form>
      {:else}
        <div class="p-4 rounded-2xl bg-neutral-50 dark:bg-neutral-800/50 text-center text-xs text-neutral-500 mb-6">
          <a href="/login" class="text-blue-500 font-semibold hover:underline">Войдите</a>, чтобы оставлять комментарии.
        </div>
      {/if}

      <div class="space-y-4">
        {#if comments.length === 0}
          <div class="text-center py-6 text-xs text-neutral-400">
            {$t('article.noComments')}
          </div>
        {:else}
          {#each comments as comment (comment.id)}
            <div class="p-4 rounded-2xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-100 dark:border-neutral-800">
              <div class="flex items-center justify-between text-xs text-neutral-400 mb-2">
                <span class="font-bold text-neutral-800 dark:text-neutral-200">
                  {comment.author_username}
                </span>
                <span>{new Date(comment.created_at).toLocaleDateString()}</span>
              </div>
              <p class="text-sm text-neutral-700 dark:text-neutral-300 whitespace-pre-wrap">
                {comment.content}
              </p>
            </div>
          {/each}
        {/if}
      </div>
    </section>
  {/if}
</div>