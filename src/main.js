import { covers, collections, findPhoto, imageSource } from './photos.js'
import { createViewer } from './viewer.js'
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
try { setDark(localStorage.getItem('mazzen-inlay-theme') === 'dark') } catch { setDark(false) }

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
    img.src = imageSource(photo)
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
const mountain = $('.particle-photo')
mountain.querySelector('img').src = imageSource(findPhoto('alberta-clouds'))
mountain.onclick = () => openViewer(collections.Landscapes, 0, mountain)

const repaint = startMotion(openViewer)
$('.theme').onclick = () => {
  const dark = !root.classList.contains('dark')
  setDark(dark)
  try { localStorage.setItem('mazzen-inlay-theme', dark ? 'dark' : 'light') } catch { /* private browsing */ }
  if (menu.offsetWidth) menu.focus({ preventScroll: true })
  repaint()
}

window.addEventListener('load', () => {
  if (location.hash === '#inlay' && performance.getEntriesByType('navigation')[0]?.type === 'navigate') {
    $('#inlay').scrollIntoView({ behavior: 'instant' })
  }
  requestAnimationFrame(() => {
    root.classList.add('ready')
    if (location.hash === '#inlay') $('.topbar').classList.remove('away')
  })
}, { once: true })
