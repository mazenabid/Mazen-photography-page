import { collections, imageSource } from './photos.js'
import './viewer.css'

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

// Start at the thumbnail's visible crop. Uniform zoom and an animated inset
// reveal the full frame without stretching a portrait into a landscape.
function reveal(image, origin, direction) {
  image.getAnimations().forEach(animation => animation.cancel())
  if (reducedMotion.matches) return
  const frame = image.getBoundingClientRect()
  const start = {
    transform: direction ? `translateX(${direction * 32}px)` : 'scale(.95)',
    opacity: 0,
    filter: 'blur(6px)',
  }
  if (origin?.width && frame.width && frame.height) {
    const scale = Math.max(origin.width / frame.width, origin.height / frame.height)
    const x = origin.left - frame.left + (origin.width - frame.width) / 2
    const y = origin.top - frame.top + (origin.height - frame.height) / 2
    const insetX = Math.max(0, (frame.width - origin.width / scale) / 2)
    const insetY = Math.max(0, (frame.height - origin.height / scale) / 2)
    start.transform = `translate(${x}px, ${y}px) scale(${scale})`
    start.clipPath = `inset(${insetY}px ${insetX}px round ${12 / scale}px)`
    start.opacity = .75
    start.filter = 'blur(2px)'
  }
  image.animate([start, {
    transform: 'none', opacity: 1, filter: 'blur(0)', clipPath: 'inset(0 round 10px)',
  }], { duration: origin ? 480 : 300, easing: 'cubic-bezier(.22, .75, .2, 1)' })
}

export function createViewer() {
  const viewer = document.querySelector('.viewer')
  const find = selector => viewer.querySelector(selector)
  const stage = find('.view-stage')
  const image = find('figure img')
  const browse = find('.browse')
  const dismiss = find('.dismiss')
  const indexPanel = find('.index')
  const filters = find('.filters')
  const thumbnails = find('.thumbnails')
  const count = find('.view-index')
  let selection, current, opener

  function displayPhoto(position, origin = null, direction = 0) {
    current = (position + selection.length) % selection.length
    const photo = selection[current]
    stage.hidden = false
    indexPanel.hidden = true
    browse.hidden = false
    browse.setAttribute('aria-label', 'Browse all photographs')
    browse.querySelector('use').setAttribute('href', '#grid')
    count.textContent = `${current + 1} / ${selection.length}`
    image.width = photo.width
    image.height = photo.height
    image.alt = photo.alt
    image.src = imageSource(photo)
    find('figcaption').textContent = photo.title
    reveal(image, origin, direction)
  }

  function filterPhotos(category) {
    const photos = collections[category]
    for (const filter of filters.children) {
      filter.setAttribute('aria-pressed', String(filter.textContent === category))
    }
    thumbnails.replaceChildren(...photos.map((photo, position) => {
      const button = document.createElement('button')
      const thumb = new Image(photo.width, photo.height)
      thumb.alt = photo.alt
      thumb.src = imageSource(photo)
      button.setAttribute('aria-label', 'View ' + photo.title)
      button.append(thumb)
      button.onclick = () => {
        selection = photos
        displayPhoto(position, thumb.getBoundingClientRect())
        browse.focus({ preventScroll: true })
      }
      return button
    }))
    thumbnails.scrollTop = 0
  }

  function displayIndex(category, canReturn) {
    stage.hidden = true
    indexPanel.hidden = false
    browse.hidden = !canReturn
    browse.setAttribute('aria-label', 'Return to photograph')
    browse.querySelector('use').setAttribute('href', '#chevron')
    count.textContent = 'Photographs'
    filterPhotos(category)
  }

  for (const category of Object.keys(collections)) {
    const button = document.createElement('button')
    button.textContent = category
    button.onclick = () => filterPhotos(category)
    filters.append(button)
  }

  const step = direction => displayPhoto(current + direction, null, direction)
  find('.prev').onclick = () => step(-1)
  find('.next').onclick = () => step(1)
  browse.onclick = () => indexPanel.hidden ? displayIndex('All', true) : displayPhoto(current)
  dismiss.onclick = () => viewer.close()
  viewer.addEventListener('click', event => {
    if (event.target.matches('.viewer, .view-header, .view-stage, figure')) viewer.close()
  })
  viewer.addEventListener('close', () => {
    if (opener?.isConnected) opener.focus({ preventScroll: true })
    opener = null
  })
  // The native dialog handles Escape, focus trapping and background inertness.
  viewer.addEventListener('keydown', event => {
    if (stage.hidden || event.altKey || event.metaKey || event.ctrlKey) return
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    event.stopPropagation()
    step(event.key === 'ArrowLeft' ? -1 : 1)
  })

  let touch
  stage.addEventListener('touchstart', event => {
    touch = event.touches.length === 1 ? event.touches[0] : null
  }, { passive: true })
  stage.addEventListener('touchend', event => {
    if (!touch) return
    const dx = event.changedTouches[0].clientX - touch.clientX
    const dy = event.changedTouches[0].clientY - touch.clientY
    touch = null
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if (event.cancelable) event.preventDefault()
      step(dx < 0 ? 1 : -1)
    }
  }, { passive: false })

  return function openViewer(photos, index = 0, trigger = null, showIndex = false) {
    opener = trigger || document.activeElement
    const thumb = trigger?.matches('img') ? trigger : trigger?.querySelector('img')
    const origin = thumb?.getBoundingClientRect()
    selection = photos
    viewer.showModal()
    if (showIndex) {
      const ids = new Set(photos.map(photo => photo.id))
      const category = Object.keys(collections).find(key => {
        const group = collections[key]
        return group.length === ids.size && group.every(photo => ids.has(photo.id))
      })
      displayIndex(category || 'All', false)
    } else {
      displayPhoto(index, origin)
    }
  }
}
