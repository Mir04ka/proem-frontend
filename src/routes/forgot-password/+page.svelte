<script lang="ts">
  import { page } from '$app/state';
  import { t } from 'svelte-i18n';
  import { api } from '#lib/api.js';

  let email = $state('');
  let loading = $state(false);
  let sent = $state(false);
  let errorMsg = $state<string | null>(null);

  $effect(() => {
    const initial = page.url.searchParams.get('email');
    if (initial && !email) {
      email = initial;
    }
  });

  async function handleSubmit(e: SubmitEvent) {
    e.preventDefault();
    errorMsg = null;
    loading = true;
    try {
      await api.auth.forgotPassword(email.trim());
      sent = true;
    } catch (err: any) {
      errorMsg = err.message;
    } finally {
      loading = false;
    }
  }
</script>

<div class="max-w-md mx-auto my-16 px-4">
  <div class="rounded-3xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-8 shadow-sm">
    <h1 class="text-2xl font-bold tracking-tight mb-2">{$t('auth.forgotTitle')}</h1>
    <p class="text-xs text-neutral-500 mb-6">{$t('auth.forgotDesc')}</p>

    {#if sent}
      <div class="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-400 text-sm mb-4">
        {$t('auth.resetEmailSent')}
      </div>
      <a
        href="/login"
        class="inline-block text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
      >
        {$t('auth.backToLogin')}
      </a>
    {:else}
      {#if errorMsg}
        <div class="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 text-xs">
          {errorMsg}
        </div>
      {/if}

      <form onsubmit={handleSubmit} class="space-y-4">
        <div>
          <label for="forgot-email" class="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
            {$t('auth.email')}
          </label>
          <input
            id="forgot-email"
            type="email"
            autocomplete="email"
            bind:value={email}
            required
            placeholder="name@example.com"
            class="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/50 text-sm outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          class="w-full py-2.5 px-4 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 font-medium text-sm hover:opacity-90 disabled:opacity-50 transition-opacity"
        >
          {loading ? $t('auth.sending') : $t('auth.sendResetLink')}
        </button>

        <div class="text-center pt-1">
          <a href="/login" class="text-xs text-neutral-500 hover:underline">
            {$t('auth.backToLogin')}
          </a>
        </div>
      </form>
    {/if}
  </div>
</div>