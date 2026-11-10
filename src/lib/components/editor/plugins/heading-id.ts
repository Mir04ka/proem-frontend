import { $prose as prosePlugin } from '@milkdown/kit/utils';
import { Plugin as ProsePlugin, PluginKey } from '@milkdown/kit/prose/state';
import { Decoration, DecorationSet } from '@milkdown/kit/prose/view';

export const HEADING_ID_REGEX = /(?:^|\s)\{#+([a-zA-Z0-9\-_:]+)\}*\s*$/;

export function cleanHeadingId(id: string): string {
  return id
    .replace(/[{}]/g, '')
    .replace(/^#+/, '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_:]/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function createHeadingIdPlugin(onOpenDialog: (pos: number, currentId: string) => void) {
  return prosePlugin(() => {
    return new ProsePlugin({
      key: new PluginKey('heading_id_plugin'),
      props: {
        decorations(state) {
          const { doc, schema } = state;
          const decorations: Decoration[] = [];

          doc.descendants((node, pos) => {
            if (node.type === schema.nodes.heading) {
              const text = node.textContent;
              const match = text.match(HEADING_ID_REGEX);

              if (match && match.index !== undefined) {
                const customId = cleanHeadingId(match[1]);
                const fullMatch = match[0];

                decorations.push(
                  Decoration.node(pos, pos + node.nodeSize, {
                    id: customId,
                    'data-heading-id': customId
                  })
                );

                const leadingSpace = fullMatch.startsWith(' ') ? 1 : 0;
                const matchStart = pos + 1 + match.index + leadingSpace;
                const matchEnd = pos + 1 + match.index + fullMatch.length;

                // Скрываем синтаксис {#id} через zero-size inline
                decorations.push(
                  Decoration.inline(matchStart, matchEnd, {
                    class: 'heading-id-raw-syntax'
                  })
                );

                // Кнопка с установленным ID: #id
                decorations.push(
                  Decoration.widget(
                    matchStart,
                    () => {
                      const btn = document.createElement('button');
                      btn.type = 'button';
                      btn.contentEditable = 'false';
                      btn.className = 'heading-id-btn has-id not-prose';
                      btn.textContent = `#${customId}`;
                      btn.title = 'Редактировать якорь заголовка';
                      btn.addEventListener('mousedown', (e) => e.preventDefault());
                      btn.addEventListener('click', (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        onOpenDialog(pos, customId);
                      });
                      return btn;
                    },
                    { side: -1, stopEvent: () => true }
                  )
                );
              } else {
                // Кнопка для добавления ID: просто #
                decorations.push(
                  Decoration.widget(
                    pos + node.nodeSize - 1,
                    () => {
                      const btn = document.createElement('button');
                      btn.type = 'button';
                      btn.contentEditable = 'false';
                      btn.className = 'heading-id-btn no-id not-prose';
                      btn.textContent = '#';
                      btn.title = 'Добавить ID якоря к заголовку';
                      btn.addEventListener('mousedown', (e) => e.preventDefault());
                      btn.addEventListener('click', (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        onOpenDialog(pos, '');
                      });
                      return btn;
                    },
                    { side: -1, stopEvent: () => true }
                  )
                );
              }
            }
          });

          return DecorationSet.create(doc, decorations);
        }
      }
    });
  });
}