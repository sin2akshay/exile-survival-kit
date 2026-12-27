import { useMemo, useState } from "preact/hooks";
import { COL, owned, FACTIONS, ago, hoursSince, softness, type Castle, type Faction, type Graph, power } from "../lib/castles";
import { accountName, accountTag, castleName, garrisonPct, pct, sector, tiers } from "../lib/castle-view";
import { Crest, Diamond } from "./CastleBits";
import "../styles/castle-board.css";

export interface BoardProps { cs: Castle[]; g: Graph; clock: number; art: string; me: Faction | null; sel: number | null; onShow: (i: number) => void }
const SORTS = [["weak", "Weakest first"], ["strong", "Strongest"], ["garrison", "Biggest garrison"], ["new", "Newest"], ["old", "Longest held"], ["name", "Name"]] as const;
type SortKey = (typeof SORTS)[number][0];
const STEP = 16;

export default function CastleBoard({ cs, g, clock, art, me, sel, onShow }: BoardProps) {
  const [f, setF] = useState<Faction | null>(null);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<SortKey>("weak");
  const [front, setFront] = useState(false);
  const [mineOnly, setMineOnly] = useState(false);
  const [shown, setShown] = useState(STEP);
  const foes = (c: Castle) => g.nb(c).filter((n) => n.faction !== c.faction).length;
  const counts = Object.fromEntries(FACTIONS.map((x) => [x, cs.filter((c) => c.faction === x && owned(c)).length])) as Record<Faction, number>;

  const tier = useMemo(() => tiers(cs), [cs]);
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    const key = (c: Castle) => sort === "weak" ? -softness(c) : sort === "strong" ? softness(c) : sort === "garrison" ? -c.commanders : sort === "new" ? hoursSince(c.captured, clock) : sort === "old" ? -hoursSince(c.captured, clock) : castleName(c).toLowerCase();
    return cs.filter((c) => (!f || c.faction === f) && (!front || foes(c) > 0) && (!mineOnly || c.faction === me) && (!s || `${castleName(c)} ${c.account} ${c.index} ${c.faction}`.toLowerCase().includes(s)))
      .sort((a, b) => { const x = key(a), y = key(b); return x < y ? -1 : x > y ? 1 : a.index - b.index; });
  }, [cs, f, q, sort, front, mineOnly, me, clock]);

  return (
    <section class="cb" aria-label="All castles">
      <header class="cb-hd">
        <div><p class="cb-eye">Faction influence</p><h2>All castles</h2></div>
        <div class="cb-fac" role="group" aria-label="Filter by faction">
          <button class={!f ? "on" : ""} onClick={() => { setF(null); setShown(STEP); }}>All <b>{cs.length}</b></button>
          {FACTIONS.map((x) => (
            <button class={f === x ? "on" : ""} style={`--c:${COL[x]}`} aria-pressed={f === x} onClick={() => { setF(f === x ? null : x); setShown(STEP); }}>
              <img src={`${art}/${x.toLowerCase()}-portrait.webp`} alt="" width="26" height="26" />{x} <b>{counts[x]}</b>
            </button>
          ))}
        </div>
      </header>
      <div class="cb-tools">
        <input type="search" placeholder="Search castle or player" value={q} onInput={(e) => { setQ((e.target as HTMLInputElement).value); setShown(STEP); }} aria-label="Search castles" />
        <label class="sel"><span>Sort</span><select value={sort} onChange={(e) => setSort((e.target as HTMLSelectElement).value as SortKey)}>{SORTS.map(([k, n]) => <option value={k}>{n}</option>)}</select></label>
        <button class={`tog ${front ? "on" : ""}`} aria-pressed={front} onClick={() => setFront(!front)}>Frontline only</button>
        {me && <button class={`tog ${mineOnly ? "on" : ""}`} style={`--c:${COL[me]}`} aria-pressed={mineOnly} onClick={() => setMineOnly(!mineOnly)}>Only {me}</button>}
        <span class="cb-count">{rows.length} castles</span>
      </div>

      <div class="cb-grid">
        {rows.slice(0, shown).map((c) => {
          const t = tier(c), age = hoursSince(c.captured, clock), fo = foes(c);
          return (
            <div class={`cc gframe sm ${sel === c.index ? "sel" : ""} ${c.flags?.UnderAttack ? "atk" : ""}`} style={`--c:${COL[c.faction]}`} tabIndex={0} role="button" aria-label={`Show ${castleName(c)} on the map`} onClick={() => onShow(c.index)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onShow(c.index)}>
              <Crest c={c} art={art} />
              <div class="cc-id">
                <h3>{castleName(c)}</h3>
                <p class="cown"><b>{accountName(c.account)}</b><small>{accountTag(c.account)}</small></p>
                <p class="loc">{sector(c)}</p>
              </div>
              <Diamond n={c.index} />
              <span class={`ctier ${t.k}`}>{t.label}</span>
              <div class="cc-gar">
                <span class="lb">Garrison</span>
                <i class="gbar"><u style={`width:${garrisonPct(c.commanders)}%`} /></i>
                <b class="num">{c.commanders.toLocaleString("en-US")}</b>
              </div>
              <ul class="cc-ft">
                <li title="Estimated from the castle's strength and how many castles its faction holds"><span><img src={`${art}/icon-power.webp`} alt="" width="13" height="13" />Power</span><b>≈{power(c).toLocaleString("en-US")} <small>{pct(c)}%</small></b></li>
                <li><span>Held</span><b>{ago(age)}</b></li>
                <li class={fo ? "hot" : ""}><span>Borders</span><b>{fo ? `${fo} foe${fo > 1 ? "s" : ""}` : "none"}</b></li>
              </ul>
              <div class="cc-tags">
                {c.flags?.UnderAttack && <span class="ctag atk">Under attack</span>}
                {age < 24 && <span class="ctag new">New</span>}
                {c.flags?.BloodMoon && <span class="ctag bm">Blood moon</span>}
              </div>
            </div>
          );
        })}
      </div>
      {!rows.length && <p class="cb-none">No castle matches.</p>}
      {rows.length > STEP && <div class="cb-pg">
        {rows.length > shown && <button class="cb-more" onClick={() => setShown(Math.min(rows.length, shown + STEP))}>Show {Math.min(STEP, rows.length - shown)} more <small>({rows.length - shown} left)</small></button>}
        {shown > STEP && <button class="cb-more alt" onClick={() => { setShown(STEP); document.querySelector(".cb")?.scrollIntoView({ block: "start" }); }}>Show less</button>}
      </div>}
    </section>
  );
}
