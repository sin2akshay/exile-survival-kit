import { COL, owned, FACTIONS, ago, blocks, chokepoints, exposed, garrison, holder, holders, hoursSince, momentum, power, softness, strikeTargets, type Castle, type Faction, type Graph, type Hist } from "../lib/castles";
import { accountName, castleName, pct, sector, tiers } from "../lib/castle-view";
import { Crest, Diamond } from "./CastleBits";
import "../styles/castle-board.css";

export interface BriefProps { cs: Castle[]; g: Graph; clock: number; art: string; me: Faction | null; hist: Hist | null; pick: (f: Faction | null) => void; onShow: (i: number) => void; guide: string }

const Crests = ({ art, pick, label }: { art: string; pick: (f: Faction) => void; label: string }) => (
  <div class="bf-pick"><p>{label}</p>
    <div>{FACTIONS.map((f) => <button style={`--c:${COL[f]}`} onClick={() => pick(f)}><img src={`${art}/${f.toLowerCase()}-portrait.webp`} alt="" width="40" height="40" />{f}</button>)}</div>
  </div>
);

function Target({ c, note, art, onShow, rank, tier }: { tier: (c: Castle) => { k: string; label: string }; c: Castle; note: string; art: string; onShow: (i: number) => void; rank: number }) {
  const t = tier(c);
  return (
    <li>
      <button class="tg-row" style={`--c:${COL[c.faction]}`} onClick={() => onShow(c.index)}>
        <span class="rk">{rank}</span>
        <Crest c={c} art={art} size={44} />
        <span class="tx"><b>{castleName(c)} <Diamond n={c.index} /></b><small>{accountName(c.account)} · {sector(c)}</small></span>
        <span class="st"><span class="tg-top"><span class="tg-pw" title="Estimated power"><img src={`${art}/icon-power.webp`} alt="Power" width="13" height="13" /><b>≈{power(c).toLocaleString("en-US")}</b> <small>{pct(c)}%</small></span><span class={`ctier ${t.k}`}>{t.label}</span></span><small>{c.commanders} {c.commanders === 1 ? "commander" : "commanders"} · {note}</small></span>
      </button>
    </li>
  );
}

