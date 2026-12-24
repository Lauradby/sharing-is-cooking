import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: process.env.BASE_PATH || "/sharing-is-cooking/",
  plugins: [react()],
  build: { target: "es2022" },
});
