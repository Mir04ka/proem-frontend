<script lang="ts">
  import { get } from 'svelte/store';
  import { t } from 'svelte-i18n';
  import { api } from '#lib/api.js';
  import PasswordInput from '#lib/components/PasswordInput.svelte';

  const USERNAME_REGEX = /^[a-z0-9_]{3,20}$/;

  let username = $state('');
  let email = $state('');
  let password = $state('');
  let passwordConfirm = $state('');
  let successMsg = $state<string | null>(null);
  let errorMsg = $state<string | null>(null);
  let loading = $state(false);

  function handleEnterSubmit(e: KeyboardEvent) {
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault();
      (e.currentTarget as HTMLInputElement).form?.requestSubmit();
    }
  }

  async function handleRegister(e: SubmitEvent) {
    e.preventDefault();
    errorMsg = null;
    successMsg = null;

    const cleanNick = username.trim();
    if (!USERNAME_REGEX.test(cleanNick)) {
      errorMsg = get(t)('auth.usernameInvalid');
      return;
    }

    if (password !== passwordConfirm) {
      errorMsg = get(t)('auth.passwordsDoNotMatch');
      return;
    }

    loading = true;
    try {
      const res = await api.auth.register(cleanNick, email.trim(), password);
      successMsg = res.message;
    } catch (err: any) {
      errorMsg = err.message;
    } finally {
      loading = false;
    }
  }
</script>

<div class="max-w-md mx-auto my-16 px-4">
  <div class="rounded-3xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-8 shadow-sm">
    <h1 class="text-2xl font-bold tracking-tight mb-2">{$t('auth.registerTitle')}</h1>
    <p class="text-xs text-neutral-500 mb-6">{$t('auth.registerSubtitle')}</p>

    {#if successMsg}
      <div class="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-400 text-sm">
        <div class="font-bold mb-1">{$t('auth.successTitle')}</div>
        {successMsg}
      </div>
    {:else}
      {#if errorMsg}
        <div class="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 text-xs">
          {errorMsg}
        </div>
      {/if}

      <form onsubmit={handleRegister} class="space-y-4">
        <div>
          <label for="username" class="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1">{$t('auth.username')}</label>
          <input
            id="username"
            type="text"
            autocomplete="username"
            bind:value={username}
            required
            minlength="3"
            maxlength="20"
            pattern={'[a-z0-9_]{3,20}'}
            title={$t('auth.usernameRule')}
            placeholder="john_doe"
            class="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/50 text-sm font-mono outline-none focus:ring-2 focus:ring-blue-500"
          />
          <p class="mt-1 text-[11px] text-neutral-400">
            {$t('auth.usernameHint')}
          </p>
        </div>

        <div>
          <label for="email" class="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1">{$t('auth.email')}</label>
          <input
            id="email"
            type="email"
            autocomplete="email"
            bind:value={email}
            required
            placeholder="name@example.com"
            class="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/50 text-sm outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label for="password" class="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1">{$t('auth.passwordMin')}</label>
          <PasswordInput
            id="password"
            autocomplete="new-password"
            bind:value={password}
            onkeydown={handleEnterSubmit}
            required
            minlength={8}
          />
        </div>

        <div>
          <label for="password-confirm" class="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1">{$t('auth.confirmPassword')}</label>
          <PasswordInput
            id="password-confirm"
            autocomplete="new-password"
            bind:value={passwordConfirm}
            onkeydown={handleEnterSubmit}
            required
            minlength={8}
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          class="w-full mt-2 py-2.5 px-4 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 font-medium text-sm hover:opacity-90 disabled:opacity-50 transition-opacity"
        >
          {loading ? $t('auth.registering') : $t('auth.registerBtn')}
        </button>
      </form>
    {/if}
  </div>
</div>