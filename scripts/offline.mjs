/**
 * Run `npm run build` followed by `node scripts/offline.mjs` to produce a
 * standalone, double-clickable copy beside the project. The online site
 * stays untouched. Instagram links still open in the user's browser.
 *
 * This project has a single Vite entry point and no split JavaScript chunks.
 * Gallery images are looked up by file stem through window.portfolioPhotos.
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'
import { photos as catalog } from '../src/photos.js'

const dist = resolve(import.meta.dirname, '../dist')
const output = resolve(import.meta.dirname, '../../Mazen-Inlay.html')
const read = path => readFileSync(join(dist, path), 'utf8')
const mime = {
  '.mp4': 'video/mp4',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
}

function dataUri(path) {
  const type = mime[extname(path).toLowerCase()]
  if (!type) throw new Error(`Unknown asset type for ${path}`)
  const bytes = readFileSync(join(dist, path))
  return `data:${type};base64,${bytes.toString('base64')}`
}

// The portable file uses the 1440px versions in the viewer. Keeping a
// separate thumbnail map avoids decoding every full frame in the grid.
const inlineImages = folder => Object.fromEntries(
  catalog.map(({ id }) => [id, dataUri(folder + '/' + id + '.webp')]),
)
const photos = inlineImages('previews')
const thumbs = inlineImages('thumbs')

// Only replace root-relative asset URLs, preserving SVG fragment references.
function inlineStylesheet(path) {
  const css = read(path).replace(/url\(\s*["']?(\/[^"')]+)["']?\s*\)/g,
    (_, asset) => `url("${dataUri(asset)}")`)
  return `<style>\n${css}\n</style>`
}

let html = read('index.html')
const entries = [...html.matchAll(/<script\b[^>]*\bsrc="(\/assets\/[^"]+\.js)"[^>]*><\/script>/g)]
if (entries.length !== 1 || /rel="modulepreload"/.test(html)) {
  throw new Error('Offline export requires a single bundled script. Check the Vite build.')
}
const [[scriptTag, scriptPath]] = entries
const script = read(scriptPath)
if (!script.includes('portfolioPhotos')) {
  throw new Error('The build lacks the offline photo lookup. Run npm run build first.')
}

html = html
  .replace(scriptTag, '')
  .replace('data-src="/films/from-above.mp4"', 'data-src="/films/scroll.mp4"')
  .replace(/<link\b[^>]*rel="preload"[^>]*>/g, '')
  .replace(/<link\b[^>]*href="(\/assets\/[^"]+\.css)"[^>]*>/g,
    (_, path) => inlineStylesheet(path))
  .replace(/\b(src|href|poster)="(\/[^"]+)"/g,
    (_, attribute, path) => `${attribute}="${dataUri(path)}"`)

// Assign the dictionary before the application initializes. The replacement
// callback keeps dollar signs in the generated JavaScript literal.
const serialize = map => JSON.stringify(map).replaceAll('<', '\\u003c')
const module = `<script type="module">\nwindow.portfolioPhotos = ${serialize(photos)};\nwindow.portfolioThumbs = ${serialize(thumbs)};\n${script}\n</script>`
html = html.replace('</body>', () => module + '\n</body>')

const licenses = readdirSync(join(dist, 'licenses'))
  .filter(file => file.endsWith('.txt'))
  .map(file => `<!--\n${read('licenses/' + file)}\n-->`)
  .join('\n')
writeFileSync(output, `${html}\n${licenses}\n`)
console.log(`Wrote ${output} with ${Object.keys(photos).length} photographs.`)
