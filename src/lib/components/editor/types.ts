export interface ActiveStyles {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
  code: boolean;
  h1: boolean;
  h2: boolean;
  h3: boolean;
  quote: boolean;
  bulletList: boolean;
  orderedList: boolean;
  codeBlock: boolean;
  table: boolean;
  tableColAlign: 'left' | 'center' | 'right' | null;
}

export interface HeadingIdModalTarget {
  pos: number;
  currentId: string;
}