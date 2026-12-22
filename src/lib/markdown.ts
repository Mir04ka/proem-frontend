import { Marked } from 'marked';

export const HEADING_ID_REGEX = /(?:^|\s)\{#+([a-zA-Z0-9\-_:]+)\}*\s*$/;

export interface TocNode {
  id: string;
  text: string;
  level: number;
  children: TocNode[];
}

export interface RenderedMarkdown {
  html: string;
  toc: TocNode[];
  headingIds: string[];
}

const TRANSLIT_MAP: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'zh', з: 'z',
  и: 'i', і: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p',
  р: 'r', с: 's', т: 't', у: 'u', ў: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch',
  ш: 'sh', щ: 'shch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya'
};

function stripHtmlAndDecode(html: string): string {
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .trim();
}

function slugifyHeading(text: string): string {
  const lower = text.toLowerCase();
  let translit = '';
  for (const ch of lower) {
    translit += TRANSLIT_MAP[ch] ?? ch;
  }
  return translit
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9\-_:]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function buildTocTree(flat: Array<{ id: string; text: string; level: number }>): TocNode[] {
  const roots: TocNode[] = [];
  const stack: TocNode[] = [];

  for (const item of flat) {
    const node: TocNode = { ...item, children: [] };

    while (stack.length > 0 && stack[stack.length - 1].level >= node.level) {
      stack.pop();
    }

    if (stack.length === 0) {
      roots.push(node);
    } else {
      stack[stack.length - 1].children.push(node);
    }

    stack.push(node);
  }

  return roots;
}

export function renderMarkdownWithToc(content: string, anchorTitle = 'Link to section'): RenderedMarkdown {
  const flatHeadings: Array<{ id: string; text: string; level: number }> = [];
  const usedIds = new Map<string, number>();

  const makeUniqueId = (base: string): string => {
    const clean = base || `section-${flatHeadings.length + 1}`;
    const count = usedIds.get(clean) ?? 0;
    usedIds.set(clean, count + 1);
    return count === 0 ? clean : `${clean}-${count + 1}`;
  };

  const marked = new Marked({
    gfm: true,
    breaks: false
  });

  marked.use({
    renderer: {
      heading({ tokens, depth }) {
        const rawHtml = this.parser.parseInline(tokens);
        const match = rawHtml.match(HEADING_ID_REGEX);

        const cleanHtml = match
          ? rawHtml.replace(HEADING_ID_REGEX, '').trim()
          : rawHtml.trim();

        const plainText = stripHtmlAndDecode(cleanHtml);
        const baseId =
          match && match[1]
            ? match[1].toLowerCase().trim()
            : slugifyHeading(plainText);

        const id = makeUniqueId(baseId);

        if (plainText) {
          flatHeadings.push({ id, text: plainText, level: depth });
        }

        const safeTitle = anchorTitle.replace(/"/g, '&quot;');
        const hasInnerLink = /<a\s/i.test(cleanHtml);
        const inner = hasInnerLink
          ? cleanHtml
          : `<a href="#${id}" class="heading-link" title="${safeTitle}">${cleanHtml}</a>`;

        return `<h${depth} id="${id}">${inner}</h${depth}>`;
      }
    }
  });

  const html = marked.parse(content) as string;

  return {
    html,
    toc: buildTocTree(flatHeadings),
    headingIds: flatHeadings.map((h) => h.id)
  };
}

export function renderMarkdown(content: string): string {
  return renderMarkdownWithToc(content).html;
}