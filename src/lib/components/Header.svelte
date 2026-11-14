<script lang="ts">
	import { auth } from '#lib/auth.svelte.js';
	import { theme } from '#lib/theme.svelte.js';
	import { t, locale } from 'svelte-i18n';
	import {
		PenSquare,
		LogOut,
		LogIn,
		UserPlus,
		BookOpen,
		Sun,
		Moon,
		Globe,
		User as UserIcon,
		Users,
		ShieldCheck,

		SquarePen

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

<header
	class="sticky top-0 z-50 w-full border-b border-neutral-200 bg-white/80 backdrop-blur-md dark:border-neutral-800 dark:bg-neutral-950/80"
>
	<div class="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
		<div class="flex items-center gap-4">
			<a
				href="/"
				class="flex items-center gap-2 text-lg font-bold tracking-tight text-neutral-900 dark:text-neutral-100"
			>
				<span class="text-2xl">Proem</span>
			</a>

			<a
				href="/users"
				class="mt-auto inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-sm font-semibold text-neutral-600 transition-colors hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800"
			>
				<span class="hidden sm:inline">Авторы</span>
			</a>
		</div>

		<nav class="flex items-center gap-2 sm:gap-3">
			<button
				onclick={toggleLanguage}
				class="flex items-center gap-1 rounded-xl p-2 text-xs font-semibold text-neutral-600 transition-colors hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800"
				title={$t('nav.language')}
			>
				<Globe size={16} />
				<span class="uppercase">{$locale || 'ru'}</span>
			</button>

			<button
				onclick={() => theme.toggle()}
				class="rounded-xl p-2 text-neutral-600 transition-colors hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800"
				title={$t('nav.theme')}
			>
				{#if theme.current === 'dark'}
					<Sun size={18} />
				{:else}
					<Moon size={18} />
				{/if}
			</button>

			<div class="mx-1 h-4 w-px bg-neutral-200 dark:bg-neutral-800"></div>

			{#if auth.user}
				{#if auth.user.role === 'admin'}
					<a
						href="/admin"
						class="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-sm font-semibold text-neutral-600 transition-colors hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800"
					>
						<span class="hidden sm:inline">Модерация</span>
					</a>
				{/if}

				<a
					href="/editor"
					class="inline-flex items-center gap-1.5 rounded-xl bg-neutral-900 px-3.5 py-1.5 text-sm font-medium text-white transition-opacity hover:opacity-90 dark:bg-white dark:text-neutral-900"
				>
					<SquarePen size={15} />
					<span>{$t('nav.write')}</span>
				</a>

				<a
					href="/u/{auth.user.username}"
					class="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 px-3 py-1.5 text-sm font-semibold text-neutral-800 transition-colors hover:bg-neutral-100 dark:border-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-800"
					title={$t('nav.profile')}
				>
					<span>{auth.user.username}</span>
				</a>

				<button
					onclick={handleLogout}
					class="rounded-xl p-2 text-neutral-500 transition-colors hover:bg-neutral-100 dark:hover:bg-neutral-800"
					title={$t('nav.logout')}
				>
					<LogOut size={16} />
				</button>
			{:else}
				<a
					href="/login"
					class="inline-flex items-center gap-1.5 rounded-xl bg-neutral-900 px-3.5 py-1.5 text-sm font-medium text-white transition-opacity hover:opacity-90 dark:bg-white dark:text-neutral-900"
				>
					<LogIn size={15} />
					<span>{$t('nav.login')}</span>
				</a>
			{/if}
		</nav>
	</div>
</header>
