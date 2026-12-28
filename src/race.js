import { collections, imageSource, previewSource, thumbnailSource } from './photos.js'
import { drawCutout } from './apex.js'
import './race.css'

const clamp = n => Math.min(1, Math.max(0, n))
const mix = (a, b, t) => a + (b - a) * t
function ease(start, end, p) {
  const u = clamp((p - start) / (end - start))
  return u * u * (3 - 2 * u)
}

// The number on the car doubles as a pair of photographic windows.
// Construct both on the same grid so the slant matches the panel edges.
function numberMask(x, y, size, height) {
  const five = new Path2D(`M 0 0 H 70 V 20 H 23 V 35 H 47
    Q 70 35 70 56 V 78 Q 70 100 47 100 H 0 V 79 H 43
    Q 47 79 47 75 V 60 Q 47 55 43 55 H 0 Z`)
  const path = new Path2D()
  const s = size / 100
  for (const offset of [-73, 3]) {
    path.addPath(five, new DOMMatrix([s, 0, -.21*s, height/100, x + s * (offset + 10.5), y - height/2]))
  }
  return path
}

function slice(ctx, left, right, h, slant) {
  ctx.beginPath()
  ctx.moveTo(left + slant, 0)
  ctx.lineTo(right + slant, 0)
  ctx.lineTo(right - slant, h)
  ctx.lineTo(left - slant, h)
  ctx.closePath()
  ctx.clip()
}

// Fill one unmoving plane. Only its crop and the mask above it change.
function cover(ctx, img, x, w, h, fx, fy, zoom = 1) {
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight) * zoom
  const width = img.naturalWidth * scale
  const height = img.naturalHeight * scale
  ctx.drawImage(img, x + (w - width) * fx, (h - height) * fy, width, height)
}

function compose(ctx, frames, p) {
  const { width: w, height: h } = ctx.canvas
  const compact = w < h
  const cut = ease(.09, .39, p)
  const pass = ease(.54, .85, p)
  // In shallow windows the number occupies less of the width. Bring in the
  // next photo earlier so it follows the cutout across the same gap.
  const wide = ease(2.45, 3.6, w / h)
  const finish = ease(.55 - .05 * wide, .91 - .02 * wide, p)
  const slant = Math.min(.105 * h, .10 * w)
  const gutter = Math.min(w, h) * .016
  const [apex, crowd, wheel, fans, track] = frames
  const center = w * (.5 - .65 * pass)
  const size = Math.min(w * .56, h * .96)
  const digitHeight = compact ? Math.min(w * .92, h * .87) : size
  ctx.clearRect(0, 0, w, h)

  // The crowd and the blurred wheel meet at the spine of the two fives.
  if (cut > 0 && finish < 1) {
    ctx.save()
    ctx.globalAlpha = ease(.09, .17, p)
    ctx.clip(numberMask(center, h * .5, size, digitHeight))
    ctx.translate(0, (h - digitHeight) / 2)
    const lean = .105 * size
    ctx.save()
    slice(ctx, -w, center, digitHeight, lean)
    cover(ctx, crowd, center - .85 * size, .96 * size, digitHeight, .55, .6, 1.13 - .1 * p)
    ctx.restore()
    ctx.save()
    slice(ctx, center, w * 2, digitHeight, lean)
    // Keep the wheel in the upper stroke, just below the trackside signage.
    const wheelWidth = digitHeight * (1.68 + .14 * p)
    const wheelHeight = wheelWidth * wheel.naturalHeight / wheel.naturalWidth
    ctx.drawImage(wheel, center + .21 * size - .40 * wheelWidth, digitHeight - wheelHeight, wheelWidth, wheelHeight)
    ctx.restore()
    ctx.restore()
  }

  // Diagonal shutters part to expose the number, leaving the car in register
  // with its source photograph until it reaches the edge of the paper.
  const cx = mix(w * (compact ? .58 : .717), center, cut) - w * .36 * pass
  const cy = h * (.49 + .045 * cut + .16 * pass)
  const carWidth = mix(Math.max(w * (compact ? .54 : .264), h * .29), size * (compact ? 1.36 : 1.045), cut)
  const scale = carWidth / 537
  const originX = cx - 881 * scale
  const originY = cy - 1085 * scale
  if (cut < 1) {
    const bounds = compact ? [-.15,.34,.82,1.15] : [-.15,.176,.367,.602,.832,1.15]
    const panes = compact ? [[crowd,.5,.6], [apex], [wheel,.42,.87]]
      : [[crowd,.45,.42], [fans,.57,.55], [wheel,.4,.94], [apex], [track,.37,.82]]
    for (const [i,[photo, fx, fy]] of panes.entries()) {
      const mid = (bounds[i] + bounds[i+1]) * w / 2
      const c = photo === apex ? cx : mid - cut * .18 * w
      const radius = ((bounds[i+1] - bounds[i]) * w - gutter) / 2
      const open = 1 - ease(.09 + .023 * i, .29 + .025 * i, p)
      if (open < .003) continue
      ctx.save()
      slice(ctx, c - radius * open, c + radius * open, h, slant)
      if (photo === apex) {
        ctx.drawImage(photo, originX, originY, 1702 * scale, 2560 * scale)
      } else {
        const extra = radius + slant
        cover(ctx, photo, c - extra, 2 * extra, h, fx, fy, 1 + cut * .18)
      }
      ctx.restore()
    }
  }
  if (pass < 1) drawCutout(ctx, apex, originX, originY, scale * 1702, size * .009 * ease(.23, .40, p))

  // Successive exposures of Trackside slide into one continuous photograph.
  if (finish > 0) {
    const edge = w + slant - (w + 2 * slant) * finish
    const step = (w + 2 * slant) / 6
    for (let i = 0; i < 6; i++) {
      const right = w + slant - i * step
      if (right - edge < .1) break
      const lag = clamp((right - edge) / step)
      const shift = (1 - lag) * step * .54
      ctx.save()
      slice(ctx, Math.max(right - step, edge), right + 1, h, slant)
      cover(ctx, track, shift, w, h, .405, .85, 1 + (1 - finish) * .24)
      ctx.restore()
    }
  }
  return finish >= .5
}

