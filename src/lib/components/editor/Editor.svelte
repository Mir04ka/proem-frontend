<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { Editor, rootCtx, defaultValueCtx, editorViewCtx, schemaCtx, serializerCtx, remarkStringifyOptionsCtx } from '@milkdown/kit/core';
  import { commonmark, toggleStrongCommand, toggleEmphasisCommand, toggleInlineCodeCommand } from '@milkdown/kit/preset/commonmark';
  import { gfm, toggleStrikethroughCommand, insertTableCommand } from '@milkdown/kit/preset/gfm';
  import { history, undoCommand, redoCommand } from '@milkdown/kit/plugin/history';
  import { cursor } from '@milkdown/kit/plugin/cursor';
  import { clipboard } from '@milkdown/kit/plugin/clipboard';
  import { indent } from '@milkdown/kit/plugin/indent';
  import { trailing } from '@milkdown/kit/plugin/trailing';
  import { callCommand } from '@milkdown/kit/utils';
  import { TextSelection } from '@milkdown/kit/prose/state';
  import { setBlockType, wrapIn, lift, toggleMark } from '@milkdown/kit/prose/commands';
  import { wrapInList, liftListItem } from '@milkdown/kit/prose/schema-list';
  import { addRowAfter, deleteRow, addColumnAfter, deleteColumn, deleteTable, TableMap } from '@milkdown/kit/prose/tables';

  import ToolbarComponent from './Toolbar.svelte';
  import HeadingIdDialog from './dialogs/HeadingIdDialog.svelte';
  import ImageDialog from './dialogs/ImageDialog.svelte';
  import { underlineMark, remarkUnderlinePlugin } from './plugins/underline';
  import { customKeymap } from './plugins/keymap';
  import { cleanHeadingId, createHeadingIdPlugin, HEADING_ID_REGEX } from './plugins/heading-id';
  import { createStateSyncPlugin } from './plugins/state-sync';
  import type { ActiveStyles, HeadingIdModalTarget } from './types';
  import { t } from 'svelte-i18n';

  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import { api } from '#lib/api';
  import { RadioGroup } from 'bits-ui';
  import { Send, Check, Tag as TagIcon, X, Globe, Link2 } from '@lucide/svelte';

  const STORAGE_KEY = 'editor_draft_v3';

  let title = $state('');
  let tagInput = $state('');
  let tags = $state<string[]>([]);
  let editorElement = $state<HTMLDivElement>();
  let fileInput = $state<HTMLInputElement>();
  let milkdownEditor: Editor | null = null;
  let loading = $state(true);
  let errorMsg = $state<string | null>(null);
  let visibilityMode = $state<'unlisted' | 'public'>('unlisted');

  const editArticleId = $derived(page.url.searchParams.get('id'));
  let isPublishing = $state(false);
  let publishError = $state<string | null>(null);

  let saveTimeout: ReturnType<typeof setTimeout> | null = null;
  let isEditorReady = false;

  let active = $state<ActiveStyles>({
    bold: false, italic: false, underline: false, strike: false,
    code: false, h1: false, h2: false, h3: false, quote: false,
    bulletList: false, orderedList: false, codeBlock: false, table: false,
    tableColAlign: null
  });

  let isImageDialogOpen = $state(false);
  let isHeadingDialogOpen = $state(false);
  let headingModalTarget = $state<HeadingIdModalTarget | null>(null);

  function loadDraft() {
    if (typeof window === 'undefined') return null;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function saveDraftNow() {
    if (!milkdownEditor) return;
    milkdownEditor.action((ctx) => {
      try {
        const view = ctx.get(editorViewCtx);
        const serializer = ctx.get(serializerCtx);
        const markdown = serializer(view.state.doc);

        const draft = {
          title: title.trim(),
          tags,
          content: markdown,
          updatedAt: Date.now()
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
      } catch (e) {
        console.error(e);
      }
    });
  }

  function scheduleSave() {
    if (!isEditorReady) return;
    if (saveTimeout) clearTimeout(saveTimeout);
    saveTimeout = setTimeout(() => saveDraftNow(), 800);
  }

  function clearEditorContent() {
    isEditorReady = false;
    if (saveTimeout) {
      clearTimeout(saveTimeout);
      saveTimeout = null;
    }
    localStorage.removeItem(STORAGE_KEY);

    title = '';
    tagInput = '';
    tags = [];

    if (milkdownEditor) {
      milkdownEditor.action((ctx) => {
        const view = ctx.get(editorViewCtx);
        const schema = ctx.get(schemaCtx);
        const emptyPara = schema.nodes.paragraph.createAndFill();
        if (emptyPara) {
          const tr = view.state.tr.replaceWith(0, view.state.doc.content.size, emptyPara);
          view.dispatch(tr);
        }
      });
    }
  }

  $effect(() => {
    const _ = title;
    const __ = tags.length;
    if (isEditorReady) scheduleSave();
  });

  onMount(async () => {
    if (!editorElement) return;

    try {
      let initialMarkdown = '';

      if (editArticleId) {
        const article = await api.articles.getById(editArticleId);
        title = article.title;
        tags = article.tags || [];
        initialMarkdown = article.content;
        visibilityMode =
          article.visibility === 'public' || article.moderation_status === 'pending'
            ? 'public'
            : 'unlisted';
      } else {
        const draft = loadDraft();
        if (draft) {
          title = draft.title || '';
          tags = draft.tags || [];
          if (draft.content) initialMarkdown = draft.content;
        }
      }

      const headingPlugin = createHeadingIdPlugin((pos, currentId) => {
        headingModalTarget = { pos, currentId };
        isHeadingDialogOpen = true;
      });

      const syncPlugin = createStateSyncPlugin(
        (newActive) => { active = newActive; },
        () => scheduleSave()
      );

      milkdownEditor = await Editor.make()
        .config((ctx) => {
          ctx.set(rootCtx, editorElement);
          ctx.set(defaultValueCtx, initialMarkdown);
          ctx.update(remarkStringifyOptionsCtx, (prev) => ({
          ...prev,
          handlers: {
            ...(prev.handlers ?? {}),
            underline: (node: any, _parent: any, state: any) => {
              return `<u>${state.containerPhrasing(node, { before: '<u>', after: '</u>' })}</u>`;
            }
          } as any
          }));
        })
        .use(commonmark)
        .use(gfm)
        .use(history)
        .use(cursor)
        .use(clipboard)
        .use(indent)
        .use(trailing)
        .use(remarkUnderlinePlugin)
        .use(underlineMark)
        .use(headingPlugin)
        .use(syncPlugin)
        .use(customKeymap)
        .create();

      isEditorReady = true;
    } catch (e: any) {
      errorMsg = e?.message || 'Editor loading error';
    } finally {
      loading = false;
    }
  });

  onDestroy(() => {
    if (saveTimeout) clearTimeout(saveTimeout);
    if (milkdownEditor) milkdownEditor.destroy();
  });

  // Image upload
  async function handleFileSelected(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;

    try {
      const { url } = await api.media.upload(file);
      insertImageNode(url, file.name);
    } catch (err: any) {
      alert(`Ошибка загрузки: ${err.message}`);
    } finally {
      if (fileInput) fileInput.value = '';
    }
  }

  // Toolbar

  function exec(command: any, payload?: any) {
    if (!milkdownEditor) return;
    milkdownEditor.action((ctx) => {
      const view = ctx.get(editorViewCtx);
      view.focus();
      callCommand(command.key, payload)(ctx);
    });
  }

  function toggleUnderline() {
    if (!milkdownEditor) return;
    milkdownEditor.action((ctx) => {
      const view = ctx.get(editorViewCtx);
      const schema = ctx.get(schemaCtx);
      if (schema.marks.underline) {
        view.focus();
        toggleMark(schema.marks.underline)(view.state, view.dispatch);
      }
    });
  }

  function toggleHeading(level: number) {
    if (!milkdownEditor) return;
    milkdownEditor.action((ctx) => {
      const view = ctx.get(editorViewCtx);
      const schema = ctx.get(schemaCtx);
      const { state, dispatch } = view;
      const { $from: resolvedFrom } = state.selection;
      view.focus();

      const parent = resolvedFrom.parent;
      if (parent.type === schema.nodes.heading && parent.attrs.level === level) {
        const text = parent.textContent;
        const match = text.match(HEADING_ID_REGEX);
        const tr = state.tr;
        if (match && match.index !== undefined) {
          const startPos = resolvedFrom.start();
          tr.delete(startPos + match.index, startPos + text.length);
        }
        tr.setBlockType(resolvedFrom.start(), resolvedFrom.end(), schema.nodes.paragraph);
        dispatch(tr);
      } else {
        setBlockType(schema.nodes.heading, { level })(state, dispatch);
      }
    });
  }

  function toggleList(type: 'bullet' | 'ordered') {
    if (!milkdownEditor) return;
    milkdownEditor.action((ctx) => {
      const view = ctx.get(editorViewCtx);
      const schema = ctx.get(schemaCtx);
      const { $from: resolvedFrom } = view.state.selection;
      const target = type === 'bullet' ? schema.nodes.bullet_list : schema.nodes.ordered_list;
      view.focus();

      let inSame = false;
      for (let d = resolvedFrom.depth; d > 0; d--) {
        if (resolvedFrom.node(d).type === target) inSame = true;
      }

      if (inSame && schema.nodes.list_item) {
        liftListItem(schema.nodes.list_item)(view.state, view.dispatch);
      } else {
        wrapInList(target)(view.state, view.dispatch);
      }
    });
  }

  function toggleQuote() {
    if (!milkdownEditor) return;
    milkdownEditor.action((ctx) => {
      const view = ctx.get(editorViewCtx);
      const schema = ctx.get(schemaCtx);
      const { $from: resolvedFrom } = view.state.selection;
      view.focus();
      let inQuote = false;
      for (let d = resolvedFrom.depth; d > 0; d--) {
        if (resolvedFrom.node(d).type === schema.nodes.blockquote) inQuote = true;
      }
      if (inQuote) lift(view.state, view.dispatch);
      else wrapIn(schema.nodes.blockquote)(view.state, view.dispatch);
    });
  }

  function toggleCodeBlock() {
    if (!milkdownEditor) return;
    milkdownEditor.action((ctx) => {
      const view = ctx.get(editorViewCtx);
      const schema = ctx.get(schemaCtx);
      const { $from: resolvedFrom } = view.state.selection;
      view.focus();
      if (resolvedFrom.parent.type === schema.nodes.code_block) {
        setBlockType(schema.nodes.paragraph)(view.state, view.dispatch);
      } else {
        setBlockType(schema.nodes.code_block)(view.state, view.dispatch);
      }
    });
  }

  function execTable(tableFn: any) {
    if (!milkdownEditor) return;
    milkdownEditor.action((ctx) => {
      const view = ctx.get(editorViewCtx);
      view.focus();
      tableFn(view.state, view.dispatch);
    });
  }

  function setTableColumnAlignment(alignment: 'left' | 'center' | 'right') {
    if (!milkdownEditor) return;
    milkdownEditor.action((ctx) => {
      const view = ctx.get(editorViewCtx);
      const { state, dispatch } = view;
      const { $from: from } = state.selection;

      let tableNode: any = null;
      let tablePos = -1;
      let cellPos = -1;

      for (let d = from.depth; d > 0; d--) {
        const node = from.node(d);
        if (node.type.name === 'table') {
          tableNode = node;
          tablePos = from.before(d);
        }
        if (node.type.name === 'table_cell' || node.type.name === 'table_header') {
          cellPos = from.before(d);
        }
      }

      if (!tableNode || tablePos === -1 || cellPos === -1) return;

      const map = TableMap.get(tableNode);
      const cellRelPos = cellPos - tablePos - 1;

      let colIndex = -1;
      for (let i = 0; i < map.map.length; i++) {
        if (map.map[i] === cellRelPos) {
          colIndex = i % map.width;
          break;
        }
      }

      if (colIndex === -1) return;

      const tr = state.tr;
      for (let r = 0; r < map.height; r++) {
        const offset = map.map[r * map.width + colIndex];
        const absCellPos = tablePos + 1 + offset;
        const cell = state.doc.nodeAt(absCellPos);
        if (cell) {
          tr.setNodeMarkup(absCellPos, undefined, {
            ...cell.attrs,
            alignment,
            align: alignment
          });
        }
      }

      dispatch(tr);
      view.focus();
    });
  }

  function insertHorizontalRule() {
    if (!milkdownEditor) return;
    milkdownEditor.action((ctx) => {
      const view = ctx.get(editorViewCtx);
      const schema = ctx.get(schemaCtx);
      const { state, dispatch } = view;
      const { $from: from } = state.selection;
      const hrType = schema.nodes.hr || schema.nodes.horizontal_rule;
      if (!hrType) return;

      view.focus();
      const tr = state.tr;
      const currentBlock = from.parent;
      const isCurrentEmpty = currentBlock.type === schema.nodes.paragraph && currentBlock.content.size === 0;

      if (isCurrentEmpty) {
        const hr = hrType.create();
        const nextP = schema.nodes.paragraph.createAndFill()!;
        const start = from.before();
        const end = from.after();
        tr.replaceWith(start, end, [hr, nextP]);
        tr.setSelection(TextSelection.create(tr.doc, start + hr.nodeSize + 1));
      } else {
        const insertPos = from.after(1);
        const hr = hrType.create();
        const nextP = schema.nodes.paragraph.createAndFill()!;
        tr.insert(insertPos, [hr, nextP]);
        tr.setSelection(TextSelection.create(tr.doc, insertPos + hr.nodeSize + 1));
      }

      dispatch(tr.scrollIntoView());
    });
  }

  function insertImageNode(src: string, alt = 'Изображение') {
    if (!milkdownEditor || !src) return;
    milkdownEditor.action((ctx) => {
      const view = ctx.get(editorViewCtx);
      const schema = ctx.get(schemaCtx);
      view.focus();

      if (!schema.nodes.image || !schema.nodes.paragraph) return;
      const imageNode = schema.nodes.image.createAndFill({ src, alt });
      if (!imageNode) return;

      const { state, dispatch } = view;
      const tr = state.tr;
      const pWithImg = schema.nodes.paragraph.create(null, imageNode);

      const insertPos = state.selection.$from.after(state.selection.$from.depth);
      tr.insert(insertPos, pWithImg);
      dispatch(tr.scrollIntoView());
    });
  }

  function saveHeadingId(newId: string) {
    if (!milkdownEditor || !headingModalTarget) return;
    const targetPos = headingModalTarget.pos;

    milkdownEditor.action((ctx) => {
      const view = ctx.get(editorViewCtx);
      const { state, dispatch } = view;
      const node = state.doc.nodeAt(targetPos);
      if (!node || node.type.name !== 'heading') return;

      const cleanId = cleanHeadingId(newId);
      const headingText = node.textContent;
      const match = headingText.match(HEADING_ID_REGEX);

      const headingStart = targetPos + 1;
      const headingEnd = targetPos + node.nodeSize - 1;
      const tr = state.tr;

      if (match && match.index !== undefined) {
        const replaceFrom = headingStart + match.index;
        if (cleanId) {
          tr.replaceWith(replaceFrom, headingEnd, state.schema.text(` {#${cleanId}}`));
        } else {
          tr.delete(replaceFrom, headingEnd);
        }
      } else if (cleanId) {
        tr.insert(headingEnd, state.schema.text(` {#${cleanId}}`));
      }

      dispatch(tr);
      view.focus();
    });
  }

  function addTag() {
    const clean = tagInput.trim().replace(/^#/, '');
    if (clean && !tags.includes(clean)) {
      tags = [...tags, clean];
    }
    tagInput = '';
  }

  function removeTag(tagToRemove: string) {
    tags = tags.filter((t) => t !== tagToRemove);
  }

  async function handlePublishOrUpdate() {
    if (!title.trim()) {
      alert('Пожалуйста, укажите заголовок статьи');
      return;
    }

    if (!milkdownEditor) return;

    let content = '';
    milkdownEditor.action((ctx) => {
      const view = ctx.get(editorViewCtx);
      const serializer = ctx.get(serializerCtx);
      content = serializer(view.state.doc);
    });

    if (!content.trim()) {
      alert('Текст статьи не может быть пустым');
      return;
    }

    isPublishing = true;
    publishError = null;

    const isPublic = visibilityMode === 'public';

    try {
      if (editArticleId) {
        const updated = await api.articles.update(editArticleId, title.trim(), content, tags, isPublic);
        goto(`/a/${updated.id}`);
      } else {
        const created = await api.articles.publish(title.trim(), content, tags, isPublic);
        clearEditorContent();
        goto(`/a/${created.id}`);
      }
    } catch (err: any) {
      publishError = err.message;
    } finally {
      isPublishing = false;
    }
  }
</script>

<div class="max-w-4xl mx-auto px-4 py-8">
  <input 
    type="file" 
    bind:this={fileInput} 
    onchange={handleFileSelected} 
    accept="image/*" 
    class="hidden" 
  />

  <!-- Передаем настоящие обработчики -->
  <ToolbarComponent 
    {active}
    onExec={exec}
    onHeading={toggleHeading}
    onUnderline={toggleUnderline}
    onList={toggleList}
    onQuote={toggleQuote}
    onCodeBlock={toggleCodeBlock}
    onOpenImageDialog={() => (isImageDialogOpen = true)}
    onTable={execTable}
    onSetColAlign={setTableColumnAlignment}
    onInsertHr={insertHorizontalRule}
    undoCmd={undoCommand}
    redoCmd={redoCommand}
    boldCmd={toggleStrongCommand}
    italicCmd={toggleEmphasisCommand}
    strikeCmd={toggleStrikethroughCommand}
    inlineCodeCmd={toggleInlineCodeCommand}
    tableCmd={insertTableCommand}
    addRowFn={addRowAfter}
    deleteRowFn={deleteRow}
    addColumnFn={addColumnAfter}
    deleteColumnFn={deleteColumn}
    deleteTableFn={deleteTable}
  />

  <div class="relative min-h-[650px] rounded-3xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-8 md:p-12 shadow-sm">
    <div class="mb-5 p-3 rounded-2xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200/80 dark:border-neutral-800">
      <div class="text-xs font-semibold text-neutral-500 mb-2">Доступность статьи</div>
      <RadioGroup.Root bind:value={visibilityMode} class="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <RadioGroup.Item
          value="unlisted"
          class="flex items-start gap-2.5 p-3 rounded-xl border text-left cursor-pointer transition-all {visibilityMode === 'unlisted'
            ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/30'
            : 'border-neutral-200 dark:border-neutral-700 hover:bg-white dark:hover:bg-neutral-800'}"
        >
          <Link2 size={16} class="mt-0.5 shrink-0 {visibilityMode === 'unlisted' ? 'text-blue-600 dark:text-blue-400' : 'text-neutral-400'}" />
          <div>
            <div class="text-xs font-bold text-neutral-900 dark:text-neutral-100">Только по ссылке</div>
          </div>
        </RadioGroup.Item>

        <RadioGroup.Item
          value="public"
          class="flex items-start gap-2.5 p-3 rounded-xl border text-left cursor-pointer transition-all {visibilityMode === 'public'
            ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/30'
            : 'border-neutral-200 dark:border-neutral-700 hover:bg-white dark:hover:bg-neutral-800'}"
        >
          <Globe size={16} class="mt-0.5 shrink-0 {visibilityMode === 'public' ? 'text-blue-600 dark:text-blue-400' : 'text-neutral-400'}" />
          <div>
            <div class="text-xs font-bold text-neutral-900 dark:text-neutral-100">Для всех</div>
          </div>
        </RadioGroup.Item>
      </RadioGroup.Root>
    </div>

    {#if publishError}
      <div class="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-red-600 text-xs">
        {publishError}
      </div>
    {/if}

    <div class="flex items-start justify-between mb-4">
      <input
        type="text"
        bind:value={title}
        placeholder={$t('editor.titlePlaceholder')}
        class="w-full bg-transparent text-3xl md:text-4xl font-extrabold tracking-tight text-neutral-900 dark:text-neutral-50 placeholder:text-neutral-300 dark:placeholder:text-neutral-700 outline-none pb-2 mb-3 border-b border-neutral-100 dark:border-neutral-800/80"
      />
      
      <button
        type="button"
        onclick={handlePublishOrUpdate}
        disabled={isPublishing}
        class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium text-sm transition-colors shadow-sm"
      >
        {#if isPublishing}
          <span>{$t('editor.saving')}</span>
        {:else if editArticleId}
          <Check size={16} />
          <span>{$t('editor.save')}</span>
        {:else}
          <Send size={16} />
          <span>{$t('editor.publish')}</span>
        {/if}
      </button>
    </div>

    <!-- Поле управления тегами -->
    <div class="flex flex-wrap items-center gap-2 mb-6">
      {#each tags as tag (tag)}
        <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 text-xs font-medium">
          #{tag}
          <button type="button" onclick={() => removeTag(tag)} class="hover:text-red-500">
            <X size={12} />
          </button>
        </span>
      {/each}
      <div class="inline-flex items-center gap-1 text-neutral-400 text-xs">
        <TagIcon size={13} />
        <input 
          type="text"
          bind:value={tagInput}
          placeholder={$t('editor.tagsPlaceholder')}
          onkeydown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTag(); } }}
          class="bg-transparent outline-none text-xs text-neutral-800 dark:text-neutral-200 placeholder:text-neutral-400"
        />
      </div>
    </div>

    <div class="relative">
      {#if loading}
        <div class="absolute inset-0 flex items-center justify-center text-sm text-neutral-400">
          Загрузка редактора...
        </div>
      {/if}

      <div 
        bind:this={editorElement} 
        class="milkdown prose prose-neutral dark:prose-invert max-w-none focus:outline-none min-h-[400px]"
      ></div>
    </div>
  </div>
</div>

<HeadingIdDialog 
  bind:open={isHeadingDialogOpen}
  initialId={headingModalTarget?.currentId ?? ''}
  onSave={saveHeadingId}
  onClose={() => (headingModalTarget = null)}
/>

<ImageDialog 
  bind:open={isImageDialogOpen}
  onInsert={insertImageNode}
  onUploadClick={() => fileInput?.click()}
  onClose={() => {}}
/>