export default function CastleBriefing({ cs, g, clock, art, me, hist, pick, onShow, guide }: BriefProps) {
  const tier = tiers(cs);
  const foesOf = (c: Castle) => g.nb(c).filter((n) => n.faction !== c.faction).length;
  const counts = Object.fromEntries(FACTIONS.map((f) => [f, cs.filter((c) => c.faction === f && owned(c)).length])) as Record<Faction, number>;
  const strike = me ? strikeTargets(g, cs, me).slice(0, 5).map(({ c, links }) => ({ c, note: `touches ${links} of yours` })) : [];
  const defend = me ? exposed(g, cs, me).slice(0, 5).map(({ c, foes }) => ({ c, note: `${foes} hostile link${foes > 1 ? "s" : ""}` })) : [];
  const open = !me ? [...cs].filter((c) => foesOf(c) > 0).sort((a, b) => softness(b) - softness(a)).slice(0, 5).map((c) => ({ c, note: `${foesOf(c)} foe link${foesOf(c) > 1 ? "s" : ""}` })) : [];
  const gar = garrison(cs, clock), garMax = Math.max(1, ...gar.map((x) => x.cmdr));
  const mom = momentum(cs, clock), momMax = Math.max(1, ...mom.map((b) => b.Maraketh + b.Ezomyte + b.Karui));
  const grabbed = Object.fromEntries(FACTIONS.map((f) => [f, cs.filter((c) => c.faction === f && hoursSince(c.captured, clock) < 24).length])) as Record<Faction, number>;
  const grabbedAll = FACTIONS.reduce((s, f) => s + grabbed[f], 0);
  const choke = chokepoints(g, cs).slice(0, 3);
  const hold = holders(cs), top = hold.slice(0, 6), topN = top[0]?.list.length ?? 1;
  const fresh = [...cs].sort((a, b) => Date.parse(b.captured) - Date.parse(a.captured)).slice(0, 6);
  const events = (hist?.events ?? []).filter((e) => e.k === "capture" && e.from && e.to);
  const attacked = cs.filter((c) => c.flags?.UnderAttack);
  const lead = [...FACTIONS].sort((a, b) => grabbed[b] - grabbed[a])[0];

  return (
    <section class="bf" aria-label="Battle briefing">
      <header class="bf-hd">
        <div><p class="cb-eye">Battle briefing</p><h2>What the data says</h2></div>
        <p class="bf-sum"><b style={`color:${COL[lead]}`}>{lead}</b> is on the march: <b>{grabbedAll}</b> castles changed hands in the last day{attacked.length ? <>, and <b class="hot">{attacked.length}</b> {attacked.length > 1 ? "are" : "is"} under attack right now</> : null}.</p>
      </header>

      <div class="bf-duo">
        <div class="bp gframe sm strike">
          <h3><span class="ico">⚔</span>{me ? `Strike next` : "Open frontline castles"}{me && <em style={`color:${COL[me]}`}>as {me}</em>}</h3>
          {me ? <ol class="bp-list">{strike.map((x, i) => <Target tier={tier} {...x} rank={i + 1} art={art} onShow={onShow} />)}</ol>
            : <ol class="bp-list">{open.map((x, i) => <Target tier={tier} {...x} rank={i + 1} art={art} onShow={onShow} />)}</ol>}
          {!me && <Crests art={art} pick={pick} label="Fighting for a faction? Pick it to see only the castles you can reach." />}
        </div>
        <div class="bp gframe sm defend">
          <h3><span class="ico">🛡</span>Defend first{me && <em style={`color:${COL[me]}`}>as {me}</em>}</h3>
          {me ? (defend.length ? <ol class="bp-list">{defend.map((x, i) => <Target tier={tier} {...x} rank={i + 1} art={art} onShow={onShow} />)}</ol> : <p class="bp-empty">None of your castles border an enemy.</p>)
            : <Crests art={art} pick={pick} label="Choose your faction to see which of your castles border an enemy and have the thinnest garrisons." />}
          {me && <button class="bp-reset" onClick={() => pick(null)}>Change faction</button>}
        </div>
      </div>

      <div class="bf-trio">
        <div class="bp gframe sm">
          <h3>Castles taken, last 48 h</h3>
          <div class="bmom" role="img" aria-label="Captures per four hours, by faction">
            <div class="y"><span>{momMax}</span><span>{Math.round(momMax / 2)}</span><span>0</span></div>
            {mom.map((b, i) => (
              <div class="col" title={FACTIONS.map((f) => `${f} ${b[f]}`).join(", ")}>
                {FACTIONS.map((f) => b[f] ? <u style={`height:${(b[f] / momMax) * 100}%;background:${COL[f]}`} /> : null)}
              </div>
            ))}
          </div>
          <div class="bmom-ax"><span>48 h ago</span><span>24 h</span><span>now</span></div>
          <div class="bflg">{FACTIONS.map((f) => <span style={`--c:${COL[f]}`}><i />{f} <b>{grabbed[f]}</b></span>)}<small>in 24 h</small></div>
        </div>
        <div class="bp gframe sm">
          <h3>Garrisons harden with time</h3>
          <div class="gcols">{gar.map((x) => (
            <div><b>{x.cmdr}</b><span class="gc"><u style={`height:${Math.max(4, (Math.sqrt(x.cmdr) / Math.sqrt(garMax)) * 100)}%`} /></span><em>{x.label}</em><small>{x.n} castles</small></div>
          ))}</div>
          <p class="bp-tip">Median commanders by time held. Hit new captures before they fill up.</p>
        </div>
        <div class="bp gframe sm">
          <h3>Front lines</h3>
          <ul class="fl">{FACTIONS.map((f) => {
            const b = blocks(g, cs, f), n = counts[f];
            return (
              <li style={`--c:${COL[f]}`}>
                <img src={`${art}/${f.toLowerCase()}-portrait.webp`} alt="" width="30" height="30" />
                <span class="seg" title={`${b.length} linked blocks`}>{b.map((x) => <u style={`flex:${x.length}`} class={x.length === 1 ? "lone" : ""} />)}</span>
                <small>Largest block <b>{b[0]?.length ?? 0}</b> of {n}</small>
              </li>
            );
          })}</ul>
          {choke.length > 0 && <><h4>Chokepoints</h4><ul class="ck">{choke.map(({ c, cut }) => <li><button style={`--c:${COL[c.faction]}`} onClick={() => onShow(c.index)}><b>{castleName(c)}</b><Diamond n={c.index} /><small>cuts off {cut}</small></button></li>)}</ul></>}
        </div>
      </div>

      <div class="bf-duo">
        <div class="bp gframe sm">
          <h3>Latest captures</h3>
          <ul class="log">{fresh.map((c) => {
            const ev = events.find((e) => e.i === c.index);
            return (
              <li><button style={`--c:${COL[c.faction]}`} onClick={() => onShow(c.index)}>
                <i class="dot" /><span class="tx"><b>{castleName(c)}</b> <Diamond n={c.index} /><small>{ev?.from ? `${ev.from} → ${c.faction}` : c.faction} · taken by {accountName(c.account)}</small></span>
                <time>{ago(hoursSince(c.captured, clock))} ago</time>
              </button></li>
            );
          })}</ul>
        </div>
        <div class="bp gframe sm">
          <h3>Who holds the map</h3>
          <ul class="hl">{top.map((h, i) => {
            const by = FACTIONS.map((f) => [f, h.list.filter((c) => c.faction === f).length] as const).filter(([, n]) => n);
            return (
              <li><span class="rk">{i + 1}</span><span class="hnm">{h.name}</span>
                <span class="hb">{by.map(([f, n]) => <u style={`width:${(n / topN) * 100}%;background:${COL[f]}`} title={`${f} ${n}`} />)}</span>
                <b>{h.list.length}</b></li>
            );
          })}</ul>
          <p class="bp-tip">{hold.filter((h) => h.list.length === 1).length} players hold exactly one castle. <a href={guide}>Castle farming guide →</a></p>
        </div>
      </div>
    </section>
  );
}
