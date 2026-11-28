<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import { get } from 'svelte/store';
  import { t } from 'svelte-i18n';
  import { api } from '#lib/api.js';

  let status = $state<'loading' | 'success' | 'error'>('loading');
  let errorMessage = $state('');

  onMount(async () => {
    const token = page.url.searchParams.get('token');
    if (!token) {
      status = 'error';
      errorMessage = get(t)('verify.noToken');
      return;
    }

    try {
      await api.auth.verifyEmail(token);
      status = 'success';
    } catch (e: any) {
      status = 'error';
      errorMessage = e.message;
    }
  });
</script>

<div class="max-w-md mx-auto my-24 p-8 bg-white dark:bg-neutral-900 rounded-3xl border border-neutral-200 dark:border-neutral-800 text-center shadow-sm">
  {#if status === 'loading'}
    <div class="text-neutral-500">{$t('verify.loading')}</div>
  {:else if status === 'success'}
    <div class="w-12 h-12 bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4 text-xl">✓</div>
    <h2 class="text-xl font-bold mb-2">{$t('verify.successTitle')}</h2>
    <p class="text-sm text-neutral-500 mb-6">{$t('verify.successDesc')}</p>
    <a href="/" class="inline-block px-4 py-2 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 rounded-xl text-sm font-medium">{$t('verify.toHome')}</a>
  {:else}
    <div class="w-12 h-12 bg-red-100 dark:bg-red-950/40 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4 text-xl">✕</div>
    <h2 class="text-xl font-bold mb-2">{$t('verify.errorTitle')}</h2>
    <p class="text-sm text-red-500 mb-6">{errorMessage}</p>
    <a href="/" class="text-sm text-neutral-500 underline">{$t('verify.back')}</a>
  {/if}
</div>