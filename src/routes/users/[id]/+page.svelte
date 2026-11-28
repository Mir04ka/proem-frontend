<script lang="ts">
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import { get } from 'svelte/store';
  import { t } from 'svelte-i18n';
  import { api } from '#lib/api.js';

  let errorMsg = $state<string | null>(null);
  const userId = $derived(page.params.id);

  $effect(() => {
    if (!userId) return;

    errorMsg = null;
    api.users
      .getProfile(userId)
      .then((profile) => {
        goto(`/u/${profile.username}`, { replaceState: true });
      })
      .catch((err: any) => {
        errorMsg = err.message || get(t)('user.notFound');
      });
  });
</script>

<div class="max-w-md mx-auto px-4 py-24 text-center">
  {#if errorMsg}
    <div class="p-6 rounded-2xl bg-red-50 dark:bg-red-950/20 text-red-500 text-sm">
      {errorMsg}
    </div>
  {:else}
    <div class="text-sm text-neutral-400">{$t('common.redirecting')}</div>
  {/if}
</div>