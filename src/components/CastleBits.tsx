import { COL, type Castle } from "../lib/castles";
import { full, hue } from "../lib/castle-view";

/** Faction portrait inside a ring that fills with the castle's strength (gold when at full strength). */
export function Crest({ c, art, size = 56 }: { c: Castle; art: string; size?: number }) {
  const r = 24, len = 2 * Math.PI * r, f = full(c);
  return (
    <span class="crest" style={`--c:${COL[c.faction]};width:${size}px;height:${size}px`}>
      <svg viewBox="0 0 56 56" aria-hidden="true">
        <circle cx="28" cy="28" r={r} fill="none" stroke="#000" stroke-opacity=".6" stroke-width="4" />
        <circle cx="28" cy="28" r={r} fill="none" stroke={f ? "#e8c46c" : `hsl(${hue(c)} 70% 52%)`} stroke-width="4" stroke-linecap="round" stroke-dasharray={`${len * Math.min(1, c.relative_strength)} ${len}`} transform="rotate(-90 28 28)" />
      </svg>
      <img src={`${art}/${c.faction.toLowerCase()}-portrait.webp`} alt="" loading="lazy" />
    </span>
  );
}

export const Diamond = ({ n }: { n: number }) => <span class="dia" title={`Castle number ${n}`}><b>{n}</b></span>;
