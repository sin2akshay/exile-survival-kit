import { defineMiddleware } from "astro:middleware";
import { moneyPage } from "./lib/money";

// Runs while pages are built (and in dev): currency amounts in the page text become orb icons.
export const onRequest = defineMiddleware(async (_, next) => {
  const res = await next();
  if (!res.headers.get("content-type")?.includes("text/html")) return res;
  return new Response(moneyPage(await res.text()), { status: res.status, headers: res.headers });
});
