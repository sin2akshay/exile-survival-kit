import { useEffect, useMemo, useState } from "preact/hooks";
import Money from "./Money";
import { formatPrice, useUnit, loadPrices, feed, type Prices } from "../lib/prices";
import { bossVerdict, chances, entryCost, returns, runs, RARE, type Boss, type BossItem } from "../lib/bosses";

interface Props { bosses: Boss[]; items: Record<string, BossItem>; seen: string; icons: string; base: string }
interface Market { price: Record<string, number>; thin: Set<string> }

const SIZES = [1, 10, 25, 50, 100];
const BASIS = { log: "Logged kills", community: "Community estimate", old: "Older game version", unknown: "Chances unknown" };

async function loadMarket(items: Record<string, BossItem>): Promise<Market | null> {
  try {
    const [cur, uni] = await Promise.all([feed("currency/all.json"), feed("items/all.json")]);
    const c = new Map<string, any>(cur.lines.map((l: any) => [l.item_id, l]));
    const u = new Map<string, any>(uni.lines.map((l: any) => [l.details_id, l]));
    const price: Record<string, number> = {}, thin = new Set<string>();
    for (const [slug, it] of Object.entries(items)) {
      const l = it.key ? (it.kind === "u" ? u : c).get(it.key) : undefined;
      if (!l) continue;
      price[slug] = l.primary_value;
      // uniques carry a listing count, currency a traded volume in Divines
      if (it.kind === "u" ? l.listing_count < 20 : l.volume_primary_value < 50) thin.add(slug);
    }
    return { price, thin };
  } catch {
    return null;
  }
}

