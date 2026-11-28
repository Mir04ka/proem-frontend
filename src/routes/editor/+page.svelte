<script lang="ts">
  import Editor from '#lib/components/editor/Editor.svelte';
  import { auth } from '#lib/auth.svelte.js';
  import { t } from 'svelte-i18n';
  import { LogIn } from '@lucide/svelte';
</script>

{#if !auth.isReady}
  <div class="flex h-96 items-center justify-center text-sm text-neutral-400">
    {$t('common.loading')}
  </div>
{:else if !auth.user}
  <div class="max-w-md mx-auto my-24 p-8 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl text-center shadow-sm">
    <div class="w-12 h-12 bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 rounded-full flex items-center justify-center mx-auto mb-4">
      <LogIn size={20} />
    </div>
    <h2 class="text-xl font-bold mb-2">{$t('auth.authRequiredTitle')}</h2>
    <p class="text-sm text-neutral-500 mb-6">{$t('auth.authRequiredDesc')}</p>
    <a
      href="/login"
      class="inline-block px-5 py-2.5 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 rounded-xl text-sm font-medium hover:opacity-90"
    >
      {$t('auth.loginBtn')}
    </a>
  </div>
{:else}
  <Editor />
{/if}