import { collections, previewSource } from './photos.js'
import './collections.css'

// Pair each portrait with a landscape, with a wider format for the last two series.
const covers = {
  'Moez Street': 'moez-street',
  Landscapes: 'glacial-blue',
  'Night sky': 'aurora-lake',
  'City life': 'passing-figure',
  'Formula 1': 'at-the-apex',
  Events: 'lantern-light',
  'Queen City Ex': 'blue-hour-swings',
  'Regina portraits': 'after-sundown',
  'Black and white': 'sheer-rock',
  'VSCO features': 'koi',
}

export function createCollections(page, openViewer) {
  page.innerHTML = `
    <div class="wrap">
      <div class="album-heading">
        <a href="#home"><svg aria-hidden="true"><use href="#arrow"/></svg>Back to home</a>
        <h1 tabindex="-1">Collections</h1>
        <button class="pill" type="button" aria-haspopup="dialog">
          <svg aria-hidden="true"><use href="#grid"/></svg>All photos (${collections.All.length})
        </button>
      </div>
      <div class="album-list"></div>
    </div>`

  const all = page.querySelector('button')
  all.onclick = () => openViewer(collections.All, 0, all, true)
  const list = page.querySelector('.album-list')
  const names = Object.keys(collections).filter(name => name !== 'All')
  const order = Object.keys(covers)
  names.sort((a, b) => order.indexOf(a) - order.indexOf(b))

  for (const name of names) {
    const photos = collections[name]
    const cover = photos.find(photo => photo.id === covers[name]) || photos[0]
    const button = document.createElement('button')
    button.type = 'button'
    button.setAttribute('aria-haspopup', 'dialog')
    button.className = 'album-cover'
    button.dataset.format = ['Black and white', 'VSCO features'].includes(name) ? 'panorama'
      : cover.width > cover.height ? 'landscape' : 'portrait'
    button.innerHTML = `
      <span class="album-image"></span>
      <span class="album-title">${name}</span>
      <span class="album-count">${photos.length} ${photos.length === 1 ? 'photo' : 'photos'}</span>
      <svg aria-hidden="true"><use href="#arrow"/></svg>`

    const frame = button.querySelector('.album-image')
    const triptych = name === 'VSCO features'
    if (triptych) frame.classList.add('vsco-trio')
    for (const photo of triptych ? photos : [cover]) {
      const image = new Image(photo.width, photo.height)
      image.loading = 'lazy'
      image.decoding = 'async'
      image.alt = ''
      image.src = previewSource(photo)
      frame.append(image)
    }
    button.onclick = () => openViewer(photos, 0, button, true)
    list.append(button)
  }

  const aerial = document.createElement('a')
  aerial.className = 'album-cover'
  aerial.href = '#from-above'
  aerial.dataset.format = 'panorama'
  aerial.innerHTML = `
    <span class="album-image"><img alt="" loading="lazy"></span>
    <span class="album-title">From Above</span>
    <span class="album-count">${document.querySelectorAll('.aerial video').length} drone clips</span>
    <svg aria-hidden="true"><use href="#arrow"/></svg>`
  aerial.querySelector('img').src = document.querySelector('.aerial video').poster
  list.append(aerial)

  return page.querySelector('h1')
}
