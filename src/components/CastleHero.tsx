import { useState } from "preact/hooks";
import { COL, owned, FACTIONS, ago, holder, hoursSince, type Castle, type Faction, type Hist } from "../lib/castles";
import "../styles/castle-board.css";

export interface HeroProps { cs: Castle[]; clock: number; art: string; guide: string; hist: Hist | null; live: boolean; updMin: number; fac: Faction | null; setFac: (f: Faction | null) => void; me: Faction | null; pick: (f: Faction | null) => void }

export default function CastleHero({ cs, clock, art, guide, hist, live, updMin, fac, setFac, me, pick }: HeroProps) {
  const [win, setWin] = useState<24 | 168>(24);
  const n = cs.length || 1;
  const count = (f: Faction) => cs.filter((c) => c.faction === f && owned(c)).length;
  const grabbed = (f: Faction) => cs.filter((c) => c.faction === f && hoursSince(c.captured, clock) < 24).length;
  const evs = (hist?.events ?? []).filter((e) => e.k === "capture" && e.from && e.to && hoursSince(e.t, clock) < win);
  const haveWar = evs.length > 0;
  const took = (f: Faction) => evs.filter((e) => e.to === f).length, lost = (f: Faction) => evs.filter((e) => e.from === f).length;
  const attacked = cs.filter((c) => c.flags?.UnderAttack).length;
  const order = [...FACTIONS].sort((a, b) => count(b) - count(a));
  const lead = haveWar ? [...FACTIONS].sort((a, b) => took(b) - lost(b) - (took(a) - lost(a)))[0] : [...FACTIONS].sort((a, b) => grabbed(b) - grabbed(a))[0];
  const net = haveWar ? took(lead) - lost(lead) : grabbed(lead);

  return (
    <header class="hr gframe">
      <div class="hr-top">
        <div class="hr-title">
          <p class="cb-eye">Conquerors of Wraeclast</p>
          <h1>Castles</h1>
          <p class="hr-sub">Who holds what, which castles are weak, and where the fighting is. <a href={guide}>Castle farming guide →</a></p>
        </div>
        <ul class="hr-live" aria-label="Status">
          <li><b>{cs.length}</b><span>castles</span></li>
          <li class={attacked ? "hot" : ""}><b>{attacked}</b><span>under attack</span></li>
          <li><span class={`pulse ${live ? "on" : ""}`} /><em>{live ? `Updated ${updMin} min ago` : "Sample snapshot"}</em></li>
        </ul>
      </div>

      <div class="hr-bar" role="img" aria-label={`Castles held: ${order.map((f) => `${f} ${count(f)}`).join(", ")}`}>
        {order.map((f) => <span style={`flex:${count(f)};--c:${COL[f]}`}><b>{count(f)}</b></span>)}
      </div>

      <div class="hr-fac">
        {FACTIONS.map((f) => {
          const holders = new Set(cs.filter((c) => c.faction === f && owned(c)).map((c) => holder(c.account))).size;
          const d = haveWar ? took(f) - lost(f) : grabbed(f);
          return (
            <article class={`hp gplate ${fac === f ? "on" : ""}`} style={`--c:${COL[f]}`}>
              <button class="hp-main" onClick={() => setFac(fac === f ? null : f)} aria-pressed={fac === f} title="Spotlight this faction on the map">
                <img src={`${art}/${f.toLowerCase()}-portrait.webp`} alt="" width="56" height="56" />
                <span class="nm">{f}<small>{holders} players · {Math.round((count(f) / n) * 100)}% of map</small></span>
                <b class="ct">{count(f)}</b>
              </button>
              <div class="hp-ft">
                <span class={d >= 0 ? "up" : "dn"}>{haveWar ? `${d >= 0 ? "+" : ""}${d}` : `${d} taken`} <small>{win === 24 ? "24 h" : "7 d"}</small></span>
                <button class={`fight ${me === f ? "on" : ""}`} aria-pressed={me === f} onClick={() => pick(me === f ? null : f)}>{me === f ? "★ I fight for" : "☆ I fight for"}</button>
              </div>
            </article>
          );
        })}
      </div>

      <div class="hr-war">
        <p><b style={`color:${COL[lead]}`}>{lead}</b> {haveWar ? (net >= 0 ? "gained" : "lost") : "took"} <b>{haveWar ? Math.abs(net) : net}</b> castle{(haveWar ? Math.abs(net) : net) === 1 ? "" : "s"} {haveWar ? `net in the last ${win === 24 ? "24 hours" : "7 days"}` : "in the last 24 hours"}{haveWar && evs.length > 1 ? `, one capture every ${ago(Math.min(win, hist?.since ? hoursSince(hist.since, clock) : win) / evs.length)}` : ""}.</p>
        <div class="win" role="group" aria-label="Time window"><button class={win === 24 ? "on" : ""} onClick={() => setWin(24)}>24 h</button><button class={win === 168 ? "on" : ""} onClick={() => setWin(168)}>7 d</button></div>
      </div>
    </header>
  );
}
