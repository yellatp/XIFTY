import { defineConfig, build as viteBuild } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { resolve } from 'path'
import fs from 'fs'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'build-extension',
      async closeBundle() {
        // Guard against recursive invocation from the nested viteBuild
        if (process.env.__XIFTY_CONTENT_BUILD__) return
        process.env.__XIFTY_CONTENT_BUILD__ = '1'

        try {
          // Build content.tsx as a SELF-CONTAINED IIFE.
          // Chrome content_scripts cannot use ES-module `import` statements —
          // they are injected into the page as plain scripts, not as modules.
          await viteBuild({
            configFile: false,
            logLevel: 'warn',
            plugins: [react(), tailwindcss()],
            // Replace process.env.NODE_ENV — it doesn't exist in browser content scripts
            // and React's dev build references it, causing "process is not defined"
            define: { 'process.env.NODE_ENV': '"production"' },
            build: {
              lib: {
                entry: resolve(__dirname, 'src/content.tsx'),
                formats: ['iife'],
                name: 'XiftyScout',
                fileName: () => 'content.js',
              },
              outDir: 'dist',
              emptyOutDir: false,
              rollupOptions: {
                output: {
                  // Ensure the extracted CSS is always named content.css
                  assetFileNames: (info) =>
                    (info.names?.[0] ?? '').endsWith('.css')
                      ? 'content.css'
                      : '[name].[ext]',
                },
              },
            },
          })
        } finally {
          delete process.env.__XIFTY_CONTENT_BUILD__
        }

        // Rename the popup's CSS to a stable name and patch index.html
        const distDir = 'dist'
        const popupCss = fs
          .readdirSync(distDir)
          .filter((f) => f.endsWith('.css') && f !== 'content.css')
        for (const f of popupCss) {
          fs.renameSync(`${distDir}/${f}`, `${distDir}/popup.css`)
          const htmlPath = `${distDir}/index.html`
          if (fs.existsSync(htmlPath)) {
            const html = fs.readFileSync(htmlPath, 'utf-8').split(f).join('popup.css')
            fs.writeFileSync(htmlPath, html)
          }
        }

        // Copy manifest
        fs.copyFileSync('manifest.json', 'dist/manifest.json')

        // Copy icon PNGs
        const iconSrc = 'public/icons'
        const iconDst = 'dist/icons'
        fs.mkdirSync(iconDst, { recursive: true })
        for (const f of fs.readdirSync(iconSrc)) {
          fs.copyFileSync(`${iconSrc}/${f}`, `${iconDst}/${f}`)
        }
      },
    },
  ],
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: {
        // content is built separately as IIFE by the plugin above
        popup: resolve(__dirname, 'index.html'),
      },
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: '[name].js',
        assetFileNames: '[name].[ext]',
      },
    },
  },
})
