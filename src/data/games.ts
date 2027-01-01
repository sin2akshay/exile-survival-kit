// The games and leagues the site knows about. Only PoE 2 has content so far. Adding Path of Exile 1 means adding
// its entry with `live: true`, giving guides `game: poe1`, and routing them under /poe1/ (see docs/development.md, "Adding a game or league").
export interface League { id: string; name: string; patch: string; live: boolean }
export interface Game { id: "poe2" | "poe1"; name: string; short: string; live: boolean; leagues: League[] }
export const GAMES: Game[] = [
  { id: "poe2", name: "Path of Exile 2", short: "PoE 2", live: true, leagues: [
    { id: "conquerors-of-wraeclast", name: "Conquerors of Wraeclast", patch: "1.0", live: true },
  ] },
  { id: "poe1", name: "Path of Exile 1", short: "PoE 1", live: false, leagues: [] },
];
export const ACTIVE_GAME = GAMES[0];
export const ACTIVE_LEAGUE = ACTIVE_GAME.leagues[0];
