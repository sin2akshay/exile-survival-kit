// Other players' level 90+ setups from a second guide, for the temporary build page. "*" marks a unique.
// `tree` is the change in notables and keystones from the setup named in `from`.
const list = (s: string) => s ? s.split("; ") : [];
type Slots = Partial<Record<"weapon" | "weapon2" | "set2a" | "set2b" | "helmet" | "body" | "belt" | "amulet" | "ringl" | "ringr" | "gloves" | "boots" | "flask1" | "charm1" | "charm2" | "charm3", string>>;
export interface Approach { key: string; group: string; name: string; goal: string; variant: string; squire: "maces" | "caged" | null; jewels: string[]; you: Slots; from: string; add: string[]; drop: string[] }
const a = (key: string, group: string, name: string, goal: string, variant: string, squire: Approach["squire"], you: Slots, from: string, add: string, drop: string, jewels = ""): Approach =>
  ({ key, group, name, goal, variant, squire, you, from, add: list(add), drop: list(drop), jewels: list(jewels) });

const geofri = { helmet: "*The Hallowed Monarch", body: "*Geofri's Sanctuary", amulet: "*Astramentis", weapon: "Rattling Sceptre", weapon2: "*Aegis Aurora" };
const speed = { helmet: "*The Hallowed Monarch", body: "*The Fallen Formation", amulet: "*Astramentis", flask1: "*Lavianga's Spirits", charm1: "*Forsaken Bangle", charm2: "*For Utopia" };
const rage = { ...speed, amulet: "Gold Amulet", charm3: "Amethyst Charm", gloves: "Ancient Cuffs", weapon2: "Tawhoan Tower Shield" };
const big = { helmet: "*The Hallowed Monarch", body: "*The Fallen Formation", belt: "*Mageblood", flask1: "*Lavianga's Spirits", charm1: "*Forsaken Bangle", charm2: "Amethyst Charm", charm3: "*Rite of Passage", gloves: "Ancient Cuffs", weapon2: "Tawhoan Tower Shield" };

