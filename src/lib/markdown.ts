export function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

export interface Heading {
  level: number;
  text: string;
  id: string;
}

/** Extract heading anchors from Markdown for table-of-contents / scroll-spy. */
export function extractHeadings(markdown: string): Heading[] {
  return markdown
    .split('\n')
    .map((l) => /^(#{1,3})\s+(.*)$/.exec(l))
    .filter((m): m is RegExpExecArray => Boolean(m))
    .map((m) => ({ level: m[1].length, text: m[2], id: slugify(m[2]) }));
}
