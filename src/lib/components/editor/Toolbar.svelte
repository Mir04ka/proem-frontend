<script lang="ts">
  import { Toolbar } from 'bits-ui';
  import { t } from 'svelte-i18n';
  import { 
    Bold, Italic, Underline as UnderlineIcon, Strikethrough, 
    Heading1, Heading2, Heading3, 
    Quote, List, ListOrdered,
    Code, SquareCode, Table as TableIcon, Minus, Image as ImageIcon,
    Undo, Redo, Rows, Columns, Trash2,
    AlignLeft, AlignCenter, AlignRight
  } from '@lucide/svelte';
  import type { ActiveStyles } from './types';

  interface Props {
    active: ActiveStyles;
    onExec: (cmd: any, payload?: any) => void;
    onHeading: (level: number) => void;
    onUnderline: () => void;
    onList: (type: 'bullet' | 'ordered') => void;
    onQuote: () => void;
    onCodeBlock: () => void;
    onOpenImageDialog: () => void;
    onTable: (fn: any) => void;
    onSetColAlign: (align: 'left' | 'center' | 'right') => void;
    onInsertHr: () => void;
    undoCmd: any;
    redoCmd: any;
    boldCmd: any;
    italicCmd: any;
    strikeCmd: any;
    inlineCodeCmd: any;
    tableCmd: any;
    addRowFn: any;
    deleteRowFn: any;
    addColumnFn: any;
    deleteColumnFn: any;
    deleteTableFn: any;
  }

  let { 
    active, onExec, onHeading, onUnderline, onList, onQuote, 
    onCodeBlock, onOpenImageDialog, onTable, onSetColAlign, onInsertHr,
    undoCmd, redoCmd, boldCmd, italicCmd, strikeCmd, inlineCodeCmd, tableCmd,
    addRowFn, deleteRowFn, addColumnFn, deleteColumnFn, deleteTableFn
  }: Props = $props();

  function btn(isActive: boolean) {
    return `p-2 rounded-lg transition-colors ${
      isActive
        ? 'bg-neutral-200 dark:bg-neutral-700 text-neutral-900 dark:text-neutral-50 shadow-inner'
        : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
    }`;
  }
</script>

