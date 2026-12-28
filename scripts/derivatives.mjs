// Generate display copies without modifying submitted photographs.
import { mkdir, stat } from 'node:fs/promises'
import { statSync } from 'node:fs'
import { photos, collections, featured, moezReel, awardPhotos, imageFile } from '../src/photos.js'
import { join, resolve } from 'node:path'
import sharp from 'sharp'

const root = resolve(import.meta.dirname, '../public')
const recipe = Math.max(
  statSync(new URL(import.meta.url)).mtimeMs,
  statSync(new URL('../src/photos.js', import.meta.url)).mtimeMs,
)
const sizes = [
  { folder: 'thumbs', edge: 540, quality: 80 },
  { folder: 'previews', edge: 1440, quality: 86 },
]
for (const { folder } of sizes) await mkdir(join(root, folder), { recursive: true })

const queue = [...photos]
if (new Set(photos.map(photo => photo.id)).size !== photos.length) throw new Error('Repeated photo ID')
for (const group of [...Object.values(collections), featured, moezReel]) {
  if (group.some(photo => !photo)) throw new Error('Unknown photo ID in a collection or reel')
}
async function processQueue() {
  while (queue.length) {
    const photo = queue.pop()
    const award = awardPhotos.has(photo)
    const source = join(root, 'images', imageFile(photo))
    const changed = Math.max(recipe, (await stat(source)).mtimeMs)
    for (const { folder, edge, quality } of sizes) {
      const out = join(root, folder, photo.id + '.webp')
      const existing = statSync(out, { throwIfNoEntry: false })
      if (existing?.size && existing.mtimeMs >= changed) continue
      const image = sharp(source).autoOrient()
      if (!award || folder === 'thumbs') {
        image.resize(edge, edge, { fit: 'inside', withoutEnlargement: true })
      }
      if (award) {
        // Lift edge contrast gently while limiting halos against sky and clouds.
        image.sharpen({ sigma: .95, m1: .4, m2: 1.6, x1: 2, y2: 8, y3: 10 })
      }
      await image.webp(award ? { lossless: true } : { quality }).toFile(out)
    }
  }
}

await Promise.all([processQueue(), processQueue(), processQueue()])
