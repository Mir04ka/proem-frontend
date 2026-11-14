<script lang="ts">
  import type { Comment } from '#lib/api.js';
  import { auth } from '#lib/auth.svelte.js';
  import { Reply, Send, X } from '@lucide/svelte';
  import CommentItem from './CommentItem.svelte';

  interface Props {
    comment: Comment;
    depth?: number;
    onReply: (parentId: string, content: string) => Promise<void>;
  }

  let { comment, depth = 0, onReply }: Props = $props();

  let isReplying = $state(false);
  let replyText = $state('');
  let isSending = $state(false);

  function handleReplyKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      (e.currentTarget as HTMLTextAreaElement).form?.requestSubmit();
    }
  }

  async function submitReply(e: SubmitEvent) {
    e.preventDefault();
    if (!replyText.trim()) return;

    isSending = true;
    try {
      await onReply(comment.id, replyText.trim());
      replyText = '';
      isReplying = false;
    } finally {
      isSending = false;
    }
  }
</script>

<div class={depth > 0 ? 'ml-5 sm:ml-8 pl-4 border-l-2 border-neutral-200 dark:border-neutral-800' : ''}>
  <div class="p-4 rounded-2xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-100 dark:border-neutral-800">
    <div class="flex items-center justify-between text-xs text-neutral-400 mb-2">
      <a
        href="/u/{comment.author_username}"
        class="font-bold text-neutral-800 dark:text-neutral-200 hover:text-blue-500 transition-colors"
      >
        {comment.author_username}
      </a>
      <span>{new Date(comment.created_at).toLocaleDateString()}</span>
    </div>

    <p class="text-sm text-neutral-700 dark:text-neutral-300 whitespace-pre-wrap">
      {comment.content}
    </p>

    {#if auth.user}
      <div class="mt-2.5 flex justify-end">
        <button
          type="button"
          onclick={() => (isReplying = !isReplying)}
          class="inline-flex items-center gap-1 text-xs font-medium text-neutral-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
        >
          {#if isReplying}
            <X size={13} />
            <span>Отмена</span>
          {:else}
            <Reply size={13} />
            <span>Ответить</span>
          {/if}
        </button>
      </div>
    {/if}

    {#if isReplying}
      <form onsubmit={submitReply} class="mt-3 pt-3 border-t border-neutral-200/60 dark:border-neutral-700/60">
        <textarea
          bind:value={replyText}
          onkeydown={handleReplyKeydown}
          rows="2"
          required
          placeholder="Ответ для {comment.author_username}..."
          class="w-full p-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs outline-none focus:ring-2 focus:ring-blue-500 resize-none mb-2"
        ></textarea>
        <div class="flex justify-end">
          <button
            type="submit"
            disabled={isSending || !replyText.trim()}
            class="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-medium rounded-lg transition-colors"
          >
            <Send size={12} />
            <span>Отправить</span>
          </button>
        </div>
      </form>
    {/if}
  </div>

  {#if comment.replies && comment.replies.length > 0}
    <div class="mt-3 space-y-3">
      {#each comment.replies as reply (reply.id)}
        <CommentItem comment={reply} depth={Math.min(depth + 1, 5)} {onReply} />
      {/each}
    </div>
  {/if}
</div>