export default function BossBoard({ bosses, items, seen, icons, base }: Props) {
  const [market, setMarket] = useState<Market | null>(null);
  const [rates, setRates] = useState<Prices | null>(null);
  const [size, setSize] = useState(10);
  const [open, setOpen] = useState<string | null>(null);
  const [edited, setEdited] = useState<Record<string, Record<string, number>>>({});
  const [paid, setPaid] = useState<Record<string, number>>({});
  const unit = useUnit();
  useEffect(() => { loadMarket(items).then(setMarket); loadPrices().then(setRates); }, []);
  useEffect(() => {
    const jump = () => { const id = location.hash.slice(1); if (bosses.some((b) => b.id === id)) setOpen(id); };
    jump(); addEventListener("hashchange", jump);
    return () => removeEventListener("hashchange", jump);
  }, []);

  const price = (slug: string) => market?.price[slug] ?? items[slug]?.fallback ?? null;
  const r = rates ?? { exPerDiv: 359, chaosPerDiv: 17.4 };
  const money = (d: number) => (Math.abs(d) < 0.005 ? "0" : (d < 0 ? "-" : "") + formatPrice(Math.abs(d), r, unit));
  const signed = (d: number) => (d >= 0.005 ? "+" : "") + money(d);
  const tone = (d: number) => (d >= 0 ? "up" : "dn");
  const pct = (p: number) => `${p >= 0.0995 || p === 0 ? Math.round(p * 100) : Math.round(p * 1000) / 10}%`;
  const Icon = ({ slug, n }: { slug: string; n?: number }) => (
    <span class="cur">{n && n > 1 ? <b>{n}×</b> : null}<img src={`${icons}/${slug}.png`} alt={items[slug]?.name ?? slug} title={items[slug]?.name} loading="lazy" /></span>
  );

  const rows = useMemo(() => bosses.map((boss) => {
    const way = entryCost(boss, price);
    const mine = paid[boss.id];
    const cost = mine ?? way?.cost ?? null;
    const drops = chances(boss, edited[boss.id]);
    const back = returns(drops, price);
    // With no chance for any drop there is no average to judge.
    const known = drops.some((d) => d.p !== null);
    const run = cost === null || !known ? null : runs(drops, price, cost, size);
    const verdict = boss.jackpot ? { id: "risky", label: "Jackpot chase", rank: 1 }
      : cost === null || !run ? { id: "risky", label: "Depends on your key", rank: 1 } : bossVerdict(cost, back.average, run.loss);
    return { boss, way, cost, back, run, verdict, known, profit: cost === null || !known ? null : back.average - cost };
  }).sort((a, b) => a.verdict.rank - b.verdict.rank || (b.profit ?? -1e9) - (a.profit ?? -1e9)), [market, size, edited, paid]);

  return (
    <div class="bosses">
      <div class="filters" role="group" aria-label="Kills in a run">
        <span>Kills in a run</span>
        {SIZES.map((n) => <button type="button" key={n} class={`chip${size === n ? " on" : ""}`} aria-pressed={size === n} onClick={() => setSize(n)}>{n}</button>)}
      </div>
      <div class="boss-head" aria-hidden="true"><span>Boss</span><span>Entry</span><span>Average back</span><span>Per kill</span><span>Usual {size} kills</span><span>Ends at a loss</span><span>Verdict</span></div>
      {rows.map(({ boss, way, cost, back, run, verdict, known, profit }) => {
        const on = open === boss.id;
        const jack = boss.jackpot, prize = jack ? price(jack.becomes) : null;
        return (
          <section key={boss.id} id={boss.id} class={`boss${on ? " open" : ""}`}>
            <button type="button" class="boss-row" aria-expanded={on} onClick={() => setOpen(on ? null : boss.id)}>
              <span class="who"><img src={`${icons}/${boss.face}.png`} alt="" loading="lazy" /><span><b>{boss.title}</b><small>{boss.mechanic}{jack && prize !== null && <> · <Icon slug={jack.becomes} /> <Money text={money(prize)} /></>}</small></span></span>
              <span data-l="Entry">{cost === null ? "?" : <Money text={money(cost)} />}</span>
              <span data-l="Average back">{known ? <Money text={money(back.average)} /> : "?"}</span>
              <span data-l="Per kill" class={profit === null ? "" : tone(profit)}>{profit === null ? "?" : <Money text={signed(profit)} />}</span>
              <span data-l={`Usual ${size} kills`} class={run ? tone(run.typical) : ""}>{run ? <Money text={signed(run.typical)} /> : "?"}</span>
              <span data-l="Ends at a loss">{run ? pct(run.loss) : "?"}</span>
              <span><b class={`verdict ${verdict.id}`}>{verdict.label}</b></span>
            </button>
            {on && (
              <div class="boss-more">
                <div class="entry">
                  <h3>Entry</h3>
                  {way ? (
                    <p>{Object.entries(way.items).map(([s, n]) => <span key={s} class="part"><Icon slug={s} n={n} /> {items[s]?.name} <em><Money text={money(n * price(s)!)} /></em>{market?.thin.has(s) && <i class="thin">few for sale</i>}</span>)}</p>
                  ) : <p>No market price.</p>}
                  <label>{boss.ownCost ? "What your key cost" : "Paid a different price?"} (Divines)
                    <input type="number" min="0" step="0.1" inputMode="decimal" value={paid[boss.id] ?? ""} placeholder={way ? way.cost.toFixed(2) : "0"}
                      onInput={(e) => { const v = e.currentTarget.value; const next = { ...paid }; if (v === "") delete next[boss.id]; else next[boss.id] = +v; setPaid(next); }} />
                  </label>
                  {boss.ownCost && <p>It pays off if your key costs less than <Money text={money(back.average)} />.</p>}
                </div>
                {jack && prize !== null && (
                  <div class="jackpot">
                    <h3>Jackpot</h3>
                    <p><span class="part"><Icon slug={jack.slug} /> {items[jack.slug]?.name}</span> <span class="part">becomes <Icon slug={jack.becomes} /> {items[jack.becomes]?.name} <em><Money text={money(prize)} /></em>{market?.thin.has(jack.becomes) && <i class="thin">few for sale</i>}</span></p>
                    <p>{jack.note}</p>
                    {cost !== null && cost > 0 && <p>One sale pays for about {Math.floor(prize / cost).toLocaleString("en-US")} runs, so chasing it pays if it drops more often than that.</p>}
                  </div>
                )}
                {run && cost !== null && (
                  <dl class="run">
                    <div><dt>Keys for {size} kills</dt><dd><Money text={money(cost * size)} /></dd></div>
                    <div><dt>Unlucky run (1 in 10)</dt><dd class={tone(run.bad)}><Money text={signed(run.bad)} /></dd></div>
                    <div><dt>Usual run</dt><dd class={tone(run.typical)}><Money text={signed(run.typical)} /></dd></div>
                    <div><dt>Lucky run (1 in 10)</dt><dd class={tone(run.good)}><Money text={signed(run.good)} /></dd></div>
                    <div><dt>Average without drops at {pct(RARE)} or less</dt><dd class={tone(back.common - cost)}><Money text={signed(back.common - cost)} /> per kill</dd></div>
                  </dl>
                )}
                <table>
                  <thead><tr><th>Drop</th><th>Chance %</th><th>Sells for</th><th>Adds per kill</th></tr></thead>
                  <tbody>
                    {[...back.lines].sort((a, b) => b.share - a.share || (b.value ?? 0) - (a.value ?? 0)).map((d) => (
                      <tr key={d.slug}>
                        <td><Icon slug={d.slug} /> {items[d.slug]?.name}{market?.thin.has(d.slug) && <i class="thin">few for sale</i>}</td>
                        <td>
                          <input type="number" min="0" max="100" step="0.5" inputMode="decimal" aria-label={`Chance of ${items[d.slug]?.name}`} placeholder="?"
                            value={edited[boss.id]?.[d.slug] !== undefined ? +(edited[boss.id][d.slug] * 100).toFixed(2) : d.p === null ? "" : +(d.p * 100).toFixed(1)}
                            onChange={(e) => { const v = e.currentTarget.value; const mine = { ...edited[boss.id] }; if (v === "") delete mine[d.slug]; else mine[d.slug] = Math.min(100, Math.max(0, +v)) / 100; setEdited({ ...edited, [boss.id]: mine }); }} />
                        </td>
                        <td>{d.value === null ? "no price" : <Money text={money(d.value)} />}</td>
                        <td>{d.p === null ? "?" : <Money text={money(d.share)} />}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p class="meta">
                  <b class={`basis ${boss.basis}`}>{BASIS[boss.basis]}</b> {boss.note}{" "}
                  {boss.sources.map((s) => <a key={s.url} href={s.url} rel="noopener" target="_blank">{s.title}</a>)}
                  {boss.guide && <> · <a href={`${base}/${boss.guide}`}>Farming guide</a></>}
                </p>
              </div>
            )}
          </section>
        );
      })}
      <p class="meta">{market ? "Live asking prices." : `Prices seen ${seen}; live prices are unavailable.`} Chances are not published by the game, so change any you know better.</p>
    </div>
  );
}
