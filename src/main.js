import { covers, collections, findPhoto, previewSource } from './photos.js'
import { createViewer } from './viewer.js'
import { createCollections } from './collections.js'
import { startMotion } from './motion.js'

const $ = selector => document.querySelector(selector)
const openViewer = createViewer()
const root = document.documentElement
$('#year').textContent = new Date().getFullYear()

function setDark(value) {
  root.classList.toggle('dark', value)
  const label = value ? 'Light mode' : 'Dark mode'
  $('.theme').setAttribute('aria-label', label)
  $('.theme use').setAttribute('href', value ? '#sun' : '#moon')
  $('.theme span').textContent = label
  $('meta[name="theme-color"]').content = value ? '#09090b' : '#f5f5f7'
}
try { setDark(localStorage.getItem('mazen-inlay-theme') === 'dark') } catch { setDark(false) }

const menu = $('.menu')
const nav = $('#nav')
function setMenu(open) {
  nav.classList.toggle('open', open)
  menu.setAttribute('aria-expanded', String(open))
  menu.querySelector('use').setAttribute('href', open ? '#close' : '#menu')
}
menu.onclick = () => setMenu(!nav.classList.contains('open'))
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) setMenu(false)
})
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false)
    menu.focus()
  }
})
$('.topbar').addEventListener('focusin', () => $('.topbar').classList.remove('away'))
$('.topbar').addEventListener('focusout', e => {
  if (e.relatedTarget && !$('.topbar').contains(e.relatedTarget)) setMenu(false)
})

for (const group of document.querySelectorAll('.collection')) {
  const name = group.dataset.collection
  for (const id of covers[name]) {
    const photo = findPhoto(id)
    const thumb = document.createElement('button')
    thumb.dataset.photo = id
    thumb.setAttribute('aria-label', 'View ' + photo.title)
    thumb.setAttribute('aria-haspopup', 'dialog')
    const img = new Image()
    img.loading = 'lazy'
    img.src = previewSource(photo)
    img.alt = photo.alt
    thumb.append(img)
    thumb.onclick = () => openViewer(collections[name], collections[name].indexOf(photo), thumb)
    group.querySelector('.mosaic').append(thumb)
  }
}
for (const button of document.querySelectorAll('.open-set')) {
  const name = button.closest('[data-collection]').dataset.collection
  button.onclick = () => {
    const opener = nav.contains(button) && menu.offsetWidth ? menu : button
    openViewer(collections[name], 0, opener, true)
  }
}

function awardPhoto(photo, collection) {
  const button = document.createElement('button')
  button.setAttribute('aria-label', 'View ' + photo.title)
  button.setAttribute('aria-haspopup', 'dialog')
  const img = new Image(photo.width, photo.height)
  img.loading = 'lazy'
  img.alt = photo.alt
  img.src = previewSource(photo)
  button.append(img)
  button.onclick = () => openViewer(collection, collection.indexOf(photo), button)
  return button
}
const features = collections['VSCO features']
$('.recognition .vsco-trio').append(...features.map(photo => awardPhoto(photo, features)))
$('.calista-photo').append(awardPhoto(findPhoto('framing-regina'), collections['Black and white']))

const mountain = $('.particle-photo')
const peak = findPhoto('alberta-clouds')
mountain.querySelector('img').src = previewSource(peak)
mountain.onclick = () => openViewer(collections.Landscapes, collections.Landscapes.indexOf(peak), mountain)

const motion = startMotion(openViewer)
$('.theme').onclick = () => {
  const dark = !root.classList.contains('dark')
  setDark(dark)
  try { localStorage.setItem('mazen-inlay-theme', dark ? 'dark' : 'light') } catch { /* private browsing */ }
  if (menu.offsetWidth) menu.focus({ preventScroll: true })
  motion.repaint()
}

// The collections index is a separate view. Hash links let the offline
// export keep the same URLs and browser history as the hosted site.
const home = $('#portfolio')
const page = $('#collection-page')
const indexLink = $('nav [href="#collections"]')
const backToTop = $('footer a')
const homeTitle = document.title
let heading

function route() {
  if ($('.cinema').open) $('.cinema').close()
  const atIndex = location.hash === '#collections'
  if (atIndex !== home.hidden) {
    if ($('.viewer').open) $('.viewer').close()
    if (!heading) heading = createCollections(page, openViewer)
    setMenu(false)
    home.hidden = atIndex
    page.hidden = !atIndex
    document.title = atIndex ? 'Collections — ' + homeTitle : homeTitle
    backToTop.hash = atIndex ? 'collections' : 'home'
    $('.topbar').classList.remove('away')
    if (atIndex) {
      indexLink.setAttribute('aria-current', 'page')
      window.scrollTo({ top: 0, behavior: 'instant' })
      heading.focus({ preventScroll: true })
    } else {
      indexLink.removeAttribute('aria-current')
      motion.measure()
      const target = document.getElementById(location.hash.slice(1))
      if (history.state?.portfolioY != null) {
        window.scrollTo({ top: history.state.portfolioY, behavior: 'instant' })
      } else {
        (target || document.body).scrollIntoView({ behavior: 'instant' })
      }
    }
  }
  // Earlier bookmarks linked directly to Night sky.
  if (location.hash === '#night' && !$('.viewer').open) {
    openViewer(collections['Night sky'], 0, indexLink, true)
  }
}

document.addEventListener('click', event => {
  const link = event.target.closest('a[href="#collections"]')
  if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  if (home.hidden) {
    event.preventDefault()
    window.scrollTo({ top: 0 })
    heading.focus({ preventScroll: true })
  } else {
    history.replaceState({ ...history.state, portfolioY: scrollY }, '')
  }
})
window.addEventListener('hashchange', route)
window.addEventListener('load', () => {
  route()
  if (location.hash === '#inlay' && performance.getEntriesByType('navigation')[0]?.type === 'navigate') {
    $('#inlay').scrollIntoView({ behavior: 'instant' })
  }
  requestAnimationFrame(() => {
    root.classList.add('ready')
    if (location.hash === '#inlay') $('.topbar').classList.remove('away')
  })
}, { once: true })
