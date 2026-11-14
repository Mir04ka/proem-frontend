<script lang="ts">
  import { auth } from '#lib/auth.svelte.js';
  import { theme } from '#lib/theme.svelte.js';
  import { t, locale } from 'svelte-i18n';
  import {
    PenSquare, LogOut, LogIn, UserPlus, BookOpen,
    Sun, Moon, Globe, User as UserIcon, Users, ShieldCheck
  } from '@lucide/svelte';
  import { goto } from '$app/navigation';

  function handleLogout() {
    auth.logout();
    goto('/');
  }

  function toggleLanguage() {
    const nextLocale = $locale === 'ru' ? 'en' : 'ru';
    locale.set(nextLocale);
    if (typeof window !== 'undefined') {
      localStorage.setItem('locale', nextLocale);
    }
  }
</script>

<header class="sticky top-0 z-50 w-full border-b border-neutral-200 dark:border-neutral-800 bg-white/80 dark:bg-neutral-950/80 backdrop-blur-md">
  <div class="max-w-5xl mx-auto flex h-16 items-center justify-between px-4 sm:px-6">
    <div class="flex items-center gap-4">
      <a href="/" class="flex items-center gap-2 text-lg font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
        <BookOpen size={20} class="text-blue-600 dark:text-blue-400" />
        <span>Proem</span>
      </a>

      <a
        href="/users"
        class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
      >
        <Users size={15} />
        <span class="hidden sm:inline">Авторы</span>
      </a>
    </div>

    <nav class="flex items-center gap-2 sm:gap-3">
      <button
        onclick={toggleLanguage}
        class="p-2 rounded-xl text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors flex items-center gap-1 text-xs font-semibold"
        title={$t('nav.language')}
      >
        <Globe size={16} />
        <span class="uppercase">{$locale || 'ru'}</span>
      </button>

      <button
        onclick={() => theme.toggle()}
        class="p-2 rounded-xl text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
        title={$t('nav.theme')}
      >
        {#if theme.current === 'dark'}
          <Sun size={18} class="text-amber-400" />
        {:else}
          <Moon size={18} class="text-neutral-700" />
        {/if}
      </button>

      <div class="h-4 w-px bg-neutral-200 dark:bg-neutral-800 mx-1"></div>

      {#if auth.user}
        {#if auth.user.role === 'admin'}
          <a
            href="/admin"
            class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-xs font-semibold text-amber-700 dark:text-amber-300 hover:opacity-90 transition-opacity"
            title="Панель модерации"
          >
            <ShieldCheck size={15} />
            <span class="hidden sm:inline">Модерация</span>
          </a>
        {/if}

        <a
          href="/editor"
          class="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-sm font-medium bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 rounded-xl hover:opacity-90 transition-opacity"
        >
          <PenSquare size={15} />
          <span>{$t('nav.write')}</span>
        </a>

        <a
          href="/u/{auth.user.username}"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-neutral-200 dark:border-neutral-800 text-sm font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
          title={$t('nav.profile')}
        >
          <UserIcon size={15} class="text-blue-500" />
          <span>{auth.user.username}</span>
        </a>

        <button
          onclick={handleLogout}
          class="p-2 text-neutral-500 hover:text-red-500 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
          title={$t('nav.logout')}
        >
          <LogOut size={16} />
        </button>
      {:else}
        <a
          href="/login"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-xl transition-colors"
        >
          <LogIn size={15} />
          <span>{$t('nav.login')}</span>
        </a>
        <a
          href="/register"
          class="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-sm font-medium bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 rounded-xl hover:opacity-90 transition-opacity"
        >
          <UserPlus size={15} />
          <span>{$t('nav.register')}</span>
        </a>
      {/if}
    </nav>
  </div>
</header>