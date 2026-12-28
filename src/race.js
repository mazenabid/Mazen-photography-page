import { collections, imageSource, previewSource, thumbnailSource } from './photos.js'
import { prepareApex } from './apex.js'
import './race.css'

const clamp = value => Math.max(0, Math.min(value, 1))

export function createRace(openViewer, schedule) {
  const section = document.querySelector('.race')
  const stage = section.querySelector('.race-stage')
  const scene = section.querySelector('.race-scene')
  const canvas = scene.querySelector('canvas')
  const ctx = canvas.getContext('2d')
  const still = scene.querySelector('.race-still')
  const finish = scene.querySelector('.race-finish')
  const strip = section.querySelector('.race-strip')
  const photos = collections['Formula 1']
  const first = photos.find(photo => photo.id === 'at-the-apex')
  const last = photos.find(photo => photo.id === 'trackside')
  let current, paint, start, travel, width, height, previous

  // Inline WebP headers can expose naturalWidth before the pixels are
  // decoded. Wait for load before caching the track or revealing the finish.
  let ready = false, finishReady = false
  still.onload = () => {
    ready = true
    schedule()
  }
  finish.onload = () => {
    finishReady = true
    previous = null
    schedule()
  }
  still.src = imageSource(first)
  finish.src = previewSource(last)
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

  function select(photo) {
    if (current === photo) return
    current = photo
    scene.setAttribute('aria-label', 'View ' + current.title)
    for (const button of strip.children) {
      button.toggleAttribute('data-current', button.dataset.photo === current.id)
    }
  }
  select(first)

  function measure() {
    start = section.getBoundingClientRect().top + scrollY
    height = stage.offsetHeight
    width = stage.offsetWidth
    travel = section.offsetHeight - height
    previous = null
  }

  function draw(y, reduced) {
    if (reduced || !ctx || !travel) {
      canvas.hidden = true
      finish.style.opacity = 0
      select(first)
      return
    }
    if (y < start - height * 1.35 || y > start + travel + height) return
    if (!ready) return
    if (!paint) paint = prepareApex(still)
    const p = clamp((y - start) / travel)
    const wipe = finishReady ? clamp((p - .645) / .275) : 0
    if (p === previous) return
    previous = p
    const resolution = Math.min(devicePixelRatio, 1920 / width, 1920 / height)
    if (canvas.width !== Math.round(width * resolution) || canvas.height !== Math.round(height * resolution)) {
      canvas.width = Math.round(width * resolution)
      canvas.height = Math.round(height * resolution)
    }
    canvas.hidden = wipe === 1
    if (wipe < 1) paint(ctx, Math.min(.8, p))
    if (!wipe) finish.style.opacity = 0
    if (wipe > 0) {
      // Pan into the second photograph in the same direction as the pass.
      const slide = (1 - wipe) ** 2
      finish.style.transform = 'translate3d(' + slide * 35 + '%,0,0) scale(' + (1 + slide * .34) + ')'
      finish.style.opacity = clamp(wipe * 3.6)
      finish.style.filter = slide > .001 ? 'blur(' + slide * 12 + 'px)' : ''
      const edge = (1 - wipe) * 125
      finish.style.clipPath = 'polygon(' + (edge - 25) + '% 0, 100% 0, 100% 100%, ' + edge + '% 100%)'
    }
    select(wipe < .5 ? first : last)
  }
  return { measure, draw }
}
