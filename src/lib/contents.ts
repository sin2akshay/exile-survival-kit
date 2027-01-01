// The "On this page" list of a long guide: its section headings and method sections, in page order.
export function contentsOf(body: string, headings: { depth: number; slug: string; text: string }[], wanted?: boolean) {
  const h2 = headings.filter((h) => h.depth === 2);
  let at = 0;
  const items = [...body.matchAll(/^## .*$|<Method id="([^"]+)" title="([^"]+)"/gm)]
    .map((m) => (m[1] ? { slug: m[1], text: m[2] } : h2[at++]))
    .filter(Boolean) as { slug: string; text: string }[];
  // Headings added by the page itself (References) come after the last one in the text.
  items.push(...h2.slice(at));
  const long = items.length >= 4 && body.length >= 6000;
  return (wanted ?? long) ? items : [];
}
