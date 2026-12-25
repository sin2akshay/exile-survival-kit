import names from "../data/castle-names.json";

// Confirmed in the trade league. SSF uses the same names (Akshay, 2026-12-25) and they are matched by castle number;
// the SSF map places and links those numbers differently, and no SSF name has been checked in game yet.
const NAMES = names as Record<string, string>;
export const nameOf = (i: number): string | undefined => NAMES[String(i)];
