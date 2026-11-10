import { $mark as createMark } from '@milkdown/kit/utils';

export const underlineMark = createMark('underline', () => ({
  parseDOM: [
    { tag: 'u' },
    { style: 'text-decoration=underline' }
  ],
  toDOM: () => ['u', 0],
  parseMarkdown: {
    match: () => false,
    runner: () => {}
  },
  toMarkdown: {
    match: () => false,
    runner: () => {}
  }
}));