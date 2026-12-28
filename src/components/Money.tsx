import { moneyParts } from "../lib/money";

/** Text with currency amounts shown as orb icons, for use inside islands. */
export default function Money({ text }: { text: string }) {
  return (
    <>{moneyParts(text).map((p) => (typeof p === "string" ? p : <span class="orb" title={p.name}><img src={p.src} alt="" /><span class="sr">{p.word}</span></span>))}</>
  );
}
