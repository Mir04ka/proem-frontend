import { $mark as createMark, $remark as createRemark } from '@milkdown/kit/utils';

export const remarkUnderlinePlugin = createRemark('remarkUnderline', () => () => {
  return (tree: any) => {
    const transformChildren = (children: any[]): any[] => {
      const result: any[] = [];

      for (let i = 0; i < children.length; i++) {
        const child = children[i];

        if (child?.type === 'html' && /^<u>$/i.test(String(child.value ?? '').trim())) {
          const inner: any[] = [];
          let closed = false;
          let j = i + 1;

          for (; j < children.length; j++) {
            const next = children[j];
            if (next?.type === 'html' && /^<\/u>$/i.test(String(next.value ?? '').trim())) {
              closed = true;
              break;
            }
            inner.push(next);
          }

          if (closed) {
            result.push({
              type: 'underline',
              children: transformChildren(inner)
            });
            i = j;
            continue;
          }
        }

        if (Array.isArray(child?.children)) {
          child.children = transformChildren(child.children);
        }
        result.push(child);
      }

      return result;
    };

    if (Array.isArray(tree?.children)) {
      tree.children = transformChildren(tree.children);
    }
  };
});

export const underlineMark = createMark('underline', () => ({
  parseDOM: [
    { tag: 'u' },
    { style: 'text-decoration=underline' }
  ],
  toDOM: () => ['u', 0],
  parseMarkdown: {
    match: (node) => node.type === 'underline',
    runner: (state, node, type) => {
      state.openMark(type);
      state.next(node.children);
      state.closeMark(type);
    }
  },
  toMarkdown: {
    match: (mark) => mark.type.name === 'underline',
    runner: (state, mark) => {
      state.withMark(mark, 'underline');
    }
  }
}));