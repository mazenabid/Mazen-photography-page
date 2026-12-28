import { awardPhotos, collections, imageSource, thumbnailSource } from './photos.js'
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
  const figure = find('figure')
  const caption = find('figcaption')
  const browse = find('.browse')
  const dismiss = find('.dismiss')
  const indexPanel = find('.index')
  const filters = find('.filters')
  const thumbnails = find('.thumbnails')
  const count = find('.view-index')
  let selection, current, opener
  let category, gridScroll, gridFocus

  function displayPhoto(position, origin = null, direction = 0) {
    if (!indexPanel.hidden) gridScroll = thumbnails.scrollTop
    current = (position + selection.length) % selection.length
    const photo = selection[current]
    stage.hidden = false
    indexPanel.hidden = true
    browse.hidden = false
    browse.setAttribute('aria-label', 'Browse photographs')
    browse.querySelector('use').setAttribute('href', '#grid')
    count.textContent = `${current + 1} / ${selection.length}`
    // A new element prevents the browser from retaining the previous frame
    // under a new caption while a large photograph loads.
    const image = new Image(photo.width, photo.height)
    if (awardPhotos.has(photo)) image.style.setProperty('--award-limit', Math.round(photo.width * .8) + 'px')
    image.alt = photo.alt
    image.fetchPriority = 'high'
    image.hidden = true
    figure.querySelector('img').replaceWith(image)
    figure.setAttribute('aria-busy', 'true')
    caption.textContent = photo.title
    image.onload = () => {
      if (!image.isConnected || stage.hidden || !viewer.open) return
      image.hidden = false
      figure.removeAttribute('aria-busy')
      reveal(image, origin, direction)
    }
    image.onerror = () => {
      if (!image.isConnected) return
      figure.removeAttribute('aria-busy')
      caption.textContent = 'Unable to load ' + photo.title
    }
    image.src = imageSource(photo)
  }

  function filterPhotos(name) {
    category = name
    gridFocus = null
    gridScroll = 0
    const photos = collections[category]
    for (const filter of filters.children) {
      filter.setAttribute('aria-pressed', String(filter.textContent === category))
    }
    const active = filters.querySelector('[aria-pressed="true"]')
    if (active && filters.scrollWidth > filters.clientWidth) {
      active.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'instant' })
    }
    thumbnails.replaceChildren(...photos.map((photo, position) => {
      const button = document.createElement('button')
      button.dataset.photo = photo.id
      const thumb = new Image(photo.width, photo.height)
      thumb.alt = photo.alt
      thumb.loading = 'lazy'
      thumb.decoding = 'async'
      thumb.src = thumbnailSource(photo)
      button.setAttribute('aria-label', 'View ' + photo.title)
      button.append(thumb)
      button.onclick = () => {
        selection = photos
        gridFocus = button
        displayPhoto(position, thumb.getBoundingClientRect())
        browse.focus({ preventScroll: true })
      }
      return button
    }))
    thumbnails.scrollTop = 0
  }

  function displayIndex(canReturn) {
    stage.hidden = true
    indexPanel.hidden = false
    browse.hidden = !canReturn
    browse.setAttribute('aria-label', 'Return to photograph')
    browse.querySelector('use').setAttribute('href', '#chevron')
    count.textContent = 'Photographs'
    // Keep the existing thumbnail nodes when returning from a photograph.
    if (!thumbnails.childElementCount) filterPhotos(category)
    thumbnails.scrollTop = gridScroll
    const target = gridFocus || filters.querySelector('[aria-pressed="true"]')
    target.focus({ preventScroll: true })
  }

  for (const category of Object.keys(collections)) {
    const button = document.createElement('button')
    button.textContent = category
    button.onclick = () => {
      if (button.getAttribute('aria-pressed') !== 'true') filterPhotos(category)
    }
    filters.append(button)
  }

  const step = direction => displayPhoto(current + direction, null, direction)
  find('.prev').onclick = () => step(-1)
  find('.next').onclick = () => step(1)
  browse.onclick = () => {
    if (indexPanel.hidden) {
      displayIndex(true)
    } else {
      gridFocus = null
      displayPhoto(current)
    }
  }
  dismiss.onclick = () => viewer.close()
  viewer.addEventListener('click', event => {
    if (event.target.matches('.viewer, .view-header, .view-stage, figure')) viewer.close()
  })
  viewer.addEventListener('close', () => {
    thumbnails.replaceChildren()
    gridFocus = null
    if (opener?.isConnected) opener.focus({ preventScroll: true })
    opener = null
  })
  // The native dialog handles Escape, focus trapping and background inertness.
  viewer.addEventListener('keydown', event => {
    if (event.altKey || event.metaKey || event.ctrlKey) return
    if (stage.hidden) {
      const group = event.target.parentElement
      if (group !== filters && group !== thumbnails) return
      const items = Array.from(group.children)
      const index = items.indexOf(event.target)
      const columns = group === thumbnails
        ? getComputedStyle(thumbnails).gridTemplateColumns.split(' ').length : 1
      const next = {
        ArrowLeft: index - 1, ArrowRight: index + 1,
        ArrowUp: index - columns, ArrowDown: index + columns,
        Home: 0, End: items.length - 1,
      }[event.key]
      if (next === undefined) return
      event.preventDefault()
      const target = items[Math.max(0, Math.min(items.length - 1, next))]
      target.focus({ preventScroll: true })
      target.scrollIntoView({ block: 'nearest', behavior: 'instant' })
      return
    }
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
    const ids = new Set(photos.map(photo => photo.id))
    category = Object.keys(collections).find(key => {
      const group = collections[key]
      return group.length === ids.size && group.every(photo => ids.has(photo.id))
    }) || 'All'
    viewer.showModal()
    if (showIndex) {
      displayIndex(false)
    } else {
      displayPhoto(index, origin)
    }
  }
}
