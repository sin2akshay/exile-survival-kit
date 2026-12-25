import names from "../data/castle-names.json";

// The names were all confirmed in the trade league. SSF has its own map, so they are not used there.
const NAMES = names as Record<string, string>;
let on = true;
export const useNames = (trade: boolean) => { on = trade; };
export const nameOf = (i: number): string | undefined => (on ? NAMES[String(i)] : undefined);
