<script lang="ts">
	import '../app.css';
  	import { setupI18n } from '#lib/i18n/index.ts';
  	import { waitLocale } from 'svelte-i18n';
  	import Header from '#lib/components/Header.svelte';
	import type { Snippet } from 'svelte';

	setupI18n();
	let { children }: { children: Snippet } = $props();
</script>

{#await waitLocale()}
  <div class="flex h-screen w-screen items-center justify-center">Loading...</div>
{:then}
  <div class="min-h-screen overflow-x-clip bg-neutral-50 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 font-sans antialiased">
    <Header />
    <main>
      {@render children()}
    </main>
  </div>
{/await}