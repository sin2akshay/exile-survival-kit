import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const patch = z.object({
  validFor: z.string().default("1.0"), // game version the guide was checked against
  checked: z.coerce.date(), // date the facts were last verified
});

const source = z.object({
  title: z.string(),
  url: z.url(),
  note: z.string().optional(),
});

const priceRef = z.object({
  slug: z.string(), // currency slug in the market helper data (e.g. "exalted")
  qty: z.number().default(1),
  fallbackDivine: z.number().optional(), // used if live prices fail
});

const base = {
  title: z.string(),
  summary: z.string(),
  ...patch.shape,
  confidence: z.enum(["verified", "consensus", "draft"]).default("consensus"),
  sources: z.array(source).min(1),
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
      drops: z.array(priceRef).default([]),
    }),
  }),
  crafting: defineCollection({
    loader: glob({ pattern: "**/*.mdx", base: "./src/content/crafting" }),
    schema: z.object({
      ...base,
      difficulty: z.enum(["beginner", "intermediate", "advanced"]),
      itemTypes: z.array(z.string()).default([]),
      currencies: z.array(priceRef).default([]),
    }),
  }),
};
