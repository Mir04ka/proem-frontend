<script lang="ts">
  import { t } from 'svelte-i18n';
  import { ChevronLeft, ChevronRight } from '@lucide/svelte';

  interface Props {
    currentPage: number;
    totalItems: number;
    pageSize: number;
    getPageHref: (page: number) => string;
  }

  let { currentPage, totalItems, pageSize, getPageHref }: Props = $props();

  const totalPages = $derived(Math.max(1, Math.ceil(totalItems / pageSize)));

  const pageNumbers = $derived.by(() => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pages: (number | '...')[] = [1];
    const start = currentPage <= 3 ? 2 : Math.max(2, currentPage - 1);
    const end = currentPage >= totalPages - 2 ? totalPages - 1 : Math.min(totalPages - 1, currentPage + 1);

    if (start > 2) pages.push('...');
    for (let i = start; i <= end; i++) pages.push(i);
    if (end < totalPages - 1) pages.push('...');
    pages.push(totalPages);
    return pages;
  });
</script>

{#if totalPages > 1}
  <nav class="mt-8 flex flex-wrap items-center justify-center gap-1.5" aria-label="Pagination">
    {#if currentPage > 1}
      <a
        href={getPageHref(currentPage - 1)}
        class="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
      >
        <ChevronLeft size={14} />
        <span class="hidden sm:inline">{$t('pagination.prev')}</span>
      </a>
    {:else}
      <span class="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-neutral-200/60 dark:border-neutral-800/60 text-xs font-semibold text-neutral-300 dark:text-neutral-700 cursor-not-allowed">
        <ChevronLeft size={14} />
        <span class="hidden sm:inline">{$t('pagination.prev')}</span>
      </span>
    {/if}

    {#each pageNumbers as p}
      {#if p === '...'}
        <span class="px-2 py-1 text-xs text-neutral-400 select-none">…</span>
      {:else if p === currentPage}
        <span
          aria-current="page"
          class="min-w-9 text-center px-3 py-2 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-bold"
        >
          {p}
        </span>
      {:else}
        <a
          href={getPageHref(p)}
          class="min-w-9 text-center px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
        >
          {p}
        </a>
      {/if}
    {/each}

    {#if currentPage < totalPages}
      <a
        href={getPageHref(currentPage + 1)}
        class="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
      >
        <span class="hidden sm:inline">{$t('pagination.next')}</span>
        <ChevronRight size={14} />
      </a>
    {:else}
      <span class="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-neutral-200/60 dark:border-neutral-800/60 text-xs font-semibold text-neutral-300 dark:text-neutral-700 cursor-not-allowed">
        <span class="hidden sm:inline">{$t('pagination.next')}</span>
        <ChevronRight size={14} />
      </span>
    {/if}
  </nav>
{/if}