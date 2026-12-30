/** Website pages are stored as HTML or plain text. The apps show them as headings and paragraphs, and run nothing from them. */
export function htmlBlocks(html: string): { heading: boolean; text: string }[] {
  const names: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', ndash: '–', mdash: ', ', bull: '•' };
  const clean = (part: string) =>
    part.replace(/<[^>]*>/g, ' ')
      .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Math.min(Number(n), 0x10ffff)))
      .replace(/&([a-z]+);/gi, (all, n: string) => names[n.toLowerCase()] ?? all)
      .replace(/[ \t\n\r]+/g, ' ').trim();
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
    .replace(/<h[1-6][^>]*>/gi, '\n\n\u0001').replace(/<\/(h[1-6]|p|div|ul|ol)>/gi, '\n\n').replace(/<li[^>]*>/gi, '\n\n• ').replace(/<br\s*\/?>/gi, '\n\n')
    .split(/\n\s*\n/)
    .map((part) => ({ heading: part.includes('\u0001'), text: clean(part.replace(/\u0001/g, '')) }))
    .filter((b) => b.text && b.text !== '•');
}

/** The page editor uses plain text: a blank line starts a paragraph, "# " a heading and "• " or "- " a list item. */
export const htmlToText = (html: string) => htmlBlocks(html).map((b) => (b.heading ? `# ${b.text}` : b.text)).join('\n\n');
export function textToHtml(text: string): string {
  const safe = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const blocks = text.split('\n').reduce<string[]>((all, line) => {
    const t = line.trim();
    if (!t) return [...all, ''];
    if (/^(#|•|-)\s/.test(t)) return [...all, t, ''];
    const last = all.at(-1);
    return last ? [...all.slice(0, -1), `${last} ${t}`] : [...all, t];
  }, ['']).filter(Boolean);
  return blocks
    .map((b) => (b.startsWith('# ') ? `<h2>${safe(b.slice(2).trim())}</h2>` : /^[•-]\s/.test(b) ? `<ul><li>${safe(b.slice(1).trim())}</li></ul>` : `<p>${safe(b)}</p>`))
    .join('\n').replace(/<\/ul>\n<ul>/g, '\n');
}
