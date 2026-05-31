import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
import solid from "vite-plugin-solid";

export default defineConfig({
  plugins: [solid(), tailwindcss()],
  server: {
    proxy: {
      "/encode": "http://localhost:5117",
      "/decode": "http://localhost:5117",
      "/login": "http://localhost:5117",
      "/signup": "http://localhost:5117",
      "/logout": "http://localhost:5117",
      "/current_user": "http://localhost:5117",
    },
  },
});
