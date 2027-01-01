// The in-game style tooltip shown when a currency icon (or the name beside it) is hovered or tapped.
// One listener on the page covers every icon, including ones drawn later by islands and search.
// Text: src/data/item-tips.json (scripts/kb/build_tips.py), loaded on first use.
// Resource icons with no written name (Gold, Supplies, Power) show just their name the same way.

type Tip = { n: string; b?: string; r: string; g: [string, string][][] };

const ICON = /\/img\/currency\/([a-z0-9-]+)\.png/;
// the element that stands for an icon: hovering anywhere on it counts
const HOLDER = ".orb,.cur,.dr,.tk,.tile";

let tips: Promise<Record<string, Tip>> | undefined;
const load = () => (tips ??= import("../data/item-tips.json").then((m) => m.default as unknown as Record<string, Tip>));

let box: HTMLDivElement | undefined;
let anchor: Element | null = null;
let wait = 0;
let titles: [Element, string][] = [];

function find(from: EventTarget | null) {
  if (!(from instanceof Element) || from.closest(".itip,.brand")) return null;
  // the Factions page draws its own labels for these
  const res = from.closest(".res[data-tip]");
  if (res && !res.closest(".fx")) return { el: res, slug: "", label: res.getAttribute("data-tip")! };
  const el = from.closest(HOLDER) ?? (from.matches("img") ? from : null);
  if (!el) return null;
  const img = el.matches("img") ? (el as HTMLImageElement) : el.querySelector("img");
  const slug = img && ICON.exec(img.getAttribute("src") ?? "")?.[1];
  return slug ? { el, slug, label: "" } : null;
}

const node = (cls: string, text = "") => {
  const d = document.createElement("div");
  d.className = cls;
  if (text) d.textContent = text;
  return d;
};

/** [word] marks a game keyword, drawn underlined as in the game. */
function rich(cls: string, text: string) {
  const d = node(cls);
  text.split(/\[([^\[\]]*(?:\[[^\]]*\][^\[\]]*)*)\]/).forEach((part, i) => {
    if (!part) return;
    if (i % 2 === 0) return d.append(part);
    const k = document.createElement("span");
    k.className = "itip-k";
    k.textContent = part.replace(/[[\]]/g, "");
    d.append(k);
  });
  return d;
}

function draw(t: Tip) {
  box!.className = `itip r-${t.r === "unique" || t.r === "gem" ? t.r : "currency"}`;
  const head = node("itip-head", t.n);
  if (t.b && t.r === "unique") head.append(node("itip-base", t.b));
  const body = node("itip-body");
  for (const group of t.g) {
    const block = node("itip-block");
    for (const [kind, text] of group) {
      // the game shows the stack as "Stack Size: n/max"; only the maximum means anything here
      block.append(rich(`itip-${kind}`, text.replace(/^Stack Size: \d+ \/ /, "Stack Size: ")));
    }
    body.append(block);
  }
  box!.replaceChildren(head, ...(t.g.length ? [body] : []));
}

function place(el: Element) {
  if (matchMedia("(max-width:560px)").matches) { box!.style.left = box!.style.top = ""; return; }
  const r = el.getBoundingClientRect(), w = box!.offsetWidth, h = box!.offsetHeight, gap = 8;
  const x = Math.min(Math.max(gap, r.left + r.width / 2 - w / 2), document.documentElement.clientWidth - w - gap);
  const below = r.bottom + gap + h <= innerHeight || r.top - gap - h < 0;
  box!.style.left = `${x}px`;
  box!.style.top = `${below ? Math.max(gap, Math.min(r.bottom + gap, innerHeight - h - gap)) : r.top - gap - h}px`;
}

function hide() {
  clearTimeout(wait);
  anchor = null;
  for (const [el, title] of titles) el.setAttribute("title", title);
  titles = [];
  box?.remove();
}

async function show(el: Element, slug: string, label = "") {
  hide();
  anchor = el;
  const t: Tip | undefined = label ? { n: label, r: "currency", g: [] } : (await load().catch(() => undefined))?.[slug];
  if (!t || anchor !== el || !el.isConnected) return;
  // the browser's own title bubble would cover the tooltip
  for (let p: Element | null = el; p; p = p.parentElement) {
    const title = p.getAttribute("title");
    if (title) { titles.push([p, title]); p.removeAttribute("title"); }
  }
  box ??= node("itip") as HTMLDivElement;
  box.setAttribute("role", "tooltip");
  box.setAttribute("popover", "manual"); // top layer, so it also shows over the search window
  draw(t);
  (el.closest("dialog[open]") ?? document.body).append(box);
  box.showPopover?.();
  place(el);
}

export function itemTips() {
  addEventListener("pointerover", (e) => {
    if (e.pointerType === "touch") return;
    const hit = find(e.target);
    if (hit?.el === anchor) return;
    if (anchor) hide();
    if (hit) { anchor = hit.el; wait = window.setTimeout(show, 80, hit.el, hit.slug, hit.label); }
  });
  // a tap opens it on phones; inside a link or a control the tap keeps doing what it did before
  addEventListener("click", (e) => {
    if ((e as PointerEvent).pointerType !== "touch") return;
    const hit = find(e.target);
    if (!hit || hit.el === anchor || hit.el.closest("a,button,summary,label,[role=option]")) return hide();
    show(hit.el, hit.slug, hit.label);
  });
  addEventListener("scroll", hide, { capture: true, passive: true });
  addEventListener("keydown", (e) => { if (e.key === "Escape") hide(); });
}
