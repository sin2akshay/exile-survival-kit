import { UNITS, setUnit, useUnit } from "../lib/prices";

/** Icon-only picker for the currency prices are shown in. */
export default function UnitSelector({ icons }: { icons: Record<string, string> }) {
  const unit = useUnit();
  return (
    <div class="units" role="group" aria-label="Show prices in">
      {UNITS.map((u) => (
        <button type="button" class={unit === u.id ? "on" : ""} aria-pressed={unit === u.id} aria-label={u.label} title={`Show prices in ${u.label}`} onClick={() => setUnit(u.id)}>
          <img src={icons[u.icon]} alt="" />
        </button>
      ))}
    </div>
  );
}
