<script lang="ts">
  import { Dialog } from 'bits-ui';
  import { t } from 'svelte-i18n';
  import { Hash, X } from '@lucide/svelte';
  import { cleanHeadingId } from '../plugins/heading-id';

  interface Props {
    open: boolean;
    initialId: string;
    onSave: (id: string) => void;
    onClose: () => void;
  }

  let { open = $bindable(), initialId, onSave, onClose }: Props = $props();
  let inputVal = $state('');

  $effect(() => {
    if (open) {
      inputVal = cleanHeadingId(initialId);
    }
  });

  function handleSave() {
    onSave(cleanHeadingId(inputVal));
    open = false;
  }

  function handleRemove() {
    onSave('');
    open = false;
  }
</script>

<Dialog.Root bind:open onOpenChange={(o) => !o && onClose()}>
  <Dialog.Portal>
    <Dialog.Overlay class="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm" />
    <Dialog.Content class="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-md rounded-2xl bg-white dark:bg-neutral-900 p-6 shadow-2xl border border-neutral-200 dark:border-neutral-800">
      
      <div class="flex items-center justify-between pb-3 border-b border-neutral-100 dark:border-neutral-800 mb-4">
        <Dialog.Title class="text-lg font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
          <Hash size={18} class="text-blue-500" />
          {$t('editor.headingIdTitle')}
        </Dialog.Title>
        <Dialog.Close class="p-1 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-500">
          <X size={18} />
        </Dialog.Close>
      </div>

      <Dialog.Description class="text-xs text-neutral-500 dark:text-neutral-400 mb-4">
        {$t('editor.headingIdDesc')}
      </Dialog.Description>

      <div class="relative mb-6">
        <span class="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 font-mono text-sm">#</span>
        <input 
          type="text" 
          bind:value={inputVal} 
          placeholder="my-heading" 
          class="w-full pl-8 pr-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/50 text-neutral-900 dark:text-neutral-100 font-mono text-sm outline-none focus:ring-2 focus:ring-blue-500"
          onkeydown={(e) => e.key === 'Enter' && handleSave()}
        />
      </div>

      <div class="flex items-center justify-end gap-2">
        {#if initialId}
          <button 
            type="button" 
            onclick={handleRemove} 
            class="px-4 py-2 rounded-xl text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 mr-auto"
          >
            {$t('editor.removeId')}
          </button>
        {/if}
        <Dialog.Close class="px-4 py-2 rounded-xl text-sm font-medium text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800">
          {$t('common.cancel')}
        </Dialog.Close>
        <button 
          type="button" 
          onclick={handleSave} 
          class="px-4 py-2 rounded-xl text-sm font-medium bg-blue-600 hover:bg-blue-700 text-white"
        >
          {$t('common.save')}
        </button>
      </div>

    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>