export const approaches: Approach[] = [
  a("tank15", "Tanky, Energy Shield", "Tank, tier 15", "Stay alive first: Energy Shield armour and a blocking shield, while the Squire hits with Sunder.", "c8b03abb-4818-4476-91fa-ec9833cde5bf", null,
    { ...geofri, set2a: "Greatmace", belt: "Long Belt", boots: "Faithful Leggings", gloves: "Moulded Mitts", ringl: "Ruby Ring", ringr: "Prismatic Ring", charm1: "Dousing Charm", charm2: "Topaz Charm" },
    "Starter", "Battle-hardened; Trusted Kinship; Bond of the Mamba; Bond of the Cat; Long Distance Relationship; Warlord Leader; Vigilance; Beef; Blade Catcher", "Inspiring Leader; Tempered Defences; Leather Bound Gauntlets; Gem Enthusiast; Crystallised Immunities; Captivating Companionship; The Howling Primate; Lifelong Friend; Remorseless"),
  a("tank16", "Tanky, Energy Shield", "Tank, tier 16", "The same idea, stronger for tier 16 maps.", "703cfeeb-2daf-4b4b-92d1-3ed663eebc7a", null,
    { ...geofri, set2a: "Chronal Sceptre", belt: "Rawhide Belt", boots: "Ornate Greaves", gloves: "Ornate Mitts", ringl: "Ruby Ring", ringr: "Unset Ring", flask1: "*Lavianga's Spirits", charm1: "*Forsaken Bangle", charm2: "Thawing Charm", charm3: "*For Utopia" },
    "Tank, tier 15", "Hard to Kill; Inspiring Ally; Easy Going; Gem Enthusiast", "Sic 'Em; Emergency Aid"),
  a("strstack", "Tanky, Energy Shield", "Strength stack", "Over 1900 Strength, which feeds the Squire's damage and your Energy Shield.", "9845117c-2b96-451a-94ad-a7e2a59c8e54", null,
    { ...geofri, set2a: "Chronal Sceptre", belt: "Utility Belt", boots: "Cryptic Leggings", gloves: "Ancient Gauntlets", ringl: "Topaz Ring", ringr: "Breach Ring", flask1: "*Lavianga's Spirits", charm1: "*Forsaken Bangle", charm2: "Thawing Charm", charm3: "*For Utopia" },
    "Tank, tier 16", "Titanic; Urgent Call; Made to Last; Heavy Armour", "Hard to Kill; Bond of the Owl; Bond of the Cat"),
  a("auto", "Two maces, Sunder", "Auto aura", "Run and let auras and the Squire do the work. The guide calls it a zero button setup.", "5accd27f-2f3b-46e5-8f66-c81c339ef9c5", "maces",
    { ...speed, weapon: "Chronal Sceptre", weapon2: "Tawhoan Tower Shield", set2a: "Rattling Sceptre", belt: "Utility Belt", boots: "Warlock Leggings", gloves: "Adherent Cuffs", ringl: "Topaz Ring", ringr: "Ruby Ring" },
    "Starter", "Battle-hardened; Warlord Leader; Vigilance; Beef; Blade Catcher; Titanic; Inspiring Ally; Easy Going; Trusted Kinship; Bond of the Mamba", "Sic 'Em; Inspiring Leader; Tempered Defences; Leather Bound Gauntlets; Crystallised Immunities; Captivating Companionship; Emergency Aid; The Howling Primate; Lifelong Friend; Remorseless"),
  a("fast", "Two maces, Sunder", "Fast movement", "Movement speed first, for quick mapping.", "ce6247f8-6eda-46f8-b59c-32ed0a4049a5", "maces",
    { ...speed, weapon: "Chronal Sceptre", weapon2: "Tawhoan Tower Shield", set2a: "Rattling Sceptre", belt: "Wide Belt", boots: "Sekhema Sandals", gloves: "Adherent Cuffs", ringl: "Topaz Ring", ringr: "Ruby Ring", charm3: "Amethyst Charm" },
    "Auto aura", "Bond of the Cat; Long Distance Relationship; Urgent Call; Lifelong Friend", "Bond of the Owl"),
  a("shrine", "Two maces, Sunder", "Double shrine", "Keeps two shrine buffs up all the time.", "560e0309-2897-44d1-b45c-89c6b896564d", "maces",
    { ...speed, weapon: "*The Hammer of Faith", weapon2: "Chronal Sceptre", belt: "Wide Belt", boots: "Ornate Greaves", gloves: "Ancient Cuffs", ringl: "Topaz Ring", ringr: "Ruby Ring", charm3: "Amethyst Charm" },
    "Fast movement", "Emergency Aid; Giant's Blood", "Sturdy Ally; Bond of the Cat; Urgent Call"),
  a("rage", "Two maces, Sunder", "Rage damage", "Stacks Rage for much more Squire damage.", "419d11af-4b75-4ad2-80f8-956257784629", "maces",
    { ...rage, weapon: "Chronal Sceptre", belt: "Fine Belt", boots: "Ornate Greaves", ringl: "Sapphire Ring", ringr: "Sapphire Ring" },
    "Auto aura", "Warlord Berserker; Urgent Call; Emergency Aid; Lifelong Friend; Bond of the Cat; Long Distance Relationship; Inspiring Leader; The Howling Primate", ""),
  a("speeddmg", "Two maces, Sunder", "Speed and damage", "The expensive end of this style: Mageblood and Rite of Passage.", "3a7ce356-4c7c-4b28-a354-67d130109e7c", "maces",
    { ...big, weapon: "Chronal Sceptre", amulet: "Gold Amulet", boots: "Totemic Greaves", ringl: "Breach Ring", ringr: "Breach Ring" },
    "Rage damage", "", "Warlord Berserker; Vigilance; Titanic; Urgent Call; Emergency Aid; Lifelong Friend; Bond of the Cat"),
  a("cagedrage", "Caged God, Whirling Assault", "Rage and area", "A wide Whirling Assault with Rage.", "188e45b4-9001-4b92-807c-e73c9b868f08", "caged",
    { ...rage, weapon: "Chronal Sceptre", belt: "Plate Belt", boots: "Ornate Greaves", ringl: "Sapphire Ring", ringr: "Sapphire Ring" },
    "Starter", "Battle-hardened; Warlord Leader; Vigilance; Beef; Blade Catcher; Warlord Berserker; Titanic; Made to Last; Heavy Armour; Trusted Kinship; Inspiring Ally; Easy Going; Bond of the Mamba; Long Distance Relationship", "Sic 'Em; Tempered Defences; Leather Bound Gauntlets; Crystallised Immunities; Captivating Companionship; Lifelong Friend; Remorseless"),
  a("immortal", "Caged God, Whirling Assault", "Immortal Knight", "About 5,500 Life for you while the Squire keeps its damage.", "8f87f2c5-81b4-4b45-af1a-66b30c218c3e", "caged",
    { ...rage, weapon: "Clasped Sceptre", belt: "Plate Belt", boots: "Totemic Greaves", ringl: "Vitalic Ring", ringr: "Vitalic Ring", charm2: "Thawing Charm", charm3: "*For Utopia" },
    "Rage and area", "Lifelong Friend", "Vigilance; Warlord Berserker; Trusted Kinship"),
  a("cagedfast", "Caged God, Whirling Assault", "Speed and area", "Movement speed and a bigger Whirling Assault.", "c1b49286-5336-40d8-b117-69b49a2bb862", "caged",
    { ...big, weapon: "Clasped Sceptre", amulet: "Stellar Amulet", boots: "Ornate Greaves", ringl: "Vitalic Ring", ringr: "Vitalic Ring" },
    "Immortal Knight", "Bond of the Cat", "Heavy Armour; Made to Last"),
  a("atkspeed", "Caged God, Whirling Assault", "Attack speed", "A newer Rage trick for 60% more Squire attack speed.", "66b4930f-2fdc-43e4-bca4-de9b127c474f", "caged",
    { ...big, weapon: "Chronal Sceptre", weapon2: "Vaal Tower Shield", amulet: "Stellar Amulet", boots: "Ornate Greaves", gloves: "Vaal Mitts", ringl: "Vitalic Ring", ringr: "Vitalic Ring" },
    "Speed and area", "", "Bond of the Cat", "*Against the Darkness"),
  a("giants", "Caged God, Whirling Assault", "Giant's Blood", "Its biggest damage setup: Giant's Blood, auras and two shrines.", "9897cd84-0eee-4830-90b7-2a995001e53a", "caged",
    { ...big, weapon: "*The Hammer of Faith", weapon2: "Chronal Sceptre", amulet: "Stellar Amulet", boots: "Ornate Greaves", gloves: "Massive Mitts", ringl: "Vitalic Ring", ringr: "Vitalic Ring", charm1: "*Rite of Passage", charm2: "*For Utopia", charm3: "*The Fall of the Axe" },
    "Attack speed", "Hunter's Talisman; Giant's Blood", "", "*Megalomaniac; *Against the Darkness; *Pale Sovereign's Demand"),
];

