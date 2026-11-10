import { $prose as prosePlugin } from '@milkdown/kit/utils';
import { keymap } from '@milkdown/kit/prose/keymap';
import { TextSelection, NodeSelection, Selection } from '@milkdown/kit/prose/state';
import { HEADING_ID_REGEX } from './heading-id';

function isImageBlock(node: any): boolean {
  if (!node) return false;
  if (node.type.name === 'image') return true;
  if (node.type.name === 'paragraph' && node.childCount === 1 && node.firstChild?.type.name === 'image') {
    return true;
  }
  return false;
}

export const customKeymap = prosePlugin(() => {
  return keymap({
    Tab: (state, dispatch) => {
      const { $from: resolvedFrom, $to: resolvedTo } = state.selection;
      if (resolvedFrom.parent.type.name === 'code_block') {
        if (dispatch) dispatch(state.tr.insertText('  ', resolvedFrom.pos, resolvedTo.pos).scrollIntoView());
        return true;
      }
      return false;
    },

    Backspace: (state, dispatch) => {
      const { $from, empty } = state.selection;
      if (!empty) return false;

      // 1. Курсор на пустой строке сразу ПОД картинкой: удаляем эту пустую строку
      if ($from.parent.type.name === 'paragraph' && $from.parent.content.size === 0) {
        const beforePos = $from.before(1);
        if (beforePos > 0) {
          const prevNode = state.doc.resolve(beforePos).nodeBefore;
          if (isImageBlock(prevNode)) {
            if (dispatch) {
              const tr = state.tr.delete($from.before(1), $from.after(1));
              const prevBlockPos = beforePos - prevNode!.nodeSize;
              // Ставим курсор в блок над картинкой или выделяем саму картинку
              const targetSel = Selection.findFrom(tr.doc.resolve(Math.max(0, prevBlockPos)), -1, true);
              if (targetSel) {
                tr.setSelection(targetSel);
              }
              dispatch(tr.scrollIntoView());
              return true;
            }
            return true;
          }
        }
      }

      // 2. Если курсор внутри блока картинки после неё — не удаляем картинку случайно, а выделяем её
      if ($from.parent.type.name === 'paragraph' && isImageBlock($from.parent) && $from.parentOffset > 0) {
        if (dispatch) {
          const imgPos = $from.start();
          dispatch(state.tr.setSelection(NodeSelection.create(state.doc, imgPos)));
          return true;
        }
        return true;
      }

      return false;
    },

    Enter: (state, dispatch) => {
      const { $from, empty } = state.selection;
      if (!empty) return false;

      if ($from.parent.type.name === 'heading') {
        const text = $from.parent.textContent;
        const match = text.match(HEADING_ID_REGEX);
        const headingContentEnd = match && match.index !== undefined ? match.index : text.length;

        if ($from.parentOffset >= headingContentEnd) {
          if (dispatch) {
            const afterPos = $from.after(1);
            const p = state.schema.nodes.paragraph.createAndFill();
            if (p) {
              const tr = state.tr.insert(afterPos, p);
              tr.setSelection(TextSelection.create(tr.doc, afterPos + 1));
              dispatch(tr.scrollIntoView());
              return true;
            }
          }
          return true;
        }
      }

      return false;
    },

    'Mod-Enter': (state, dispatch) => {
      const { $from: resolvedFrom } = state.selection;
      const after = resolvedFrom.after(1);
      if (dispatch) {
        const p = state.schema.nodes.paragraph.createAndFill();
        if (p) {
          const tr = state.tr.insert(after, p);
          tr.setSelection(TextSelection.create(tr.doc, after + 1));
          dispatch(tr.scrollIntoView());
          return true;
        }
      }
      return false;
    },

    ArrowDown: (state, dispatch) => {
      const { selection } = state;

      if (selection instanceof NodeSelection && (selection.node.type.name === 'image' || isImageBlock(selection.node))) {
        const afterImg = selection.$to.after(1);
        if (afterImg < state.doc.content.size) {
          const nextSel = Selection.findFrom(state.doc.resolve(afterImg), 1, true);
          if (nextSel && dispatch) {
            dispatch(state.tr.setSelection(nextSel).scrollIntoView());
            return true;
          }
        } else if (dispatch) {
          const p = state.schema.nodes.paragraph.createAndFill()!;
          const tr = state.tr.insert(state.doc.content.size, p);
          tr.setSelection(TextSelection.create(tr.doc, state.doc.content.size + 1));
          dispatch(tr.scrollIntoView());
          return true;
        }
      }

      if (selection instanceof TextSelection) {
        const { $from } = selection;

        if (isImageBlock($from.parent)) {
          const afterPos = $from.after(1);
          if (afterPos < state.doc.content.size) {
            const nextSel = Selection.findFrom(state.doc.resolve(afterPos), 1, true);
            if (nextSel && dispatch) {
              dispatch(state.tr.setSelection(nextSel).scrollIntoView());
              return true;
            }
          } else if (dispatch) {
            const p = state.schema.nodes.paragraph.createAndFill()!;
            const tr = state.tr.insert(state.doc.content.size, p);
            tr.setSelection(TextSelection.create(tr.doc, state.doc.content.size + 1));
            dispatch(tr.scrollIntoView());
            return true;
          }
        }

        const isAtEndOfBlock = $from.parentOffset === $from.parent.content.size;
        if (isAtEndOfBlock) {
          const nextBlockPos = $from.after(1);
          if (nextBlockPos < state.doc.content.size) {
            const nextNode = state.doc.nodeAt(nextBlockPos);
            if (isImageBlock(nextNode)) {
              const afterImgPos = nextBlockPos + nextNode!.nodeSize;
              if (afterImgPos < state.doc.content.size) {
                const targetSel = Selection.findFrom(state.doc.resolve(afterImgPos), 1, true);
                if (targetSel && dispatch) {
                  dispatch(state.tr.setSelection(targetSel).scrollIntoView());
                  return true;
                }
              } else if (dispatch) {
                const p = state.schema.nodes.paragraph.createAndFill()!;
                const tr = state.tr.insert(state.doc.content.size, p);
                tr.setSelection(TextSelection.create(tr.doc, state.doc.content.size + 1));
                dispatch(tr.scrollIntoView());
                return true;
              }
            }
          }
        }

        if ($from.parent.type.name === 'heading' && $from.after(1) >= state.doc.content.size && isAtEndOfBlock) {
          if (dispatch) {
            const p = state.schema.nodes.paragraph.createAndFill()!;
            const tr = state.tr.insert(state.doc.content.size, p);
            tr.setSelection(TextSelection.create(tr.doc, state.doc.content.size + 1));
            dispatch(tr.scrollIntoView());
            return true;
          }
        }
      }

      return false;
    },

    ArrowUp: (state, dispatch) => {
      const { selection } = state;

      if (selection instanceof NodeSelection && (selection.node.type.name === 'image' || isImageBlock(selection.node))) {
        const beforeImg = selection.$from.before(1);
        if (beforeImg > 0) {
          const prevSel = Selection.findFrom(state.doc.resolve(beforeImg), -1, true);
          if (prevSel && dispatch) {
            dispatch(state.tr.setSelection(prevSel).scrollIntoView());
            return true;
          }
        } else if (dispatch) {
          const p = state.schema.nodes.paragraph.createAndFill()!;
          const tr = state.tr.insert(0, p);
          tr.setSelection(TextSelection.create(tr.doc, 1));
          dispatch(tr.scrollIntoView());
          return true;
        }
      }

      if (selection instanceof TextSelection) {
        const { $from } = selection;

        if (isImageBlock($from.parent)) {
          const beforePos = $from.before(1);
          if (beforePos > 0) {
            const prevSel = Selection.findFrom(state.doc.resolve(beforePos), -1, true);
            if (prevSel && dispatch) {
              dispatch(state.tr.setSelection(prevSel).scrollIntoView());
              return true;
            }
          } else if (dispatch) {
            const p = state.schema.nodes.paragraph.createAndFill()!;
            const tr = state.tr.insert(0, p);
            tr.setSelection(TextSelection.create(tr.doc, 1));
            dispatch(tr.scrollIntoView());
            return true;
          }
        }

        const isAtStartOfBlock = $from.parentOffset === 0;
        if (isAtStartOfBlock) {
          const currentBlockPos = $from.before(1);
          if (currentBlockPos > 0) {
            const prevNode = state.doc.resolve(currentBlockPos).nodeBefore;
            if (isImageBlock(prevNode)) {
              const beforeImgPos = currentBlockPos - prevNode!.nodeSize;
              if (beforeImgPos > 0) {
                const targetSel = Selection.findFrom(state.doc.resolve(beforeImgPos), -1, true);
                if (targetSel && dispatch) {
                  dispatch(state.tr.setSelection(targetSel).scrollIntoView());
                  return true;
                }
              } else if (dispatch) {
                const p = state.schema.nodes.paragraph.createAndFill()!;
                const tr = state.tr.insert(0, p);
                tr.setSelection(TextSelection.create(tr.doc, 1));
                dispatch(tr.scrollIntoView());
                return true;
              }
            }
          }
        }
      }

      return false;
    }
  });
});