<script lang="ts">
  import { Dialog } from 'bits-ui';
  import { api, type Article } from '#lib/api.js';
  import { auth } from '#lib/auth.svelte.js';
  import {
    ShieldCheck, Check, XCircle, Ban, ExternalLink, User, Calendar, X
  } from '@lucide/svelte';

  let requests = $state<Article[]>([]);
  let loading = $state(true);
  let errorMsg = $state<string | null>(null);
  let busyId = $state<string | null>(null);

  // Модальное окно для отказа или снятия с публикации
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
    <div class="py-24 text-center text-sm text-neutral-400">Загрузка...</div>
  {:else if !isAdmin}
    <div class="max-w-md mx-auto my-16 p-8 rounded-3xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-center">
      <h1 class="text-xl font-bold mb-2">Доступ запрещён</h1>
      <p class="text-xs text-neutral-500">Эта страница доступна только администраторам.</p>
    </div>
  {:else}
    <div class="flex items-center justify-between mb-8">
      <div class="flex items-center gap-3">
        <div class="w-10 h-10 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center">
          <ShieldCheck size={20} />
        </div>
        <div>
          <h1 class="text-2xl font-extrabold tracking-tight">Заявки на публикацию</h1>
          <p class="text-xs text-neutral-500">Статьи, ожидающие одобрения для показа в общей ленте</p>
        </div>
      </div>

      <button
        type="button"
        onclick={loadRequests}
        class="px-3.5 py-1.5 rounded-xl border border-neutral-200 dark:border-neutral-800 text-xs font-semibold hover:bg-neutral-100 dark:hover:bg-neutral-800"
      >
        Обновить
      </button>
    </div>

    {#if loading}
      <div class="py-20 text-center text-neutral-400 text-sm">Загрузка заявок...</div>
    {:else if errorMsg}
      <div class="p-4 rounded-2xl bg-red-50 dark:bg-red-950/20 text-red-500 text-sm text-center">{errorMsg}</div>
    {:else if requests.length === 0}
      <div class="py-16 text-center border border-dashed border-neutral-200 dark:border-neutral-800 rounded-3xl text-sm text-neutral-400">
        Очередь модерации пуста.
      </div>
    {:else}
      <div class="space-y-4">
        {#each requests as article (article.id)}
          <div class="p-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm">
            <div class="flex flex-wrap items-start justify-between gap-4 mb-3">
              <div>
                <a
                  href="/a/{article.id}"
                  class="text-lg font-bold hover:text-blue-600 dark:hover:text-blue-400 inline-flex items-center gap-1.5"
                >
                  <span>{article.title}</span>
                  <ExternalLink size={14} class="text-neutral-400" />
                </a>
                <div class="flex items-center gap-3 text-xs text-neutral-400 mt-1">
                  <a href="/u/{article.author_username}" class="inline-flex items-center gap-1 hover:text-blue-500">
                    <User size={12} />
                    @{article.author_username}
                  </a>
                  <span class="inline-flex items-center gap-1">
                    <Calendar size={12} />
                    {new Date(article.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>

            {#if article.preview}
              <p class="text-sm text-neutral-600 dark:text-neutral-400 mb-4 line-clamp-3">
                {article.preview}
              </p>
            {/if}

            {#if article.tags && article.tags.length > 0}
              <div class="flex flex-wrap gap-1.5 mb-4">
                {#each article.tags as tag}
                  <span class="px-2 py-0.5 rounded-md bg-neutral-100 dark:bg-neutral-800 text-neutral-500 text-xs">
                    #{tag}
                  </span>
                {/each}
              </div>
            {/if}

            <div class="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-neutral-100 dark:border-neutral-800">
              <button
                type="button"
                disabled={busyId === article.id}
                onclick={() => openActionDialog(article, 'unpublish')}
                class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-50"
              >
                <Ban size={14} />
                Снять с публикации
              </button>

              <button
                type="button"
                disabled={busyId === article.id}
                onclick={() => openActionDialog(article, 'reject')}
                class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 hover:bg-amber-100 dark:hover:bg-amber-950/50 disabled:opacity-50"
              >
                <XCircle size={14} />
                Отклонить
              </button>

              <button
                type="button"
                disabled={busyId === article.id}
                onclick={() => handleApprove(article)}
                class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50"
              >
                <Check size={14} />
                Одобрить
              </button>
            </div>
          </div>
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
          {modalAction === 'reject' ? 'Отклонить заявку' : 'Снять статью с публикации'}
        </Dialog.Title>
        <Dialog.Close class="p-1 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-500">
          <X size={18} />
        </Dialog.Close>
      </div>

      <Dialog.Description class="text-xs text-neutral-500 dark:text-neutral-400 mb-4">
        {#if modalAction === 'reject'}
          Статья не попадёт в общую ленту, но останется доступна по прямой ссылке.
        {:else}
          Статья будет полностью скрыта и станет недоступна даже по прямой ссылке.
        {/if}
      </Dialog.Description>

      <textarea
        bind:value={reason}
        rows="3"
        placeholder="Укажите причину (необязательно)"
        class="w-full p-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/50 text-sm outline-none focus:ring-2 focus:ring-blue-500 resize-none mb-5"
      ></textarea>

      <div class="flex items-center justify-end gap-2">
        <Dialog.Close class="px-4 py-2 rounded-xl text-sm font-medium text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800">
          Отмена
        </Dialog.Close>
        <button
          type="button"
          onclick={submitActionDialog}
          disabled={busyId !== null}
          class="px-4 py-2 rounded-xl text-sm font-medium text-white {modalAction === 'reject' ? 'bg-amber-600 hover:bg-amber-700' : 'bg-red-600 hover:bg-red-700'} disabled:opacity-50"
        >
          Подтвердить
        </button>
      </div>
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>