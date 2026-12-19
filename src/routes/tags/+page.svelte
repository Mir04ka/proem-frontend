<script lang="ts">
  import { page } from '$app/state';
  import { t } from 'svelte-i18n';
  import { api, type TagItem } from '#lib/api.js';
  import Pagination from '#lib/components/Pagination.svelte';
  import { Hash, FileText } from '@lucide/svelte';
	import { goto } from '$app/navigation';

  const PAGE_SIZE = 24;

  let tags = $state<TagItem[]>([]);
  let totalTags = $state(0);
  let loading = $state(true);
  let errorMsg = $state<string | null>(null);
  let latestRequestId = 0;

  // const showSystem = $derived(page.url.searchParams.get('show_system') !== 'false');

  const currentPage = $derived.by(() => {
    const raw = Number(page.url.searchParams.get('page') ?? '1');
    return Number.isFinite(raw) && raw >= 1 ? Math.floor(raw) : 1;
  });

  function buildTagsUrl(pageNum: number, sys: boolean): string {
    const params = new URLSearchParams();
    if (!sys) params.set('show_system', 'false');
    if (pageNum > 1) params.set('page', String(pageNum));
    const qs = params.toString();
    return qs ? `/tags?${qs}` : '/tags';
  }

  async function fetchTags(pageNum: number) {
    const reqId = ++latestRequestId;
    loading = true;
    errorMsg = null;
    try {
      const res = await api.tags.list(PAGE_SIZE, (pageNum - 1) * PAGE_SIZE);
      if (reqId === latestRequestId) {
        tags = res.items;
        totalTags = res.total;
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
    fetchTags(currentPage);
  });
</script>

<div class="max-w-5xl mx-auto px-4 py-12">
  <div class="mb-8 text-center">
    <h1 class="text-4xl font-extrabold tracking-tight mb-3">{$t('tags.title')}</h1>
  </div>

  <!-- <div class="mb-6 flex justify-end">
    <label class="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-neutral-600 dark:text-neutral-400 select-none">
      <input
        type="checkbox"
        checked={showSystem}
        onchange={() => goto(buildTagsUrl(1, !showSystem), { replaceState: true })}
        class="h-4 w-4 rounded border-neutral-300 text-blue-600 focus:ring-blue-500"
      />
      <span>{$t('tags.showSystem')}</span>
    </label>
  </div> -->

  {#if loading}
    <div class="py-20 text-center text-neutral-400 text-sm">{$t('tags.loading')}</div>
  {:else if errorMsg}
    <div class="p-4 rounded-2xl bg-red-50 dark:bg-red-950/20 text-red-500 text-sm text-center">
      {errorMsg}
    </div>
  {:else if tags.length === 0}
    <div class="py-16 text-center border border-dashed border-neutral-200 dark:border-neutral-800 rounded-3xl text-sm text-neutral-400">
      {$t('tags.empty')}
    </div>
  {:else}
    <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
      {#each tags as tag (tag.id)}
        <a
          href="/?tag={encodeURIComponent(tag.name)}"
          class="flex items-center justify-between gap-3 p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-neutral-400 dark:hover:border-neutral-700 transition-all group"
        >
          <div class="flex items-center gap-2 min-w-0">
            <span class="w-8 h-8 rounded-xl {tag.is_system ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400' : 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400'} flex items-center justify-center shrink-0">
              <Hash size={15} />
            </span>
            <span class="font-bold text-neutral-900 dark:text-neutral-100 truncate transition-colors">
              {tag.name}
            </span>
          </div>

          <span class="inline-flex items-center gap-1 text-xs font-medium text-neutral-400 shrink-0">
            <FileText size={13} />
            {tag.articles_count}
          </span>
        </a>
      {/each}
    </div>

    <Pagination
      {currentPage}
      totalItems={totalTags}
      pageSize={PAGE_SIZE}
      getPageHref={(p) => (p > 1 ? `/tags?page=${p}` : '/tags')}
    />
  {/if}
</div>