<Toolbar.Root class="flex flex-wrap items-center gap-0.5 p-1.5 mb-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white/90 dark:bg-neutral-900/90 backdrop-blur-md shadow-sm sticky top-16 z-40">
  
  <Toolbar.Button onmousedown={(e) => e.preventDefault()} onclick={() => onExec(undoCmd)} class={btn(false)} title={$t('editor.undo')}>
    <Undo size={16} />
  </Toolbar.Button>
  <Toolbar.Button onmousedown={(e) => e.preventDefault()} onclick={() => onExec(redoCmd)} class={btn(false)} title={$t('editor.redo')}>
    <Redo size={16} />
  </Toolbar.Button>

  <div class="w-px h-5 bg-neutral-200 dark:bg-neutral-800 mx-1"></div>

  <Toolbar.Button onmousedown={(e) => e.preventDefault()} onclick={() => onHeading(1)} class={btn(active.h1)} title="H1">
    <Heading1 size={16} />
  </Toolbar.Button>
  <Toolbar.Button onmousedown={(e) => e.preventDefault()} onclick={() => onHeading(2)} class={btn(active.h2)} title="H2">
    <Heading2 size={16} />
  </Toolbar.Button>
  <Toolbar.Button onmousedown={(e) => e.preventDefault()} onclick={() => onHeading(3)} class={btn(active.h3)} title="H3">
    <Heading3 size={16} />
  </Toolbar.Button>

  <div class="w-px h-5 bg-neutral-200 dark:bg-neutral-800 mx-1"></div>

  <Toolbar.Button onmousedown={(e) => e.preventDefault()} onclick={() => onExec(boldCmd)} class={btn(active.bold)} title={$t('editor.bold')}>
    <Bold size={16} />
  </Toolbar.Button>
  <Toolbar.Button onmousedown={(e) => e.preventDefault()} onclick={() => onExec(italicCmd)} class={btn(active.italic)} title={$t('editor.italic')}>
    <Italic size={16} />
  </Toolbar.Button>
  <Toolbar.Button onmousedown={(e) => e.preventDefault()} onclick={onUnderline} class={btn(active.underline)} title={$t('editor.underline')}>
    <UnderlineIcon size={16} />
  </Toolbar.Button>
  <Toolbar.Button onmousedown={(e) => e.preventDefault()} onclick={() => onExec(strikeCmd)} class={btn(active.strike)} title={$t('editor.strike')}>
    <Strikethrough size={16} />
  </Toolbar.Button>
  <Toolbar.Button onmousedown={(e) => e.preventDefault()} onclick={() => onExec(inlineCodeCmd)} class={btn(active.code)} title={$t('editor.inlineCode')}>
    <Code size={16} />
  </Toolbar.Button>

  <div class="w-px h-5 bg-neutral-200 dark:bg-neutral-800 mx-1"></div>

  <Toolbar.Button onmousedown={(e) => e.preventDefault()} onclick={() => onList('bullet')} class={btn(active.bulletList)} title={$t('editor.bulletList')}>
    <List size={16} />
  </Toolbar.Button>
  <Toolbar.Button onmousedown={(e) => e.preventDefault()} onclick={() => onList('ordered')} class={btn(active.orderedList)} title={$t('editor.orderedList')}>
    <ListOrdered size={16} />
  </Toolbar.Button>

  <div class="w-px h-5 bg-neutral-200 dark:bg-neutral-800 mx-1"></div>

  <Toolbar.Button onmousedown={(e) => e.preventDefault()} onclick={onQuote} class={btn(active.quote)} title={$t('editor.quote')}>
    <Quote size={16} />
  </Toolbar.Button>
  <Toolbar.Button onmousedown={(e) => e.preventDefault()} onclick={onCodeBlock} class={btn(active.codeBlock)} title={$t('editor.codeBlock')}>
    <SquareCode size={16} />
  </Toolbar.Button>
  <Toolbar.Button onmousedown={(e) => e.preventDefault()} onclick={() => onExec(tableCmd)} class={btn(active.table)} title={$t('editor.insertTable')}>
    <TableIcon size={16} />
  </Toolbar.Button>
  <Toolbar.Button onmousedown={(e) => e.preventDefault()} onclick={onOpenImageDialog} class={btn(false)} title={$t('editor.addImage')}>
    <ImageIcon size={16} />
  </Toolbar.Button>
  <Toolbar.Button onmousedown={(e) => e.preventDefault()} onclick={onInsertHr} class={btn(false)} title={$t('editor.insertHr')}>
    <Minus size={16} />
  </Toolbar.Button>

  {#if active.table}
    <div class="basis-full h-0"></div>
    
    <Toolbar.Button onmousedown={(e) => e.preventDefault()} onclick={() => onSetColAlign('left')} class={btn(active.tableColAlign === 'left')} title={$t('editor.alignLeft')}>
      <AlignLeft size={16} />
    </Toolbar.Button>
    <Toolbar.Button onmousedown={(e) => e.preventDefault()} onclick={() => onSetColAlign('center')} class={btn(active.tableColAlign === 'center')} title={$t('editor.alignCenter')}>
      <AlignCenter size={16} />
    </Toolbar.Button>
    <Toolbar.Button onmousedown={(e) => e.preventDefault()} onclick={() => onSetColAlign('right')} class={btn(active.tableColAlign === 'right')} title={$t('editor.alignRight')}>
      <AlignRight size={16} />
    </Toolbar.Button>

    <div class="w-px h-5 bg-neutral-200 dark:bg-neutral-800 mx-1"></div>

    <Toolbar.Button onmousedown={(e) => e.preventDefault()} onclick={() => onTable(addRowFn)} class="p-2 rounded-lg text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800" title={$t('editor.addRow')}>
      <Rows size={16} />
    </Toolbar.Button>
    <Toolbar.Button onmousedown={(e) => e.preventDefault()} onclick={() => onTable(deleteRowFn)} class="p-2 rounded-lg text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800" title={$t('editor.deleteRow')}>
      <Minus size={16} />
    </Toolbar.Button>
    <Toolbar.Button onmousedown={(e) => e.preventDefault()} onclick={() => onTable(addColumnFn)} class="p-2 rounded-lg text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800" title={$t('editor.addCol')}>
      <Columns size={16} />
    </Toolbar.Button>
    <Toolbar.Button onmousedown={(e) => e.preventDefault()} onclick={() => onTable(deleteColumnFn)} class="p-2 rounded-lg text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800" title={$t('editor.deleteCol')}>
      <Minus size={16} class="rotate-90" />
    </Toolbar.Button>
    <Toolbar.Button onmousedown={(e) => e.preventDefault()} onclick={() => onTable(deleteTableFn)} class="p-2 rounded-lg text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800" title={$t('editor.deleteTable')}>
      <Trash2 size={16} />
    </Toolbar.Button>
  {/if}

</Toolbar.Root>