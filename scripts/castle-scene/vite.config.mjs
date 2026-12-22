import { defineConfig } from "vite";
export default defineConfig({ build: { lib: { entry: "scripts/castle-scene/scene.ts", name: "CastleScene", formats: ["iife"], fileName: () => "scene.js" }, outDir: "/tmp/render", emptyOutDir: false, minify: false } });
