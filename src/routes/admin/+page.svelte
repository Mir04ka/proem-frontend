<script lang="ts">
  import { Dialog } from 'bits-ui';
  import { t } from 'svelte-i18n';
  import { api, type Article } from '#lib/api.js';
  import { auth } from '#lib/auth.svelte.js';
  import ArticleCard from '#lib/components/ArticleCard.svelte';
  import { Check, XCircle, Ban, X } from '@lucide/svelte';

  let requests = $state<Article[]>([]);
  let loading = $state(true);
  let errorMsg = $state<string | null>(null);
  let busyId = $state<string | null>(null);

  let modalOpen = $state(false);
  let modalAction = $state<'reject' | 'unpublish'>('reject');
  let targetArticle = $state<Article | null>(null);
  let reason = $state('');

  const isAdmin = $derived(auth.user?.role === 'admin');

  async function loadRequests() {
    loading = true;
    errorMsg = null;
    try {
      requests = await api.admin.listRequests();
    } catch (e: any) {
      errorMsg = e.message;
    } finally {
      loading = false;
    }
  }

  $effect(() => {
    if (auth.isReady && isAdmin) {
      loadRequests();
    } else if (auth.isReady) {
      loading = false;
    }
  });

  async function handleApprove(article: Article) {
    busyId = article.id;
    try {
      await api.admin.approve(article.id);
      requests = requests.filter((a) => a.id !== article.id);
    } catch (err: any) {
      alert(err.message);
    } finally {
      busyId = null;
    }
  }

  function openActionDialog(article: Article, action: 'reject' | 'unpublish') {
    targetArticle = article;
    modalAction = action;
    reason = '';
    modalOpen = true;
  }

  async function submitActionDialog() {
    if (!targetArticle) return;
    const id = targetArticle.id;
    busyId = id;
    try {
      if (modalAction === 'reject') {
        await api.admin.reject(id, reason);
      } else {
        await api.admin.unpublish(id, reason);
      }
      requests = requests.filter((a) => a.id !== id);
      modalOpen = false;
    } catch (err: any) {
      alert(err.message);
    } finally {
      busyId = null;
    }
  }
</script>

<div class="max-w-4xl mx-auto px-4 py-12">
  {#if !auth.isReady}
    <div class="py-24 text-center text-sm text-neutral-400">{$t('common.loading')}</div>
  {:else if !isAdmin}
    <div class="max-w-md mx-auto my-16 p-8 rounded-3xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-center">
      <h1 class="text-xl font-bold mb-2">{$t('admin.forbiddenTitle')}</h1>
      <p class="text-xs text-neutral-500">{$t('admin.forbiddenDesc')}</p>
    </div>
  {:else}
    <div class="mb-8 text-center">
      <h1 class="text-4xl font-extrabold tracking-tight mb-3">{$t('admin.title')}</h1>
    </div>

    {#if loading}
      <div class="py-20 text-center text-neutral-400 text-sm">{$t('admin.loading')}</div>
    {:else if errorMsg}
      <div class="p-4 rounded-2xl bg-red-50 dark:bg-red-950/20 text-red-500 text-sm text-center">{errorMsg}</div>
    {:else if requests.length === 0}
      <div class="py-16 text-center border border-dashed border-neutral-200 dark:border-neutral-800 rounded-3xl text-sm text-neutral-400">
        {$t('admin.empty')}
      </div>
    {:else}
      <div class="space-y-4">
        {#each requests as article (article.id)}
          <ArticleCard {article}>
            {#snippet actions()}
              <div class="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={busyId === article.id}
                  onclick={() => openActionDialog(article, 'unpublish')}
                  class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-50"
                >
                  <Ban size={14} />
                  {$t('admin.unpublish')}
                </button>

                <button
                  type="button"
                  disabled={busyId === article.id}
                  onclick={() => openActionDialog(article, 'reject')}
                  class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 hover:bg-amber-100 dark:hover:bg-amber-950/50 disabled:opacity-50"
                >
                  <XCircle size={14} />
                  {$t('admin.reject')}
                </button>

                <button
                  type="button"
                  disabled={busyId === article.id}
                  onclick={() => handleApprove(article)}
                  class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50"
                >
                  <Check size={14} />
                  {$t('admin.approve')}
                </button>
              </div>
            {/snippet}
          </ArticleCard>
        {/each}
      </div>
    {/if}
  {/if}
</div>

<Dialog.Root bind:open={modalOpen}>
  <Dialog.Portal>
    <Dialog.Overlay class="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm" />
    <Dialog.Content class="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-md rounded-2xl bg-white dark:bg-neutral-900 p-6 shadow-2xl border border-neutral-200 dark:border-neutral-800">
      <div class="flex items-center justify-between pb-3 border-b border-neutral-100 dark:border-neutral-800 mb-4">
        <Dialog.Title class="text-lg font-bold text-neutral-900 dark:text-neutral-100">
          {modalAction === 'reject' ? $t('admin.rejectTitle') : $t('admin.unpublishTitle')}
        </Dialog.Title>
        <Dialog.Close class="p-1 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-500">
          <X size={18} />
        </Dialog.Close>
      </div>

      <Dialog.Description class="text-xs text-neutral-500 dark:text-neutral-400 mb-4">
        {modalAction === 'reject' ? $t('admin.rejectDesc') : $t('admin.unpublishDesc')}
      </Dialog.Description>

      <textarea
        bind:value={reason}
        rows="3"
        placeholder={$t('admin.reasonPlaceholder')}
        class="w-full p-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/50 text-sm outline-none focus:ring-2 focus:ring-blue-500 resize-none mb-5"
      ></textarea>

      <div class="flex items-center justify-end gap-2">
        <Dialog.Close class="px-4 py-2 rounded-xl text-sm font-medium text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800">
          {$t('common.cancel')}
        </Dialog.Close>
        <button
          type="button"
          onclick={submitActionDialog}
          disabled={busyId !== null}
          class="px-4 py-2 rounded-xl text-sm font-medium text-white {modalAction === 'reject' ? 'bg-amber-600 hover:bg-amber-700' : 'bg-red-600 hover:bg-red-700'} disabled:opacity-50"
        >
          {$t('common.confirm')}
        </button>
      </div>
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>