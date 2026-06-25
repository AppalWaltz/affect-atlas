import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// IMPORTANT for GitHub Pages project sites:
// set base to "/<your-repo-name>/". For a user/org site or Vercel/Netlify, use "/".
export default defineConfig({
  plugins: [react()],
  base: process.env.VITE_BASE ?? "/affect-atlas/",
});
