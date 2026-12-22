<script lang="ts">
  import { t } from 'svelte-i18n';
  import type { TocNode } from '#lib/markdown.js';
  import { ListTree } from '@lucide/svelte';

  interface Props {
    nodes: TocNode[];
    headingIds: string[];
  }

  let { nodes, headingIds }: Props = $props();
  let activeId = $state('');

  $effect(() => {
    const ids = headingIds;
    if (typeof window === 'undefined' || ids.length === 0) {
      activeId = '';
      return;
    }

    let rafId: number | null = null;

    const updateActive = () => {
      rafId = null;
      const threshold = 120;
      let current = ids[0];

      for (const id of ids) {
        const el = document.getElementById(id);
        if (!el) continue;
        const top = el.getBoundingClientRect().top;
        if (top <= threshold) {
          current = id;
        } else {
          break;
        }
      }

      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 20) {
        current = ids[ids.length - 1];
      }

      activeId = current;
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = requestAnimationFrame(updateActive);
      }
    };

    updateActive();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  });
</script>

{#snippet renderTree(items: TocNode[], depth: number)}
  <ul class={depth > 0 ? 'mt-1 ml-3 pl-2.5 border-l border-neutral-200 dark:border-neutral-800 space-y-1' : 'space-y-1.5'}>
    {#each items as item (item.id)}
      <li>
        <a
          href="#{item.id}"
          class="block py-0.5 text-xs leading-snug transition-colors break-words {activeId === item.id
            ? 'font-semibold text-blue-600 dark:text-blue-400'
            : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'}"
        >
          {item.text}
        </a>
        {#if item.children.length > 0}
          {@render renderTree(item.children, depth + 1)}
        {/if}
      </li>
    {/each}
  </ul>
{/snippet}

{#if nodes.length > 0}
  <div class="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 shadow-sm">
    <div class="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-neutral-400 mb-3">
      <ListTree size={14} />
      <span>{$t('article.toc')}</span>
    </div>
    {@render renderTree(nodes, 0)}
  </div>
{/if}