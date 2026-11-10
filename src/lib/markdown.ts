import { Marked } from 'marked';

// Регулярное выражение для поиска {#anchor-id} в конце заголовка
export const HEADING_ID_REGEX = /(?:^|\s)\{#+([a-zA-Z0-9\-_:]+)\}*\s*$/;

export function renderMarkdown(content: string): string {
  const marked = new Marked({
    gfm: true,
    breaks: false
  });

  marked.use({
    renderer: {
      heading({ tokens, depth }) {
        const rawText = this.parser.parseInline(tokens);
        const match = rawText.match(HEADING_ID_REGEX);

        if (match && match[1]) {
          const id = match[1].toLowerCase().trim();
          const cleanText = rawText.replace(HEADING_ID_REGEX, '').trim();

          return `
            <h${depth} id="${id}" class="group relative flex items-center">
              <span>${cleanText}</span>
              <a href="#${id}" class="heading-anchor opacity-0 group-hover:opacity-100 transition-opacity ml-2 text-blue-500 font-mono text-sm no-underline select-none" title="Ссылка на этот раздел" aria-label="Якорь">#</a>
            </h${depth}>
          `;
        }

        return `<h${depth}>${rawText}</h${depth}>`;
      }
    }
  });

  return marked.parse(content) as string;
}