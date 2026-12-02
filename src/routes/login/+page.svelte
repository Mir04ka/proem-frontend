<script lang="ts">
  import { Tabs } from 'bits-ui';
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import { get } from 'svelte/store';
  import { t } from 'svelte-i18n';
  import { api } from '#lib/api.js';
  import { auth } from '#lib/auth.svelte.js';
  import PasswordInput from '#lib/components/PasswordInput.svelte';

  const USERNAME_REGEX = /^[a-z0-9_]{3,20}$/;

  let activeTab = $state<'login' | 'register'>('login');

  $effect(() => {
    const tab = page.url.searchParams.get('tab');
    if (tab === 'register') {
      activeTab = 'register';
    } else if (tab === 'login') {
      activeTab = 'login';
    }
  });

  let loginIdentifier = $state('');
  let loginPassword = $state('');
  let loginError = $state<string | null>(null);
  let loginLoading = $state(false);

  let regUsername = $state('');
  let regEmail = $state('');
  let regPassword = $state('');
  let regPasswordConfirm = $state('');
  let regSuccess = $state<string | null>(null);
  let regError = $state<string | null>(null);
  let regLoading = $state(false);

  const forgotHref = $derived(
    loginIdentifier.includes('@')
      ? `/forgot-password?email=${encodeURIComponent(loginIdentifier.trim())}`
      : '/forgot-password'
  );

  function handleEnterSubmit(e: KeyboardEvent) {
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault();
      (e.currentTarget as HTMLInputElement).form?.requestSubmit();
    }
  }

  async function handleLogin(e: SubmitEvent) {
    e.preventDefault();
    loginError = null;
    loginLoading = true;

    try {
      const { token, user } = await api.auth.login(loginIdentifier.trim(), loginPassword);
      auth.setAuth(token, user);
      goto('/editor');
    } catch (err: any) {
      loginError = err.message;
    } finally {
      loginLoading = false;
    }
  }

  async function handleRegister(e: SubmitEvent) {
    e.preventDefault();
    regError = null;
    regSuccess = null;

    const cleanNick = regUsername.trim();
    if (!USERNAME_REGEX.test(cleanNick)) {
      regError = get(t)('auth.usernameInvalid');
      return;
    }

    if (regPassword !== regPasswordConfirm) {
      regError = get(t)('auth.passwordsDoNotMatch');
      return;
    }

    regLoading = true;
    try {
      const res = await api.auth.register(cleanNick, regEmail.trim(), regPassword);
      regSuccess = res.message;
    } catch (err: any) {
      regError = err.message;
    } finally {
      regLoading = false;
    }
  }
</script>

<div class="max-w-md mx-auto my-16 px-4">
  <div class="rounded-3xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-8 shadow-sm">
    <Tabs.Root bind:value={activeTab}>
      <Tabs.List class="grid grid-cols-2 gap-1 p-1 mb-6 rounded-2xl bg-neutral-100 dark:bg-neutral-800/70">
        <Tabs.Trigger
          value="login"
          class="py-2 px-3 rounded-xl text-sm font-semibold transition-all cursor-pointer
            data-[state=active]:bg-white dark:data-[state=active]:bg-neutral-900
            data-[state=active]:text-neutral-900 dark:data-[state=active]:text-neutral-100
            data-[state=active]:shadow-sm
            text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200"
        >
          {$t('auth.loginTab')}
        </Tabs.Trigger>
        <Tabs.Trigger
          value="register"
          class="py-2 px-3 rounded-xl text-sm font-semibold transition-all cursor-pointer
            data-[state=active]:bg-white dark:data-[state=active]:bg-neutral-900
            data-[state=active]:text-neutral-900 dark:data-[state=active]:text-neutral-100
            data-[state=active]:shadow-sm
            text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200"
        >
          {$t('auth.registerTab')}
        </Tabs.Trigger>
      </Tabs.List>

      <Tabs.Content value="login">
        <h1 class="text-2xl font-bold tracking-tight mb-4">{$t('auth.loginTitle')}</h1>

        {#if loginError}
          <div class="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 text-xs">
            {loginError}
          </div>
        {/if}

        <form onsubmit={handleLogin} class="space-y-4">
          <div>
            <label for="login-identifier" class="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
              {$t('auth.loginOrEmail')}
            </label>
            <input
              id="login-identifier"
              type="text"
              autocomplete="username"
              bind:value={loginIdentifier}
              onkeydown={handleEnterSubmit}
              required
              placeholder={$t('auth.loginOrEmailPlaceholder')}
              class="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/50 text-sm outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <div class="flex items-center justify-between mb-1">
              <label for="login-password" class="block text-xs font-semibold text-neutral-600 dark:text-neutral-400">
                {$t('auth.password')}
              </label>
              <a
                href={forgotHref}
                class="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
              >
                {$t('auth.forgotPassword')}
              </a>
            </div>
            <PasswordInput
              id="login-password"
              autocomplete="current-password"
              bind:value={loginPassword}
              onkeydown={handleEnterSubmit}
              required
            />
          </div>

          <button
            type="submit"
            disabled={loginLoading}
            class="w-full mt-2 py-2.5 px-4 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 font-medium text-sm hover:opacity-90 disabled:opacity-50 transition-opacity"
          >
            {loginLoading ? $t('auth.loggingIn') : $t('auth.loginBtn')}
          </button>
        </form>
      </Tabs.Content>

      <Tabs.Content value="register">
        <h1 class="text-2xl font-bold tracking-tight mb-4">{$t('auth.registerTitle')}</h1>

        {#if regSuccess}
          <div class="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-400 text-sm">
            <div class="font-bold mb-1">{$t('auth.successTitle')}</div>
            <p class="mb-3">{regSuccess}</p>
            <button
              type="button"
              onclick={() => { activeTab = 'login'; regSuccess = null; }}
              class="text-xs font-semibold underline hover:opacity-80"
            >
              {$t('auth.goToLogin')}
            </button>
          </div>
        {:else}
          {#if regError}
            <div class="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 text-xs">
              {regError}
            </div>
          {/if}

          <form onsubmit={handleRegister} class="space-y-4">
            <div>
              <label for="reg-username" class="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1">{$t('auth.username')}</label>
              <input
                id="reg-username"
                type="text"
                autocomplete="username"
                bind:value={regUsername}
                onkeydown={handleEnterSubmit}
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
              <label for="reg-email" class="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1">{$t('auth.email')}</label>
              <input
                id="reg-email"
                type="email"
                autocomplete="email"
                bind:value={regEmail}
                onkeydown={handleEnterSubmit}
                required
                placeholder="name@example.com"
                class="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/50 text-sm outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label for="reg-password" class="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1">{$t('auth.passwordMin')}</label>
              <PasswordInput
                id="reg-password"
                autocomplete="new-password"
                bind:value={regPassword}
                onkeydown={handleEnterSubmit}
                required
                minlength={8}
              />
            </div>

            <div>
              <label for="reg-password-confirm" class="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1">{$t('auth.confirmPassword')}</label>
              <PasswordInput
                id="reg-password-confirm"
                autocomplete="new-password"
                bind:value={regPasswordConfirm}
                onkeydown={handleEnterSubmit}
                required
                minlength={8}
              />
            </div>

            <button
              type="submit"
              disabled={regLoading}
              class="w-full mt-2 py-2.5 px-4 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 font-medium text-sm hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              {regLoading ? $t('auth.registering') : $t('auth.registerBtn')}
            </button>
          </form>
        {/if}
      </Tabs.Content>
    </Tabs.Root>
  </div>
</div>