export const squireSetups: Record<"maces" | "caged", Partial<Record<"weapon" | "offhand" | "helmet" | "body" | "gloves" | "boots", string>>> = {
  maces: { weapon: "*Brutus' Lead Sprinkler", offhand: "*Brutus' Lead Sprinkler", helmet: "*Crown of Eyes", body: "*Irongrasp", boots: "*Trampletoe", gloves: "Suede Bracers" },
  caged: { weapon: "*Pillar of the Caged God", helmet: "*Abyssus", body: "*Bristleboar", boots: "*Wake of Destruction", gloves: "Grand Bracers" },
};

// Sockets the guide puts on each slot (slugs of src/data/squire-runes.json, joined with +).
export const approachSockets: Record<string, Record<string, string>> = {
  tank15: { body: "greater-robust-rune+tecrods-gaze+greater-robust-rune", boots: "greater-robust-rune", gloves: "greater-robust-rune", helmet: "estazuntis-soul-core-of-convalescence", set2a: "iron-rune+iron-rune", weapon2: "ox-idol+ox-idol" },
  tank16: { body: "perfect-robust-rune+perfect-robust-rune+tecrods-gaze+perfect-robust-rune", boots: "perfect-robust-rune+perfect-robust-rune", gloves: "perfect-robust-rune+perfect-robust-rune", helmet: "estazuntis-soul-core-of-convalescence", weapon: "hawk-idol+snake-idol", weapon2: "ox-idol+ox-idol" },
  strstack: { body: "perfect-robust-rune+perfect-robust-rune+tecrods-gaze+perfect-robust-rune", boots: "perfect-robust-rune+perfect-robust-rune+perfect-robust-rune", gloves: "perfect-robust-rune+perfect-robust-rune+perfect-robust-rune", helmet: "perfect-robust-rune+legacy-of-greymake+perfect-robust-rune", weapon: "hawk-idol+snake-idol", set2a: "hawk-idol", weapon2: "ox-idol+ox-idol" },
  auto: { body: "tecrods-gaze+panther-idol+the-greatwolfs-rune-of-willpower", boots: "perfect-robust-rune+perfect-robust-rune+perfect-robust-rune", gloves: "perfect-robust-rune+perfect-robust-rune+perfect-robust-rune", helmet: "perfect-robust-rune+legacy-of-greymake+perfect-robust-rune", set2a: "hawk-idol+snake-idol", weapon2: "greater-storm-rune+perfect-glacial-rune" },
  fast: { body: "tecrods-gaze+panther-idol+the-greatwolfs-rune-of-willpower", boots: "astrids-creativity+farruls-rune-of-the-chase+perfect-robust-rune", gloves: "perfect-robust-rune+perfect-robust-rune+perfect-robust-rune", helmet: "legacy-of-greymake+raven-touched-shard", weapon: "snake-idol+hawk-idol", set2a: "hawk-idol+snake-idol", weapon2: "greater-storm-rune+perfect-glacial-rune" },
  shrine: { body: "tecrods-gaze+panther-idol+the-greatwolfs-rune-of-willpower", boots: "greater-desert-rune+greater-iron-rune+farruls-rune-of-the-chase", gloves: "greater-desert-rune+greater-robust-rune+perfect-storm-rune", helmet: "raven-touched-shard+legacy-of-greymake", weapon: "soul-core-of-azcapa+soul-core-of-azcapa+soul-core-of-azcapa+soul-core-of-azcapa", weapon2: "hawk-idol+snake-idol" },
  rage: { body: "tecrods-gaze+panther-idol+the-greatwolfs-rune-of-willpower", boots: "perfect-robust-rune+perfect-robust-rune+perfect-robust-rune", gloves: "perfect-robust-rune+greater-robust-rune+perfect-robust-rune", helmet: "raven-touched-shard+legacy-of-greymake", weapon: "hawk-idol+snake-idol", weapon2: "greater-desert-rune+perfect-desert-rune" },
  speeddmg: { body: "tecrods-gaze+soul-core-of-tacati+panther-idol", boots: "soul-core-of-tacati+soul-core-of-tacati+soul-core-of-tacati", gloves: "perfect-robust-rune+perfect-robust-rune+perfect-robust-rune", helmet: "raven-touched-shard+legacy-of-greymake", weapon2: "idol-of-greust" },
  cagedrage: { body: "tecrods-gaze+panther-idol+the-greatwolfs-rune-of-willpower", boots: "perfect-robust-rune+perfect-robust-rune+perfect-robust-rune", gloves: "perfect-robust-rune+greater-robust-rune+perfect-robust-rune", helmet: "raven-touched-shard+legacy-of-greymake", weapon2: "perfect-storm-rune+perfect-desert-rune" },
  immortal: { body: "tecrods-gaze+soul-core-of-tacati+panther-idol", boots: "soul-core-of-tacati+soul-core-of-tacati+soul-core-of-tacati", gloves: "perfect-robust-rune+perfect-robust-rune+perfect-robust-rune", helmet: "raven-touched-shard+legacy-of-greymake", weapon: "idol-of-the-martyr", weapon2: "idol-of-greust+soul-core-of-tacati" },
  cagedfast: { body: "soul-core-of-tacati+tecrods-gaze+panther-idol", boots: "perfect-robust-rune+perfect-robust-rune+perfect-robust-rune", gloves: "perfect-robust-rune+perfect-robust-rune+perfect-robust-rune", helmet: "raven-touched-shard+legacy-of-greymake", weapon: "idol-of-the-martyr", weapon2: "idol-of-greust" },
  atkspeed: { body: "soul-core-of-tacati+tecrods-gaze+panther-idol", boots: "perfect-robust-rune+perfect-robust-rune+perfect-robust-rune", gloves: "perfect-robust-rune+perfect-robust-rune+perfect-robust-rune", helmet: "raven-touched-shard+legacy-of-greymake", weapon2: "idol-of-greust+ox-idol" },
  giants: { body: "tecrods-gaze+soul-core-of-jiquani", boots: "perfect-robust-rune+perfect-robust-rune+perfect-robust-rune", gloves: "perfect-robust-rune+perfect-robust-rune+perfect-robust-rune", helmet: "raven-touched-shard+legacy-of-greymake", weapon: "perfect-iron-rune+perfect-iron-rune", weapon2: "idol-of-the-sycophant+idol-of-the-martyr" },
};
export const squireSockets: Record<"maces" | "caged", Record<string, string>> = {
  maces: { weapon: "greater-rune-of-alacrity", offhand: "fenumus-rune-of-agony", body: "perfect-robust-rune+perfect-robust-rune", boots: "perfect-robust-rune", gloves: "idol-of-sirrius", helmet: "perfect-robust-rune" },
  caged: { weapon: "saqawals-rune-of-the-sky+idol-of-the-sycophant+fenumus-rune-of-agony", body: "perfect-robust-rune+perfect-robust-rune", boots: "perfect-robust-rune", gloves: "cadigans-epiphany", helmet: "tzamotos-soul-core-of-ferocity" },
};