export function createRace(openViewer, schedule) {
  const section = document.querySelector('.race')
  const stage = section.querySelector('.race-stage')
  const scene = section.querySelector('.race-scene')
  const canvas = scene.querySelector('canvas')
  const ctx = canvas.getContext('2d')
  const still = scene.querySelector('.race-still')
  const strip = section.querySelector('.race-strip')
  const caption = section.querySelector('.race-caption')
  const photos = collections['Formula 1']
  const order = ['at-the-apex', 'grandstand', 'wheelspin', 'top-row', 'trackside']
  let current, frames, start, travel, height, previous

  still.src = imageSource(photos.find(photo => photo.id === order[0]))
  scene.onclick = () => openViewer(photos, photos.indexOf(current), scene)
  for (const [index, photo] of photos.entries()) {
    const button = document.createElement('button')
    button.dataset.photo = photo.id
    button.setAttribute('aria-label', 'View ' + photo.title)
    button.setAttribute('aria-haspopup', 'dialog')
    button.onclick = () => openViewer(photos, index, button)
    const image = new Image()
    image.loading = 'lazy'
    image.alt = ''
    image.src = thumbnailSource(photo)
    button.append(image)
    strip.append(button)
  }

  function select(id) {
    if (current?.id === id) return
    current = photos.find(photo => photo.id === id)
    caption.textContent = current.title
    scene.setAttribute('aria-label', 'View ' + current.title)
    for (const button of strip.children) {
      button.setAttribute('aria-pressed', String(button.dataset.photo === id))
    }
  }
  select(order[0])

  // Load the large sources only when the sequence approaches the viewport.
  // Until every frame decodes the unmodified portrait remains visible.
  async function load() {
    still.loading = 'eager'
    const sources = order.map((id, index) => {
      if (!index) return still
      const image = new Image()
      image.src = previewSource(photos.find(photo => photo.id === id))
      return image
    })
    try {
      await Promise.all(sources.map(img => img.decode()))
      frames = sources
      schedule()
    } catch { /* Leave the original and its gallery controls available. */ }
  }
  const observer = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) {
      observer.disconnect()
      load()
    }
  }, { rootMargin: '100% 0px' })
  observer.observe(section)

  function measure() {
    start = section.getBoundingClientRect().top + scrollY
    height = stage.offsetHeight
    travel = section.offsetHeight - height
    const resolution = Math.min(devicePixelRatio, 2100 / scene.offsetWidth, 1800 / scene.offsetHeight)
    canvas.width = Math.round(scene.offsetWidth * resolution)
    canvas.height = Math.round(scene.offsetHeight * resolution)
    previous = null
  }

  function draw(y, reduced) {
    if (!frames || !ctx || y < start - height * 1.3 || y > start + travel + height) return
    const p = reduced || !travel ? .44 : clamp((y - start) / travel)
    if (p === previous) return
    previous = p
    const showTrackside = compose(ctx, frames, p)
    still.style.opacity = 0
    select(showTrackside ? order[4] : order[0])
  }
  return { measure, draw }
}
