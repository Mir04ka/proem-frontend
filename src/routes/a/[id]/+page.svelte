<script lang="ts">
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import { get } from 'svelte/store';
  import { Dialog } from 'bits-ui';
  import { api, type Article, type Comment } from '#lib/api.js';
  import { auth } from '#lib/auth.svelte.js';
  import { renderMarkdownWithToc, type TocNode } from '#lib/markdown.js';
  import CommentItem from '#lib/components/CommentItem.svelte';
  import TableOfContents from '#lib/components/TableOfContents.svelte';
  import { t } from 'svelte-i18n';
  import {
    Calendar, User, Edit3, Send, Link2, Clock, AlertTriangle, ShieldAlert, X, Eye,
    ArrowBigUp, ArrowBigDown, Share2, Check, Globe, ListTree
  } from '@lucide/svelte';

  let article = $state<Article | null>(null);
  let comments = $state<Comment[]>([]);
  let newCommentText = $state('');
  let loading = $state(true);
  let errorMsg = $state<string | null>(null);
  let isSendingComment = $state(false);
  let shareCopied = $state(false);
  let shareTimer: ReturnType<typeof setTimeout> | null = null;

  let isUnpublishOpen = $state(false);
  let unpublishReason = $state('');
  let isUnpublishing = $state(false);

  const articleId = $derived(page.params.id);

  async function loadArticle(id: string) {
    loading = true;
    errorMsg = null;
    try {
      const [art, coms] = await Promise.all([
        api.articles.getById(id),
        api.articles.getComments(id).catch(() => [])
      ]);
      article = art;
      comments = coms;
    } catch (e: any) {
      errorMsg = e.message;
    } finally {
      loading = false;
    }
  }

  $effect(() => {
    const _userId = auth.user?.id;
    if (articleId) {
      loadArticle(articleId);
    }
  });

  const isAuthor = $derived(
    Boolean(auth.user && article && auth.user.id === article.author_id)
  );
  const isAdmin = $derived(auth.user?.role === 'admin');

  const rendered = $derived(
    article
      ? renderMarkdownWithToc(article.content, $t('article.anchorLink'))
      : { html: '', toc: [], headingIds: [] }
  );
  const parsedHtml = $derived(rendered.html);

  function countComments(list: Comment[]): number {
    return list.reduce((acc, item) => acc + 1 + countComments(item.replies ?? []), 0);
  }
  const totalCommentsCount = $derived(countComments(comments));

  function appendReply(list: Comment[], parentId: string, newReply: Comment): Comment[] {
    return list.map((c) => {
      if (c.id === parentId) {
        return { ...c, replies: [...(c.replies ?? []), newReply] };
      }
      if (c.replies && c.replies.length > 0) {
        return { ...c, replies: appendReply(c.replies, parentId, newReply) };
      }
      return c;
    });
  }

  function handleCommentKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      (e.currentTarget as HTMLTextAreaElement).form?.requestSubmit();
    }
  }

  async function copyToClipboard(text: string): Promise<boolean> {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // Fallback below
      }
    }

    if (typeof document === 'undefined') return false;
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } finally {
      document.body.removeChild(textarea);
    }
    return ok;
  }

  async function share() {
    const url = typeof window !== 'undefined' ? window.location.href : page.url.href;
    const shareData: ShareData = {
      title: article?.title,
      url
    };

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        if (!navigator.canShare || navigator.canShare(shareData)) {
          await navigator.share(shareData);
          return;
        }
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
      }
    }

    const copied = await copyToClipboard(url);
    if (copied) {
      shareCopied = true;
      if (shareTimer) clearTimeout(shareTimer);
      shareTimer = setTimeout(() => {
        shareCopied = false;
      }, 2000);
    }
  }

  async function handleVote(value: 1 | -1) {
    if (!auth.user) {
      alert(get(t)('article.loginToVote'));
      return;
    }
    try {
      const res = await api.articles.vote(articleId!, value);
      if (article) {
        article = {
          ...article,
          rating: res.rating_score,
          user_vote: res.user_vote ?? (article.user_vote === value ? 0 : value)
        };
      }
    } catch (err: any) {
      alert(err.message);
    }
  }

  async function handleAddComment(e: SubmitEvent) {
    e.preventDefault();
    if (!newCommentText.trim()) return;

    isSendingComment = true;
    try {
      const comment = await api.articles.addComment(articleId!, newCommentText.trim());
      if (!comment.author_username && auth.user) {
        comment.author_username = auth.user.username;
      }
      comment.replies = [];
      comments = [...comments, comment];
      newCommentText = '';
    } catch (err: any) {
      alert(err.message);
    } finally {
      isSendingComment = false;
    }
  }

  async function handleReplyComment(parentId: string, content: string) {
    try {
      const reply = await api.articles.addComment(articleId!, content, parentId);
      if (!reply.author_username && auth.user) {
        reply.author_username = auth.user.username;
      }
      reply.replies = [];
      comments = appendReply(comments, parentId, reply);
    } catch (err: any) {
      alert(err.message);
      throw err;
    }
  }

  async function handleUnpublish() {
    if (!article) return;
    isUnpublishing = true;
    try {
      await api.admin.unpublish(article.id, unpublishReason);
      isUnpublishOpen = false;
      goto('/');
    } catch (err: any) {
      alert(err.message);
    } finally {
      isUnpublishing = false;
    }
  }

  let contentContainer = $state<HTMLDivElement>();

  $effect(() => {
    const _html = parsedHtml;
    const container = contentContainer;
    if (!container) return;

    const copyLabel = get(t)('article.copyCode');

    const copySvg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>';
    const checkSvg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';

    const preList = container.querySelectorAll('pre');
    preList.forEach((pre) => {
      const existingBtn = pre.parentElement?.querySelector<HTMLButtonElement>(':scope > .code-copy-btn');
      if (existingBtn) {
        existingBtn.title = copyLabel;
        existingBtn.setAttribute('aria-label', copyLabel);
        return;
      }

      const wrapper = document.createElement('div');
      wrapper.className = 'code-block-wrapper relative group my-5';

      pre.parentNode?.insertBefore(wrapper, pre);
      wrapper.appendChild(pre);
      pre.classList.add('!my-0');

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.title = copyLabel;
      btn.setAttribute('aria-label', copyLabel);
      btn.className =
        'code-copy-btn absolute top-2.5 right-2.5 z-10 inline-flex items-center gap-1.5 rounded-lg border border-neutral-200/80 dark:border-neutral-700/80 bg-white/90 dark:bg-neutral-800/90 px-2.5 py-1.5 text-xs font-medium text-neutral-600 dark:text-neutral-300 shadow-sm backdrop-blur-sm transition-all hover:bg-neutral-100 dark:hover:bg-neutral-700 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 cursor-pointer';
      btn.innerHTML = copySvg;

      let timer: ReturnType<typeof setTimeout> | null = null;
      btn.addEventListener('click', async () => {
        const codeEl = pre.querySelector('code');
        const text = codeEl?.textContent ?? pre.textContent ?? '';
        const ok = await copyToClipboard(text);
        if (!ok) return;

        btn.innerHTML = `${checkSvg}`;
        btn.classList.add('!opacity-100', 'text-emerald-600', 'dark:text-emerald-400');

        if (timer) clearTimeout(timer);
        timer = setTimeout(() => {
          btn.innerHTML = copySvg;
          btn.classList.remove('!opacity-100', 'text-emerald-600', 'dark:text-emerald-400');
        }, 500);
      });

      wrapper.appendChild(btn);
    });
  });
