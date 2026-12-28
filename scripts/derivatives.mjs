// Make smaller images for the moving frames and the grid. Keep the submitted
// JPEGs untouched for the full-screen viewer. Only rebuild changed files.
import { mkdir, stat } from 'node:fs/promises'
import { statSync } from 'node:fs'
import { photos, collections, featured, moezReel } from '../src/photos.js'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = resolve(import.meta.dirname, '../public')
const recipe = (await stat(fileURLToPath(import.meta.url))).mtimeMs
const sizes = [
  { folder: 'thumbs', edge: 540, quality: 80 },
  { folder: 'previews', edge: 1440, quality: 86 },
]
for (const { folder } of sizes) await mkdir(join(root, folder), { recursive: true })

const files = photos.map(photo => photo.id + '.jpg')
if (new Set(files).size !== files.length) throw new Error('Repeated photo ID')
for (const group of [...Object.values(collections), featured, moezReel]) {
  if (group.some(photo => !photo)) throw new Error('Unknown photo ID in a collection or reel')
}
async function processQueue() {
  while (files.length) {
    const file = files.pop()
    const source = join(root, 'images', file)
    const changed = Math.max(recipe, (await stat(source)).mtimeMs)
    for (const { folder, edge, quality } of sizes) {
      const out = join(root, folder, file.replace(/\.jpg$/, '.webp'))
      const existing = statSync(out, { throwIfNoEntry: false })
      if (existing?.size && existing.mtimeMs >= changed) continue
      await sharp(source)
        .autoOrient()
        .resize(edge, edge, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality })
        .toFile(out)
    }
  }
}

await Promise.all([processQueue(), processQueue(), processQueue()])
