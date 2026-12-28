import { collections, previewSource } from './photos.js'
import './collections.css'

// Pair each portrait with a landscape and finish on a monochrome panorama.
const covers = {
  'Moez Street': 'moez-street',
  Landscapes: 'glacial-blue',
  'Night sky': 'aurora-lake',
  'City life': 'passing-figure',
  'Formula 1': 'at-the-apex',
  Events: 'lantern-light',
  'Black and white': 'sheer-rock',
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
    button.dataset.format = name === 'Black and white' ? 'panorama'
      : cover.width > cover.height ? 'landscape' : 'portrait'
    button.innerHTML = `
      <span class="album-image"></span>
      <span class="album-title">${name}</span>
      <span class="album-count">${photos.length} ${photos.length === 1 ? 'photo' : 'photos'}</span>
      <svg aria-hidden="true"><use href="#arrow"/></svg>`

    const image = new Image(cover.width, cover.height)
    image.loading = 'lazy'
    image.decoding = 'async'
    image.alt = ''
    image.src = previewSource(cover)
    button.querySelector('.album-image').append(image)
    button.onclick = () => openViewer(photos, 0, button, true)
    list.append(button)
  }

  return page.querySelector('h1')
}
