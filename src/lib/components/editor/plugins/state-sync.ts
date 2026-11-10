import { $prose as prosePlugin } from '@milkdown/kit/utils';
import { Plugin as ProsePlugin, PluginKey, type EditorState } from '@milkdown/kit/prose/state';
import type { ActiveStyles } from '../types';

export function createStateSyncPlugin(
  onStateChange: (active: ActiveStyles) => void,
  onDocChange?: () => void
) {
  return prosePlugin(() => {
    return new ProsePlugin({
      key: new PluginKey('state_sync_plugin'),
      view() {
        return {
          update(view, prevState) {
            onStateChange(computeActiveStyles(view.state));

            // Если контент документа изменился — вызываем событие для автосохранения
            if (onDocChange && prevState && !prevState.doc.eq(view.state.doc)) {
              onDocChange();
            }
          }
        };
      }
    });
  });
}

export function computeActiveStyles(state: EditorState): ActiveStyles {
  const { from, to, $from: resolvedFrom, empty } = state.selection;
  const { schema } = state;

  const isMarkActive = (type: any) => {
    if (!type) return false;
    if (empty) {
      const marks = state.storedMarks || resolvedFrom.marks();
      return Boolean(type.isInSet(marks));
    }
    return state.doc.rangeHasMark(from, to, type);
  };

  const codeType =
    schema.marks.code_inline ||
    schema.marks.codeInline ||
    schema.marks.inline_code ||
    schema.marks.inlineCode ||
    schema.marks.code ||
    Object.values(schema.marks).find((m) => m.name.toLowerCase().includes('code'));

  const isCodeActive = () => {
    if (!codeType) return false;
    if (empty) {
      if (state.storedMarks) return Boolean(codeType.isInSet(state.storedMarks));
      if (codeType.isInSet(resolvedFrom.marks())) return true;
      const beforeMarks = resolvedFrom.nodeBefore?.marks;
      if (beforeMarks && codeType.isInSet(beforeMarks)) return true;
      const afterMarks = resolvedFrom.nodeAfter?.marks;
      if (afterMarks && codeType.isInSet(afterMarks)) return true;
      return false;
    }
    return state.doc.rangeHasMark(from, to, codeType);
  };

  const emType = schema.marks.emphasis || schema.marks.em;
  const node = resolvedFrom.parent;

  let inQuote = false;
  let inBullet = false;
  let inOrdered = false;
  let inTable = false;
  let tableColAlign: 'left' | 'center' | 'right' | null = null;

  for (let d = resolvedFrom.depth; d > 0; d--) {
    const ancestor = resolvedFrom.node(d);
    if (ancestor.type === schema.nodes.blockquote) inQuote = true;
    if (ancestor.type === schema.nodes.bullet_list) inBullet = true;
    if (ancestor.type === schema.nodes.ordered_list) inOrdered = true;
    if (ancestor.type.name === 'table') inTable = true;
    if (ancestor.type.name === 'table_cell' || ancestor.type.name === 'table_header') {
      tableColAlign = ancestor.attrs.alignment || ancestor.attrs.align || 'left';
    }
  }

  const isHeading = node.type === schema.nodes.heading;

  return {
    bold: isMarkActive(schema.marks.strong),
    italic: isMarkActive(emType),
    underline: isMarkActive(schema.marks.underline),
    strike: isMarkActive(schema.marks.strike_through),
    code: isCodeActive(),
    h1: isHeading && node.attrs.level === 1,
    h2: isHeading && node.attrs.level === 2,
    h3: isHeading && node.attrs.level === 3,
    codeBlock: node.type === schema.nodes.code_block,
    quote: inQuote,
    bulletList: inBullet,
    orderedList: inOrdered,
    table: inTable,
    tableColAlign: inTable ? (tableColAlign || 'left') : null
  };
}