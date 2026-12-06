import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Port 5176: 5175 (root app) and 5174 (surgeryready-website preview) are taken.
export default defineConfig({
  plugins: [react()],
  server: { port: 5176, strictPort: true },
});