</script>

<div class="w-full px-0 py-0 sm:py-4">
  {#if loading}
    <div class="py-24 text-center text-neutral-400 text-sm">{$t('article.loading')}</div>
  {:else if errorMsg || !article}
    <div class="max-w-5xl mx-auto m-4 sm:my-0 p-6 rounded-2xl bg-red-50 dark:bg-red-950/20 text-red-500 text-center">
      {errorMsg || $t('article.notFound')}
    </div>
  {:else}
    <div class="relative max-w-5xl mx-auto sm:px-4">
      <div class="w-full">
        <article class="rounded-none sm:rounded-3xl border-x-0 border-y sm:border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-3.5 py-5 sm:p-8 shadow-sm">
          <div class="flex flex-wrap items-center justify-between gap-3 pb-3 mb-3 border-b border-neutral-100 dark:border-neutral-800">
            <div class="flex flex-wrap items-center gap-4 text-xs text-neutral-500">
              <a
                href={article.author_username ? `/u/${article.author_username}` : `/users/${article.author_id}`}
                class="flex items-center gap-1.5 hover:text-blue-500 transition-colors font-medium"
              >
                <User size={14} />
                {article.author_username || article.author_email}
              </a>
              <span class="flex items-center gap-1.5">
                <Calendar size={14} />
                {new Date(article.created_at).toLocaleDateString()}
              </span>
              <span class="flex items-center gap-1.5" title={$t('article.views')}>
                <Eye size={14} />
                {article.views_count ?? 0}
              </span>

              {#if article.moderation_status === 'pending'}
                <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 font-medium">
                  <Clock size={12} />
                  {$t('status.pending')}
                </span>
              {:else if article.moderation_status === 'rejected'}
                <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 font-medium">
                  <AlertTriangle size={12} />
                  {$t('status.rejected')}
                </span>
              {:else if article.visibility === 'unlisted'}
                <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 font-medium">
                  <Link2 size={12} />
                  {$t('status.unlistedAccess')}
                </span>
              {/if}
            </div>

            <div class="flex items-center gap-2">
              {#if isAuthor}
                <a
                  href="/editor?id={article.id}"
                  class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
                >
                  <Edit3 size={13} />
                  {$t('article.edit')}
                </a>
              {/if}

              {#if isAdmin}
                <button
                  type="button"
                  onclick={() => (isUnpublishOpen = true)}
                  class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-50 dark:bg-red-950/40 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-950/70 transition-colors"
                >
                  <ShieldAlert size={13} />
                  {$t('admin.unpublish')}
                </button>
              {/if}
            </div>
          </div>

          {#if article.moderation_status === 'rejected' && article.moderation_reason}
            <div class="mb-6 p-3.5 rounded-2xl bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/50 text-xs text-red-600 dark:text-red-400">
              <span class="font-bold">{$t('article.rejectionReason')}</span> {article.moderation_reason}
            </div>
          {/if}

          <h1 class="text-3xl md:text-5xl font-extrabold tracking-tight mb-4 break-words">
            {article.title}
          </h1>

          {#if (article.tags && article.tags.length > 0)}
            <div class="flex flex-wrap gap-1.5 mb-6 sm:mb-8">
              {#each article.tags ?? [] as tag}
                <a
                  href="/?tag={encodeURIComponent(tag)}"
                  class="px-2.5 py-1 rounded-md bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 hover:text-blue-600 dark:hover:text-blue-400 text-xs font-medium transition-colors"
                >
                  #{tag}
                </a>
              {/each}
            </div>
          {/if}

          {#if rendered.toc.length > 0}
            <details class="2xl:hidden mb-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-800/40 p-3.5">
              <summary class="flex cursor-pointer items-center gap-2 text-xs font-bold uppercase tracking-wider text-neutral-500 select-none">
                <ListTree size={14} />
                <span>{$t('article.toc')}</span>
              </summary>
              <nav class="mt-3 pt-2.5 border-t border-neutral-200/70 dark:border-neutral-700/60">
                {#snippet mobileToc(items: TocNode[], depth: number)}
                  <ul class={depth > 0 ? 'mt-1 ml-3 pl-2.5 border-l border-neutral-200 dark:border-neutral-700 space-y-1' : 'space-y-1.5'}>
                    {#each items as item (item.id)}
                      <li>
                        <a
                          href="#{item.id}"
                          class="block py-0.5 text-xs text-neutral-600 dark:text-neutral-300 hover:text-blue-600 dark:hover:text-blue-400 break-words"
                        >
                          {item.text}
                        </a>
                        {#if item.children.length > 0}
                          {@render mobileToc(item.children, depth + 1)}
                        {/if}
                      </li>
                    {/each}
                  </ul>
                {/snippet}
                {@render mobileToc(rendered.toc, 0)}
              </nav>
            </details>
          {/if}

          <div bind:this={contentContainer} class="milkdown prose prose-neutral dark:prose-invert max-w-none">
            {@html parsedHtml}
          </div>

          <div class="flex items-center gap-3 pt-4 mt-8 border-t border-neutral-100 dark:border-neutral-800">
            <button
              type="button"
              onclick={() => handleVote(1)}
              aria-pressed={article.user_vote === 1}
              class="p-2 rounded-xl border transition-colors {article.user_vote === 1
                ? 'border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                : 'border-neutral-200 dark:border-neutral-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 text-emerald-600'}"
              title={$t('article.like')}
            >
              <ArrowBigUp
                size={18}
                fill={article.user_vote === 1 ? 'currentColor' : 'none'}
              />
            </button>

            <span class="font-mono font-bold text-sm {article.rating > 0 ? 'text-emerald-500' : article.rating < 0 ? 'text-red-500' : 'text-neutral-500'}">
              {article.rating > 0 ? `+${article.rating}` : article.rating}
            </span>

            <button
              type="button"
              onclick={() => handleVote(-1)}
              aria-pressed={article.user_vote === -1}
              class="p-2 rounded-xl border transition-colors {article.user_vote === -1
                ? 'border-red-500 bg-red-500/15 text-red-600 dark:text-red-400'
                : 'border-neutral-200 dark:border-neutral-800 hover:bg-red-50 dark:hover:bg-red-950/30 text-red-500'}"
              title={$t('article.dislike')}
            >
              <ArrowBigDown
                size={18}
                fill={article.user_vote === -1 ? 'currentColor' : 'none'}
              />
            </button>

            <button
              type="button"
              onclick={share}
              class="ml-auto inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
              title={$t('article.share')}
            >
              {#if shareCopied}
                <Check size={16} class="text-emerald-600 dark:text-emerald-400" />
                <span class="text-emerald-600 dark:text-emerald-400">{$t('article.linkCopied')}</span>
              {:else}
                <Share2 size={16} />
                <span>{$t('article.share')}</span>
              {/if}
            </button>
          </div>
        </article>

        <section class="mt-4 sm:mt-8 rounded-none sm:rounded-3xl border-x-0 border-y sm:border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-3.5 py-5 sm:p-8 shadow-sm">
          <div class="flex items-center gap-2 text-lg font-bold mb-6">
            <span>{$t('article.comments')} ({totalCommentsCount})</span>
          </div>

          {#if auth.user}
            <form onsubmit={handleAddComment} class="mb-8">
              <div class="flex items-center justify-between">
                <textarea
                  bind:value={newCommentText}
                  onkeydown={handleCommentKeydown}
                  rows="3"
                  required
                  placeholder={$t('article.writeComment')}
                  class="w-full min-h-16 max-h-40 mr-2 p-3.5 rounded-2xl border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/40 text-sm outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                ></textarea>
                <button
                  type="submit"
                  disabled={isSendingComment || !newCommentText.trim()}
                  title={$t('article.send')}
                  class="inline-flex w-12 h-10 mt-auto items-center justify-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium text-xs rounded-xl transition-colors shadow-sm"
                >
                  <Send size={14} />
                </button>
              </div>
            </form>
          {:else}
            <div class="p-4 rounded-2xl bg-neutral-50 dark:bg-neutral-800/50 text-center text-xs text-neutral-500 mb-6">
              <a href="/login" class="text-blue-500 font-semibold hover:underline">{$t('article.loginLink')}</a>{$t('article.loginToComment')}
            </div>
          {/if}

          <div class="space-y-4">
            {#if comments.length === 0}
              <div class="text-center py-6 text-xs text-neutral-400">
                {$t('article.noComments')}
              </div>
            {:else}
              {#each comments as comment (comment.id)}
                <CommentItem {comment} onReply={handleReplyComment} />
              {/each}
            {/if}
          </div>
        </section>
      </div>

      {#if rendered.toc.length > 0}
        <aside class="hidden 2xl:block absolute top-0 left-full ml-4 w-56 h-full">
          <div class="sticky top-20 max-h-[calc(100vh-7rem)] overflow-y-auto">
            <TableOfContents nodes={rendered.toc} headingIds={rendered.headingIds} />
          </div>
        </aside>
      {/if}
    </div>
  {/if}
</div>

<Dialog.Root bind:open={isUnpublishOpen}>
  <Dialog.Portal>
    <Dialog.Overlay class="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm" />
    <Dialog.Content class="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white dark:bg-neutral-900 p-6 shadow-2xl border border-neutral-200 dark:border-neutral-800">
      <div class="flex items-center justify-between pb-3 border-b border-neutral-100 dark:border-neutral-800 mb-4">
        <Dialog.Title class="text-lg font-bold text-red-600 dark:text-red-400 flex items-center gap-2">
          <ShieldAlert size={18} />
          {$t('admin.unpublishTitle')}
        </Dialog.Title>
        <Dialog.Close class="p-1 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-500">
          <X size={18} />
        </Dialog.Close>
      </div>

      <Dialog.Description class="text-xs text-neutral-500 dark:text-neutral-400 mb-4">
        {$t('admin.unpublishDesc')}
      </Dialog.Description>

      <textarea
        bind:value={unpublishReason}
        rows="3"
        placeholder={$t('admin.reasonPlaceholder')}
        class="w-full p-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/50 text-sm outline-none focus:ring-2 focus:ring-red-500 resize-none mb-5"
      ></textarea>

      <div class="flex items-center justify-end gap-2">
        <Dialog.Close class="px-4 py-2 rounded-xl text-sm font-medium text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800">
          {$t('common.cancel')}
        </Dialog.Close>
        <button
          type="button"
          onclick={handleUnpublish}
          disabled={isUnpublishing}
          class="px-4 py-2 rounded-xl text-sm font-medium bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white"
        >
          {isUnpublishing ? $t('admin.unpublishing') : $t('admin.unpublish')}
        </button>
      </div>
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>