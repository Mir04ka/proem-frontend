<script lang="ts">
  import { page } from '$app/state';
  import { get } from 'svelte/store';
  import { t } from 'svelte-i18n';
  import { api } from '#lib/api.js';
  import PasswordInput from '#lib/components/PasswordInput.svelte';

  const token = $derived(page.url.searchParams.get('token') ?? '');

  let newPassword = $state('');
  let confirmPassword = $state('');
  let loading = $state(false);
  let success = $state(false);
  let errorMsg = $state<string | null>(null);

  async function handleSubmit(e: SubmitEvent) {
    e.preventDefault();
    errorMsg = null;

    if (!token) {
      errorMsg = get(t)('auth.resetInvalidLink');
      return;
    }
    if (newPassword !== confirmPassword) {
      errorMsg = get(t)('auth.passwordsDoNotMatch');
      return;
    }

    loading = true;
    try {
      await api.auth.resetPassword(token, newPassword);
      success = true;
    } catch (err: any) {
      errorMsg = err.message;
    } finally {
      loading = false;
    }
  }
</script>

<div class="max-w-md mx-auto my-16 px-4">
  <div class="rounded-3xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-8 shadow-sm">
    <h1 class="text-2xl font-bold tracking-tight mb-6">{$t('auth.resetTitle')}</h1>

    {#if !token}
      <div class="p-4 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 text-sm mb-4">
        {$t('auth.resetInvalidLink')}
      </div>
      <a href="/login" class="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline">
        {$t('auth.backToLogin')}
      </a>
    {:else if success}
      <div class="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-400 text-sm mb-4">
        {$t('auth.resetSuccess')}
      </div>
      <a
        href="/login"
        class="inline-block px-4 py-2 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-sm font-medium"
      >
        {$t('auth.goToLogin')}
      </a>
    {:else}
      {#if errorMsg}
        <div class="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 text-xs">
          {errorMsg}
        </div>
      {/if}

      <form onsubmit={handleSubmit} class="space-y-4">
        <div>
          <label for="reset-new-pass" class="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
            {$t('auth.passwordMin')}
          </label>
          <PasswordInput
            id="reset-new-pass"
            autocomplete="new-password"
            bind:value={newPassword}
            required
            minlength={8}
          />
        </div>

        <div>
          <label for="reset-confirm-pass" class="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
            {$t('auth.confirmPassword')}
          </label>
          <PasswordInput
            id="reset-confirm-pass"
            autocomplete="new-password"
            bind:value={confirmPassword}
            required
            minlength={8}
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          class="w-full py-2.5 px-4 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 font-medium text-sm hover:opacity-90 disabled:opacity-50 transition-opacity"
        >
          {loading ? $t('auth.resetting') : $t('auth.resetBtn')}
        </button>
      </form>
    {/if}
  </div>
</div>