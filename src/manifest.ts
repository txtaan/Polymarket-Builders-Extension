import { defineManifest } from "@crxjs/vite-plugin";

export default defineManifest({
  manifest_version: 3,
  name: "Polymarket Builders",
  version: "1.0.0",
  description: "See Polymarket Builders Program stats on X profiles",
  permissions: ["storage"],
  host_permissions: ["https://builders.polymarket.com/*"],
  background: {
    service_worker: "src/background/service-worker.ts",
    type: "module",
  },
  content_scripts: [
    {
      matches: ["https://x.com/*", "https://twitter.com/*"],
      js: ["src/content/index.ts"],
    },
  ],
  options_ui: {
    page: "src/options/options.html",
    open_in_tab: true,
  },
});
