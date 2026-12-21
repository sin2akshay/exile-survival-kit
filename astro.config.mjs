import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import preact from "@astrojs/preact";

export default defineConfig({
  site: "https://sin2akshay.github.io",
  base: "/exile-survival-kit",
  trailingSlash: "always",
  integrations: [mdx(), preact()],
});
