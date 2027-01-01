import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

// One way to run a mechanic. A guide with several methods shows a card per method and a section per method.
const method = z.object({
  id: z.string(), // anchor: /farming/<guide>/#<id>
  title: z.string(),
  blurb: z.string(),
  investment: z.enum(["low", "medium", "high"]),
  speed: z.enum(["slow", "medium", "fast"]),
  risk: z.enum(["low", "medium", "high"]),
  profit: z.string().optional(), // only where a source gives a figure
  drops: z.array(z.string()).default([]), // currency slugs, best three or four
});

const patch = z.object({
  validFor: z.string().default("1.0"), // game version the guide was checked against
  checked: z.coerce.date(), // date the facts were last verified
});

const source = z.object({
  title: z.string(),
  url: z.url(),
  note: z.string().optional(),
});

// What a craft costs against what it sells for, in Divines. Currency inputs are repriced live.
const profit = z.object({
  fixed: z.number().default(0), // base and everything not listed in `inputs`
  inputs: z.array(z.object({ slug: z.string(), qty: z.number(), fallback: z.number() })).default([]), // fallback = price of one in Divines on `seen`
  sell: z.tuple([z.number(), z.number()]), // low and high asking price of the finished item
  per: z.string().default("item"),
  untested: z.boolean().default(false), // a step comes only from a video and has not been tried in game
  note: z.string(), // what the figure depends on
  seen: z.coerce.date(), // date of the reported prices
});

// What a craft uses up, shown as icons in the guide's sidebar.
const materials = z.object({
  base: z.string().optional(), // the item you start from
  use: z.array(z.string()).default([]), // currency slugs the main route needs, in the order used
  maybe: z.array(z.string()).default([]), // alternatives, fixes for a bad step and optional finishers
});

// Something a strategy can drop. Shown as an icon on cards and the board, and
// as a row in the guide's drop panel (with a live price when `priced` is true).
const drop = z.object({
  slug: z.string(), // icon and price key
  label: z.string().optional(), // defaults to the currency name
  group: z.string().default("Drops"), // heading in the guide's drop panel
  flag: z.enum(["chase", "unconfirmed"]).optional(), // chase = rare prize; unconfirmed = reported, not verified for 1.0
  priced: z.boolean().default(true),
  note: z.string().optional(),
  fallbackDivine: z.number().optional(),
});

const base = {
  game: z.enum(["poe2", "poe1"]).default("poe2"),
  title: z.string(),
  summary: z.string(),
  ...patch.shape,
  confidence: z.enum(["verified", "consensus", "draft"]).default("consensus"),
  sources: z.array(source).min(1),
  contents: z.boolean().optional(), // "On this page" list; long guides get it without asking
};

export const collections = {
  farming: defineCollection({
    loader: glob({ pattern: "**/*.mdx", base: "./src/content/farming" }),
    schema: z.object({
      ...base,
      tier: z.enum(["S", "A", "B", "C"]),
      investment: z.enum(["low", "medium", "high"]),
      speed: z.enum(["slow", "medium", "fast"]),
      risk: z.enum(["low", "medium", "high"]),
      build: z.string(), // what the character needs to do this
      waystone: z.string().optional(),
      featured: z.boolean().default(false), // the home page's "best low-risk pick"
      icon: z.string().optional(), // tile icon; defaults to the first drop
      drops: z.array(drop).default([]),
      status: z.enum(["complete", "incomplete"]).default("complete"), // incomplete = no setup steps written yet; shown as a marker on cards
      methods: z.array(method).default([]),
      boons: z.array(z.object({ title: z.string(), from: z.string() })).default([]),
    }),
  }),
  crafting: defineCollection({
    loader: glob({ pattern: "**/*.mdx", base: "./src/content/crafting" }),
    schema: z.object({
      ...base,
      difficulty: z.enum(["beginner", "intermediate", "advanced"]),
      itemTypes: z.array(z.string()).default([]),
      group: z.enum(["technique", "item", "general"]).default("technique"),
      slot: z.enum(["weapon", "body-armour", "helmet", "gloves-boots", "shield", "jewellery"]).optional(),
      budget: z.enum(["budget", "endgame"]).optional(),
      icon: z.string().optional(),
      profit: profit.optional(),
      materials: materials.optional(),
    }),
  }),
};
