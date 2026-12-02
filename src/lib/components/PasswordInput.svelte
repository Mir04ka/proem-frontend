<script lang="ts">
  import { t } from 'svelte-i18n';
  import { Eye, EyeOff } from '@lucide/svelte';

  interface Props {
    id?: string;
    value: string;
    placeholder?: string;
    required?: boolean;
    minlength?: number;
    autocomplete?: AutoFill;
    class?: string;
    onkeydown?: (e: KeyboardEvent) => void;
  }

  let {
    id,
    value = $bindable(''),
    placeholder = '••••••••',
    required = false,
    minlength,
    autocomplete,
    class: className = 'w-full px-3.5 py-2.5 pr-10 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/50 text-sm outline-none focus:ring-2 focus:ring-blue-500',
    onkeydown
  }: Props = $props();

  let visible = $state(false);
</script>

<div class="relative">
  <input
    {id}
    type={visible ? 'text' : 'password'}
    bind:value
    {placeholder}
    {required}
    {minlength}
    {autocomplete}
    {onkeydown}
    class={className}
  />
  <button
    type="button"
    tabindex={-1}
    onclick={() => (visible = !visible)}
    aria-label={visible ? $t('auth.hidePassword') : $t('auth.showPassword')}
    title={visible ? $t('auth.hidePassword') : $t('auth.showPassword')}
    class="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 transition-colors"
  >
    {#if visible}
      <EyeOff size={16} />
    {:else}
      <Eye size={16} />
    {/if}
  </button>
</div>