import { useMemo, useState } from "preact/hooks";

export interface Row { title: string; href: string; tier: string; investment: string; speed: string; risk: string; build: string; summary: string }
const ORDER: Record<string, number> = { S: 0, A: 1, B: 2, C: 3, low: 0, medium: 1, high: 2, slow: 2, fast: 0 };

export default function FarmTable({ rows }: { rows: Row[] }) {
  const [inv, setInv] = useState("");
  const [risk, setRisk] = useState("");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<keyof Row>("tier");
  const [dir, setDir] = useState(1);
  const shown = useMemo(() => {
    const f = rows.filter((r) => (!inv || r.investment === inv) && (!risk || r.risk === risk) &&
      (!q || (r.title + r.summary + r.build).toLowerCase().includes(q.toLowerCase())));
    const key = (r: Row) => ORDER[String(r[sort])] ?? String(r[sort]);
    return [...f].sort((a, b) => (key(a) > key(b) ? 1 : key(a) < key(b) ? -1 : 0) * dir);
  }, [rows, inv, risk, q, sort, dir]);
  const th = (k: keyof Row, label: string) => (
    <th data-sort onClick={() => (k === sort ? setDir(-dir) : (setSort(k), setDir(1)))}>
      {label}{sort === k ? (dir === 1 ? " ▲" : " ▼") : ""}
    </th>
  );
  const sel = (v: string, set: (s: string) => void, label: string, opts: string[]) => (
    <select value={v} onChange={(e) => set((e.target as HTMLSelectElement).value)} aria-label={label}>
      <option value="">{label}: any</option>{opts.map((o) => <option value={o}>{o}</option>)}
    </select>
  );
  return (
    <div>
      <div class="filters">
        <input type="search" placeholder="Filter strategies…" value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} />
        {sel(inv, setInv, "Investment", ["low", "medium", "high"])}
        {sel(risk, setRisk, "Risk", ["low", "medium", "high"])}
      </div>
      <table>
        <thead><tr>{th("title", "Strategy")}{th("tier", "Tier")}{th("investment", "Investment")}{th("speed", "Speed")}{th("risk", "Risk")}<th>Build needs</th></tr></thead>
        <tbody>
          {shown.map((r) => (
            <tr><td><a href={r.href}>{r.title}</a></td><td><span class={`tier ${r.tier}`}>{r.tier}</span></td>
              <td>{r.investment}</td><td>{r.speed}</td><td>{r.risk}</td><td class="meta">{r.build}</td></tr>
          ))}
          {!shown.length && <tr><td colSpan={6} class="meta">No strategies match.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
