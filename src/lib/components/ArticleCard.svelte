<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { Article } from '#lib/api.js';
  import { t } from 'svelte-i18n';
  import { Calendar, User, Eye, MessageSquare, Star, Link2, Clock, AlertTriangle } from '@lucide/svelte';

  interface Props {
    article: Article;
    activeTags?: string[];
    getTagHref?: (tag: string) => string;
    showStatus?: boolean;
    showAuthor?: boolean;
    actions?: Snippet;
  }

  let {
    article,
    activeTags = [],
    getTagHref = (tag: string) => `/?tag=${encodeURIComponent(tag)}`,
    showStatus = false,
    showAuthor = true,
    actions
  }: Props = $props();

  const authorHref = $derived(
    article.author_username ? `/u/${article.author_username}` : `/users/${article.author_id}`
  );

  function isTagActive(tag: string): boolean {
    const lower = tag.toLowerCase();
    return activeTags.some((item) => item.toLowerCase() === lower);
  }
</script>

<article class="relative p-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-neutral-400 dark:hover:border-neutral-700 transition-all group">
  {#if showStatus}
    <div class="mb-2.5 flex flex-wrap gap-1.5">
      {#if article.moderation_status === 'pending'}
        <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 text-[11px] font-medium">
          <Clock size={12} />
          {$t('status.pendingShort')}
        </span>
      {:else if article.moderation_status === 'rejected'}
        <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 text-[11px] font-medium">
          <AlertTriangle size={12} />
          {$t('status.rejectedShort')}
        </span>
      {:else if article.visibility === 'unlisted'}
        <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 text-[11px] font-medium">
          <Link2 size={12} />
          {$t('status.unlisted')}
        </span>
      {:else}
        <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-[11px] font-medium">
          {$t('status.public')}
        </span>
      {/if}
    </div>
  {/if}

  <h2 class="text-xl font-bold tracking-tight mb-2">
    <a
      href="/a/{article.id}"
      class="after:absolute after:inset-0 focus:outline-none transition-colors"
    >
      {article.title}
    </a>
  </h2>

  {#if article.preview}
    <p class="text-neutral-600 dark:text-neutral-400 text-sm line-clamp-2 mb-4">
      {article.preview}
    </p>
  {/if}

  {#if (article.tags && article.tags.length > 0)}
    <div class="relative z-10 flex flex-wrap gap-1.5 mb-4">
      {#each article.tags as tag}
        <a
          href={getTagHref(tag)}
          class="px-2 py-0.5 rounded-md text-xs font-medium transition-colors {isTagActive(tag)
            ? 'bg-blue-600 text-white'
            : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 hover:text-blue-600 dark:hover:text-blue-400'}"
        >
          #{tag}
        </a>
      {/each}
    </div>
  {/if}

  <div class="flex flex-wrap items-center justify-between gap-3 text-xs text-neutral-400 pt-3 border-t border-neutral-100 dark:border-neutral-800">
    <div class="flex flex-wrap items-center gap-4">
      {#if showAuthor && (article.author_username || article.author_email)}
        <a
          href={authorHref}
          class="relative z-10 flex items-center gap-1 font-medium hover:text-blue-500 transition-colors"
        >
          <User size={16} />
          {article.author_username || article.author_email}
        </a>
      {/if}
      <span class="flex items-center gap-1">
        <Calendar size={16} />
        {new Date(article.created_at).toLocaleDateString()}
      </span>
      <span class="flex items-center gap-1" title={$t('article.views')}>
        <Eye size={16} />
        {article.views_count ?? 0}
      </span>
      <span class="flex items-center gap-1" title={$t('article.comments')}>
        <MessageSquare size={16} />
        {article.comments_count ?? 0}
      </span>
      <span class="flex items-center gap-1" title={$t('article.rating')}>
        <Star size={16} />
        {article.rating}
      </span>
    </div>
    
    <div class="flex flex-wrap items-center gap-4">
      {#each article.system_tags as tag}
        {tag}
      {/each}
    </div>
  </div>

  {#if actions}
    <div class="relative z-10 mt-4 pt-3 border-t border-neutral-100 dark:border-neutral-800">
      {@render actions()}
    </div>
  {/if}
</article>