// Shows the game's orb icons wherever an amount of currency is written ("40 Divines", "8 ex", "2 Chaos").
// The unit word stays in the markup, visually hidden, for screen readers, copying and site search.
const UNIT = /(?<=\d[k+]?|<0\.01)(\s+)(Divine Orbs?|Divines?|divines?|div|Exalted Orbs?|Exalts?|exalts?|ex|Chaos Orbs?|Chaos|chaos|c)(?![\w'’-])(?!\s+(?:Orbs?|Flux|Shards?|Resist\w*|res|[Dd]amage)\b)/g;

const kind = (word: string) => (/^d/i.test(word) ? "divine" : /^e/i.test(word) ? "exalted" : "chaos");
const NAME = { divine: "Divine Orb", exalted: "Exalted Orb", chaos: "Chaos Orb" };
const src = (k: string) => `${import.meta.env.BASE_URL.replace(/\/$/, "")}/img/currency/${k}.png`;

export type Part = string | { word: string; src: string; name: string };

export function moneyParts(text: string): Part[] {
  const out: Part[] = [];
  let at = 0;
  for (const m of text.matchAll(UNIT)) {
    const k = kind(m[2]);
    out.push(text.slice(at, m.index) + " ", { word: m[2], src: src(k), name: NAME[k] });
    at = m.index + m[0].length;
  }
  out.push(text.slice(at));
  return out;
}

/** For HTML text (already escaped): the same string with each unit word swapped for its icon. */
export const moneyHtml = (text: string) =>
  moneyParts(text)
    .map((p) => (typeof p === "string" ? p : `<span class="orb" title="${p.name}"><img src="${p.src}" alt=""><span class="sr">${p.word}</span></span>`))
    .join("");

const SKIP = new Set(["head", "script", "style", "title", "code", "pre", "textarea", "option", "svg", "astro-island"]);

/** Applies moneyHtml to the visible text of a whole page, leaving tags, attributes and islands alone. */
export function moneyPage(html: string) {
  let skip = 0;
  return html
    .split(/(<!--[\s\S]*?-->|<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>|<(?:"[^"]*"|'[^']*'|[^<>"'])*>)/)
    .map((chunk, i) => {
      if (i % 2 === 0) return skip ? chunk : moneyHtml(chunk);
      const tag = /^<(\/?)([\w-]+)/.exec(chunk);
      if (tag && SKIP.has(tag[2].toLowerCase()) && !/^<(script|style)\b[\s\S]*<\/\1>$/i.test(chunk) && !chunk.endsWith("/>")) skip += tag[1] ? -1 : 1;
      return chunk;
    })
    .join("");
}
