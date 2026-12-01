import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { ViteImageOptimizer } from 'vite-plugin-image-optimizer';
import { resolve } from "path";
import { fileURLToPath } from "url";
import path from "path";
import { readFileSync } from "fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Метка сборки: версия из package.json + время + коммит.
// Нужна, чтобы после деплоя можно было проверить, какой именно билд лежит на хостинге
// (футер «Версия», <meta name="build-time">, /version.json). Без этого непонятно,
// старые файлы на сервере или старый кэш у пользователя.
const APP_VERSION = process.env.npm_package_version || "0.0.0";
const BUILD_TIME = new Date().toISOString();

function readGitCommit() {
  try {
    const gitDir = resolve(__dirname, ".git");
    const head = readFileSync(path.join(gitDir, "HEAD"), "utf8").trim();
    if (head.startsWith("ref:")) {
      const ref = readFileSync(path.join(gitDir, head.slice(4).trim()), "utf8").trim();
      return ref.slice(0, 7);
    }
    return head.slice(0, 7);
  } catch {
    return "unknown";
  }
}

const GIT_COMMIT = readGitCommit();

/** Пишет /version.json и метатеги в HTML — для проверки деплоя. */
function buildInfoPlugin() {
  const info = { version: APP_VERSION, builtAt: BUILD_TIME, commit: GIT_COMMIT };
  return {
    name: "build-info",
    transformIndexHtml(html) {
      return html.replace(
        "</head>",
        `    <meta name="app-version" content="${info.version}" />\n` +
          `    <meta name="build-time" content="${info.builtAt}" />\n` +
          `    <meta name="build-commit" content="${info.commit}" />\n` +
          `  </head>`,
      );
    },
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "version.json",
        source: JSON.stringify(info, null, 2),
      });
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  base: "/",
  define: {
    "import.meta.env.VITE_APP_VERSION": JSON.stringify(APP_VERSION),
    "import.meta.env.VITE_BUILD_TIME": JSON.stringify(BUILD_TIME),
    "import.meta.env.VITE_BUILD_COMMIT": JSON.stringify(GIT_COMMIT),
  },
  plugins: [
    react(),
    buildInfoPlugin(),
    VitePWA({
      registerType: "autoUpdate",
      // Регистрируем SW сами (src/pwa.ts) — только так можно задать updateViaCache: 'none'
      // и перезагрузить страницу, когда новый SW реально встал.
      injectRegister: null,
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"],
        maximumFileSizeToCacheInBytes: 3145728, // 3 MB
        // Удалять precache-бакеты прошлых сборок, иначе они копятся в Cache Storage.
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            // Контент (/data/*.json) правится через админку и должен появляться сразу.
            // StaleWhileRevalidate отдавал предыдущую версию и «залипал» навсегда, если
            // ревалидация не отвечала 200 → перезаписывать кэш было нечем.
            urlPattern: ({ url }) => url.pathname.startsWith("/data"),
            handler: "NetworkFirst",
            options: {
              cacheName: "api-cache",
              networkTimeoutSeconds: 3,
              expiration: {
                maxEntries: 40,
                maxAgeSeconds: 60 * 60 * 24 * 7, // неделя офлайн-запаса
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
      manifest: {
        name: "Музыкальное искусство эстрады",
        short_name: "МИЭ",
        description: "Сайт эстрадного отделения Липецкого колледжа искусств",
        theme_color: "#D4AF37",
        background_color: "#0a0a0a",
        display: "standalone",
        scope: "/",
        start_url: "/",
        icons: [
          {
            src: "Logo/jazzcollege48_icon_192x192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "Logo/jazzcollege48_icon_512x512.png",
            sizes: "512x512",
            type: "image/png",
          },
          {
            src: "Logo/jazzcollege48_icon_512x512_no_background.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any maskable",
          },
        ],
      },
    }),
    ViteImageOptimizer({
      jpg: {
        quality: 75,
      },
      jpeg: {
        quality: 75,
      },
      png: {
        quality: 75,
      },
    }),
  ],
  resolve: {
    alias: {
      "@nestjs/testing": path.resolve(
        __dirname,
        "node_modules/@nestjs/testing",
      ),
    },
    extensions: [".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs"],
  },
  css: {
    modules: {
      localsConvention: "camelCaseOnly",
      scopeBehaviour: "local",
      generateScopedName: "[name]__[local]--[hash:base64:5]",
    },
  },
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, "index.html"),
        admin: resolve(__dirname, "admin.html"),
      },
    },
  },
});
