/**
 * Generates extension icons (16, 48, 128 px PNGs) from the SVG logo mark
 * using sharp. Run once: node scripts/gen-icons.mjs
 */
import sharp from 'sharp'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const outDir = path.resolve(__dirname, '../public/icons')
fs.mkdirSync(outDir, { recursive: true })

// Inline SVG — same design as Logo.tsx, no external file needed
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%"   stop-color="#405DE6"/>
      <stop offset="33%"  stop-color="#833AB4"/>
      <stop offset="66%"  stop-color="#C13584"/>
      <stop offset="100%" stop-color="#FD1D1D"/>
    </linearGradient>
  </defs>
  <rect width="100" height="100" rx="22" fill="url(#bg)"/>
  <rect x="43.5" y="19" width="13" height="62" rx="6.5" fill="white" transform="rotate(45 50 50)"/>
  <rect x="43.5" y="19" width="13" height="62" rx="6.5" fill="white" transform="rotate(-45 50 50)"/>
</svg>`

const buf = Buffer.from(svg)
for (const size of [16, 48, 128]) {
  await sharp(buf).resize(size, size).png().toFile(path.join(outDir, `icon${size}.png`))
  console.log(`✓ icon${size}.png`)
}
