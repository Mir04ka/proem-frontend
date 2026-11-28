<script lang="ts">
  import { Dialog } from 'bits-ui';
  import { get } from 'svelte/store';
  import { t } from 'svelte-i18n';
  import { Image as ImageIcon, Link as LinkIcon, Upload, X } from '@lucide/svelte';

  interface Props {
    open: boolean;
    onInsert: (url: string, alt: string) => void;
    onUploadClick: () => void;
    onClose: () => void;
  }

  let { open = $bindable(), onInsert, onUploadClick, onClose }: Props = $props();
  let url = $state('');
  let alt = $state('');

  function handleSubmit() {
    if (!url.trim()) return;
    onInsert(url.trim(), alt.trim() || get(t)('editor.defaultImageAlt'));
    url = '';
    alt = '';
    open = false;
  }
</script>

<Dialog.Root bind:open onOpenChange={(o) => !o && onClose()}>
  <Dialog.Portal>
    <Dialog.Overlay class="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm" />
    <Dialog.Content class="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-lg rounded-2xl bg-white dark:bg-neutral-900 p-6 shadow-2xl border border-neutral-200 dark:border-neutral-800">
      
      <div class="flex items-center justify-between pb-3 border-b border-neutral-100 dark:border-neutral-800 mb-5">
        <Dialog.Title class="text-lg font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
          <ImageIcon size={18} class="text-blue-500" />
          {$t('editor.imageDialogTitle')}
        </Dialog.Title>
        <Dialog.Close class="p-1 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-500">
          <X size={18} />
        </Dialog.Close>
      </div>

      <button 
        type="button" 
        onclick={() => { open = false; onUploadClick(); }} 
        class="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl border-2 border-dashed border-neutral-300 dark:border-neutral-700 hover:border-blue-500 hover:bg-blue-50/50 dark:hover:bg-blue-950/20 text-neutral-700 dark:text-neutral-300 font-medium text-sm transition-all"
      >
        <Upload size={18} class="text-neutral-400" />
        {$t('editor.uploadFromDevice')}
      </button>

      <div class="flex items-center gap-3 my-4">
        <div class="h-px bg-neutral-200 dark:bg-neutral-800 flex-1"></div>
        <span class="text-xs uppercase tracking-wider text-neutral-400 font-semibold">{$t('editor.orByLink')}</span>
        <div class="h-px bg-neutral-200 dark:bg-neutral-800 flex-1"></div>
      </div>

      <div class="space-y-3 mb-6">
        <div>
          <label for="img-url" class="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1">{$t('editor.imageUrl')}</label>
          <div class="relative">
            <LinkIcon size={16} class="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input 
              id="img-url" 
              type="url" 
              bind:value={url} 
              placeholder="https://example.com/photo.jpg" 
              class="w-full pl-9 pr-3 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/50 text-sm outline-none focus:ring-2 focus:ring-blue-500" 
            />
          </div>
        </div>
        <div>
          <label for="img-alt" class="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1">{$t('editor.imageAlt')}</label>
          <input 
            id="img-alt" 
            type="text" 
            bind:value={alt} 
            placeholder={$t('editor.imageAltPlaceholder')} 
            class="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/50 text-sm outline-none focus:ring-2 focus:ring-blue-500" 
          />
        </div>
      </div>

      <div class="flex items-center justify-end gap-2">
        <Dialog.Close class="px-4 py-2 rounded-xl text-sm font-medium text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800">
          {$t('common.cancel')}
        </Dialog.Close>
        <button 
          type="button" 
          onclick={handleSubmit} 
          disabled={!url.trim()} 
          class="px-4 py-2 rounded-xl text-sm font-medium bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white"
        >
          {$t('editor.insert')}
        </button>
      </div>

    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>