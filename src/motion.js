import { createAerial } from './aerial.js'
import { featured, moezReel, previewSource, imageSource } from './photos.js'
import { createInlay, cutout } from './inlay.js'
import { createRace } from './race.js'
import { createParticles } from './particles.js'

const $ = selector => document.querySelector(selector)
const motionOff = matchMedia('(prefers-reduced-motion: reduce)')
const clamp = t => Math.max(0, Math.min(1, t))
const mix = (from, to, t) => from + (to - from) * t
const mod = (x, n) => ((x % n) + n) % n
function ease(from, to, value) {
  const t = clamp((value - from) / (to - from))
  return t * t * (3 - 2 * t)
}
function setFocus(el, amount, distance = 32) {
  el.style.opacity = amount
  el.style.filter = amount < 1 ? 'blur(' + (1 - amount) * 12 + 'px)' : ''
  el.style.transform = amount === 1 ? '' : 'translateY(' + (1 - amount) * distance + 'px)'
}

function photoWheel(holder, photos, openViewer, paint, repeat = false) {
  // Two copies let the outer edges of the short, horizontal filmstrip wrap.
  const items = repeat ? photos.concat(photos) : photos
  const wheel = { position: 0, target: 0, lastStep: 0, buttons: [] }
  const offset = index => mod(index - wheel.position + items.length / 2, items.length) - items.length / 2

  function choose(step) {
    wheel.target += step
    paint()
  }
  function pick(index, trigger = wheel.buttons[index]) {
    const delta = Math.round(offset(index))
    if (delta) {
      wheel.target = Math.round(wheel.position) + delta
      paint()
    } else {
      openViewer(photos, index % photos.length, trigger)
    }
  }
  for (const [i, photo] of items.entries()) {
    const button = document.createElement('button')
    button.dataset.photo = photo.id
    button.className = 'frame'
    button.setAttribute('aria-label', 'View ' + photo.title)
    button.setAttribute('aria-haspopup', 'dialog')
    const img = new Image()
    img.alt = photo.alt
    if (repeat) img.loading = 'lazy'
    // Only the ceiling fills the screen on the default scroll path.
    img.src = photo.id === 'moez-ceiling' ? imageSource(photo) : previewSource(photo)
    button.append(img)
    button.onclick = () => pick(i)
    button.onmousedown = e => {
      if (button.tabIndex === -1) e.preventDefault()
    }
    holder.append(button)
    wheel.buttons.push(button)
  }
  const stage = holder.parentNode
  stage.querySelector('.prev').onclick = () => choose(-1)
  stage.querySelector('.next').onclick = () => choose(1)
  const label = stage.querySelector('.current')
  if (label) label.onclick = () => pick(mod(Math.round(wheel.position), items.length), label)

  // Touch swipes and pointer drags coexist with the browser's vertical scrolling.
  let drag
  holder.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return
    drag = { x: e.clientX, y: e.clientY, id: e.pointerId, start: wheel.position }
  })
  holder.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return
    const dx = e.clientX - drag.x
    const dy = e.clientY - drag.y
    const distance = !repeat && e.pointerType === 'mouse' && Math.abs(dy) > Math.abs(dx) ? dy : dx
    if (Math.abs(distance) < 7 && !drag.moved) return
    holder.setPointerCapture(e.pointerId)
    drag.moved = true
    const size = Math.min(340, innerWidth * .65)
    wheel.target = drag.start - distance / size
    paint()
  })
  function endDrag(event) {
    if (drag?.id !== event.pointerId) return
    if (drag.moved) {
      const shift = wheel.target - drag.start
      wheel.target = Math.round(drag.start) + (Math.abs(shift) < .13 ? 0 : Math.sign(shift) * Math.max(1, Math.round(Math.abs(shift))))
      paint()
    }
    drag = null
  }
  holder.addEventListener('pointerup', endDrag)
  holder.addEventListener('pointercancel', endDrag)
  // Only sideways trackpad gestures control the reel directly.
  let deltaX = 0, lastWheel = 0
  holder.addEventListener('wheel', e => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || e.ctrlKey) return
    e.preventDefault()
    if (e.timeStamp - lastWheel > 170) deltaX = 0
    lastWheel = e.timeStamp
    deltaX += e.deltaX
    if (Math.abs(deltaX) > 85) {
      choose(Math.sign(deltaX))
      deltaX = 0
    }
  }, { passive: false })

  let selected
  function update(step, amount, snap = false) {
    if (!drag) wheel.target += step - wheel.lastStep
    wheel.lastStep = step
    wheel.position = snap ? Math.round(wheel.target) : mix(wheel.position, wheel.target, amount)
    if (Math.abs(wheel.position - wheel.target) < .001) wheel.position = wheel.target
    const index = mod(Math.round(wheel.position), items.length)
    if (index !== selected) {
      const focused = wheel.buttons.includes(document.activeElement)
      selected = index
      for (const [i, button] of wheel.buttons.entries()) {
        button.tabIndex = i === index ? 0 : -1
        button.setAttribute('aria-hidden', String(i !== index))
        button.toggleAttribute('data-active', i === index)
      }
      if (focused) wheel.buttons[index].focus({ preventScroll: true })
      if (label) label.textContent = items[index].title
    }
    if (!snap && wheel.position !== wheel.target) paint()
  }
  // Name the current-photo control and expose just one frame to keyboard users,
  // even when the reel is initially outside the viewport.
  update(0, 1)
  return { buttons: wheel.buttons, choose, offset, update }
}

// Keep all scroll distances in page coordinates. Measuring only on layout changes
// avoids reading transformed cards during a frame or pinning the user's input.
export function startMotion(openViewer) {
  const portfolio = $('#portfolio')
  const stage = $('.stage')
  const work = $('.work')
  const reel = $('.reel')
  const intro = $('.intro')
  const explore = intro.querySelector('.explore')
  const control = $('.deck-control')
  const bar = $('.topbar')
  const moez = $('.moez')
  const moezStage = $('.moez-stage')
  const film = $('.film')
  const head = $('.moez-head')
  const controls = $('.moez-controls')
  const about = $('.about')
  const bio = $('.bio')
  const mountain = $('.particle-photo img')
  const canvas = $('.particle-photo canvas')
  const particles = createParticles(canvas, mountain)
  const contact = $('.contact')
  const contactContent = $('.contact-content')
  let raf, geometry, lastFrame, scroll = scrollY
  let photoProgress = 0
  function schedule() {
    if (!raf) raf = requestAnimationFrame(render)
  }
  const aerial = createAerial()
  const race = createRace(openViewer, schedule)
  const rolodex = photoWheel(reel, featured, openViewer, schedule)
  const rail = photoWheel(film, moezReel, openViewer, schedule, true)
  // Lock the photographed centre of each rosette to the same point as the
  // vector aperture. The cover dimensions change as the star opens up.
  const centres = {
    'moez-ceiling': { x: 51.65, y: 48.55, base: 1.08, scale: 1.515 },
    'moez-gold': { x: 49.5, y: 39.3, base: 1.31, scale: 1.42 },
  }
  const medallions = rail.buttons.flatMap((card, i) => {
    const centre = centres[card.dataset.photo]
    if (!centre) return []
    const photo = moezReel[i % moezReel.length]
    const img = card.querySelector('img')
    img.classList.add('medallion')
    img.style.translate = `-${centre.x}% -${centre.y}%`
    return [{ img, ratio: photo.width / photo.height, base: centre.base, scale: centre.scale }]
  })
  const drawInlay = createInlay($('.inlay'))

  function measure() {
    if (portfolio.hidden) return
    race.measure()
    aerial.measure()
    const stageBox = stage.getBoundingClientRect()
    const box = $('.reel-anchor').getBoundingClientRect()
    const gallery = work.getBoundingClientRect()
    const destinations = new Map()
    for (const [index, el] of [...document.querySelectorAll('.mosaic button')].entries()) {
      const b = el.getBoundingClientRect()
      destinations.set(el.dataset.photo, {
        index, x: b.x + b.width / 2, y: b.y - gallery.top + b.height / 2,
        width: b.width, height: b.height, radius: parseFloat(getComputedStyle(el).borderRadius),
      })
    }
    const filmBox = film.getBoundingClientRect()
    const moezBox = moezStage.getBoundingClientRect()
    const aboutStart = about.getBoundingClientRect().top + scrollY
    const photoStart = canvas.getBoundingClientRect().top + scrollY
    // A direct jump to About should develop the photo if it fits next to the bio.
    const visible = stageBox.height - (photoStart - aboutStart) - bar.offsetHeight
    const travel = stageBox.height * .78
    geometry = {
      mobile: getComputedStyle($('.lead')).display === 'flex',
      width: stageBox.width, height: stageBox.height,
      origin: { x: box.x + box.width / 2, y: box.y - stageBox.y + box.height / 2, width: box.width, height: box.height },
      travel: gallery.top + scrollY,
      destinations,
      moezStart: moez.getBoundingClientRect().top + scrollY,
      moezTravel: moez.offsetHeight - moezStage.offsetHeight,
      filmY: filmBox.top - moezBox.top + filmBox.height / 2,
      side: filmBox.height,
      controlY: controls.offsetTop + controls.offsetHeight/2,
      aboutStart, photoStart,
      photoTravel: visible >= canvas.offsetHeight ? Math.min(travel, visible) : Math.max(travel, canvas.offsetHeight),
      contactStart: contact.offsetTop,
      bottom: document.documentElement.scrollHeight - innerHeight,
    }
    schedule()
  }

  function unfold(progress, amount) {
    const { width, height, mobile, origin, destinations, travel } = geometry
    const spread = ease(.49, .747, progress)
    const settle = ease(.738, 1, progress)
    const done = progress >= 1 && !motionOff.matches
    const copy = 1 - ease(.46, .64, progress)
    setFocus(intro, copy, -74)
    setFocus(control, copy, 36)
    if (reel.inert !== (copy < .35)) {
      reel.inert = control.inert = explore.inert = copy < .35
      intro.style.pointerEvents = copy < .35 ? 'none' : ''
    }
    const reveal = motionOff.matches ? 1 : ease(.8, .96, progress)
    work.style.opacity = reveal
    work.style.filter = reveal > 0 && reveal < 1 ? 'blur(' + (1 - reveal) * 8 + 'px)' : ''
    work.style.pointerEvents = progress < .89 && !motionOff.matches ? 'none' : ''
    if (motionOff.matches || done) {
      work.classList.remove('unfolding')
    } else {
      work.classList.add('unfolding')
    }
    reel.hidden = done
    if (done) return

    rolodex.update(Math.round(clamp(progress / .48) * 3), amount)
    // Fade the wheel's edge mask as the photographs leave their stack.
    const fade = 1 - spread
    reel.style.maskImage = spread === 1 ? 'none' : mobile
      ? 'linear-gradient(90deg,transparent,black '+12*fade+'%,black '+(100-12*fade)+'%,transparent)'
      : 'linear-gradient(transparent '+6*fade+'%, black '+17*fade+'%,black '+(100-20*fade)+'%,transparent '+(100-10*fade)+'%)'

    for (const [i, card] of rolodex.buttons.entries()) {
      const d = rolodex.offset(i)
      const abs = Math.abs(d)
      const first = Math.min(1, abs)
      const second = clamp(abs - 1)
      const distance = Math.sign(d) * (.67 * first + .43 * second + .23 * clamp(abs-2))
      const depth = 1 - .257 * first - .19 * second
      const defocus = ease(.06, 1, abs)
      const goal = destinations.get(card.dataset.photo)
      const order = goal?.index ?? 3
      const rank = order - 2.5
      const fanSize = Math.min(width / (mobile ? 3.45 : 5.1), height * .43)
      const x = origin.x + (mobile ? distance * origin.width * 1.06 : 0)
      const y = origin.y + (mobile ? 0 : distance * origin.height)
      const stackX = width * .5 + rank * fanSize * (mobile ? .51 : .75)
      const stackY = height * .48 + (rank * rank - 2) * fanSize * .075
      const timeline = ease(.49 + Math.abs(rank) * .017, .75, progress)
      const move = ease(.715 + order * .012, .98 + order * .004, progress)
      const cx = mix(mix(x, stackX, timeline), goal?.x ?? x, move)
      const cy = mix(mix(y, stackY, timeline), (goal?.y ?? y) + travel * (1 - progress), move)
      const w = mix(mix(origin.width,fanSize,timeline),goal?.width ?? fanSize, move)
      const h = mix(mix(origin.height,fanSize*1.25,timeline),goal?.height ?? fanSize,move)
      const scale = mix(depth, 1, timeline)
      const radius = mix(mix(origin.width*.245, fanSize*.145, timeline), goal?.radius ?? 16, move)
      const opacity = mix(1 - ease(1.32, 2.36, abs), goal ? 1 : 0, timeline)
      const blur = (7.5 * defocus + 2 * second) * (1 - timeline) + (goal ? 0 : 14 * timeline)
      const tilt = rank * 8.3 * timeline * (1-move)
      const lift = 30 * Math.sin(move * Math.PI)
      const style = card.style
      style.width = w+'px'
      style.height = h+'px'
      style.borderRadius = radius+'px'
      style.transform = 'translate3d('+(cx-w/2)+'px,'+(cy-h/2-lift)+'px,0) perspective(1200px) rotateZ('+tilt+'deg) rotateY('+(-tilt*.8)+'deg) scale('+scale+')'
      style.opacity = opacity
      style.setProperty('--fog', .215 * defocus * (1-timeline))
      style.filter = blur > .02 ? 'blur('+blur+'px) saturate(1.15)' : 'none'
      style.zIndex = timeline < .48 ? 12 - Math.round(abs * 3) : order + 1
      style.pointerEvents = abs < 1.6 && progress < .54 ? 'auto' : 'none'
      style.boxShadow = settle ? '0 15px 38px -10px rgba(21,21,48,'+(.2*(1-settle))+')' : ''
    }
  }

  function showMoez(y, amount, reduced) {
    const { moezStart, moezTravel, height, width, side, filmY, controlY } = geometry
    const entered = y - moezStart
    if (entered < -height || entered > moezTravel + height) return
    const p = reduced ? .63 : clamp(entered / moezTravel)
    const gather = ease(.108,.398,p)
    const round = ease(.12,.277,p)
    const zoom = ease(.71,.998,p)
    const enter = reduced ? 1 : ease(-height*.9, -height*.28, entered)
    const caption = enter * (1 - ease(.71,.817,p))
    const targetY = height - Math.max(44,Math.min(78,height*.087))
    const center = mix(filmY,(targetY+22)/2,gather)
    const cy = mix(center, height/2, zoom)
    // The star and lattice share a circumradius. Increase its diameter faster
    // than the photograph during the last part of the scroll.
    const diameter = Math.round(Math.min(width*.84,(targetY-48)*.78))
    const aperture = mix(side,diameter,gather)
    const through = 1 + (Math.hypot(width,height)*1.38/diameter - 1)*zoom*zoom
    const frame = aperture*through
    const radius = frame*.5
    const strokeRadius = radius*1.073
    const imageW = Math.max(mix(aperture,width,zoom), Math.min(width, frame))
    const imageH = Math.max(mix(aperture,height,zoom), Math.min(height, frame))
    for (const { img, ratio, base, scale } of medallions) {
      // Move in as the lines lock, then let the wider scene return on exit.
      const magnification = mix(base, scale, gather * (1 - .8 * zoom))
      const w = Math.max(imageW, imageH * ratio) * magnification
      img.style.width = w + 'px'
      img.style.height = w / ratio + 'px'
    }
    const focus = enter*(1-ease(.04,.226,p))
    rail.update(p >= .091 ? 1 : 0, amount, reduced)
    setFocus(head,focus,-25)
    head.inert = focus<.22
    setFocus(controls,caption,22)
    controls.inert = caption < .32
    controls.style.transform = 'translateY(' + ((targetY-controlY)*gather+(1-caption)*26) + 'px)'
    moezStage.classList.toggle('focused',p>.16)
    drawInlay(p,strokeRadius,cy,width,height,film.querySelector('[data-active] img'))
    const iris = p >= .275 ? cutout(radius,imageW,imageH,p) : ''
    for(const [i,card] of rail.buttons.entries()){
      const d = rail.offset(i)
      const abs = Math.abs(d)
      const active = card.hasAttribute('data-active')
      const appear = reduced ? 1 : ease(-height * (.67 - .065*abs), -height * .04, entered)
      const slide = Math.sign(d) * (.745 * Math.min(1,abs) + .55 * Math.max(0,abs-1))
      const tilt = (d * -12 - 40*(1-appear)) * (1-round)
      const x = width/2 + side*slide*(1-gather)
      const dy = cy + 65*(1-appear) - filmY + side/2
      const scale = mix((1-.225*Math.min(1,abs)-.17*clamp(abs-1))*(.72+.28*appear),1,gather)
      const disappear = ease(.12,.297,p)
      // When folded together, blend neighboring photographs through the same
      // aperture, leaving the shape stationary as the viewer swipes.
      const dissolve = p >= .395
      const layer = d > 0 ? 1-ease(0,1,d) : +(d > -1)
      const opacity = dissolve ? layer : appear*(1-ease(2,2.44,abs))*(active ? 1 : 1-disappear)
      const style=card.style
      style.width=imageW+'px'
      style.height=imageH+'px'
      style.opacity=opacity
      style.zIndex=dissolve ? (d > 0 ? 12 : 11) : 12-Math.round(abs*3)
      style.transform='translate3d('+(x-imageW/2)+'px,'+(dy-imageH/2)+'px,0) perspective(1100px) rotateY('+tilt+'deg) scale('+scale+')'
      const blur=dissolve ? 0 : (1-appear)*8+2.2*ease(.45,2.3,abs)+(active?0:disappear*24)
      style.borderRadius=iris ? '0' : aperture*(.24+.26*round)+'px'
      style.filter=blur > .02 ? 'blur('+blur+'px)' : ''
      style.pointerEvents=(dissolve ? active : opacity>.55)?'auto':'none'
      style.clipPath=active || (dissolve && layer>0) ? iris : ''
    }
  }

  function render(time) {
    raf = 0
    if (portfolio.hidden) return
    const y = Math.max(scrollY, 0)
    const reduced = motionOff.matches
    const amount = reduced ? 1 : 1 - Math.exp(-Math.min(46, time - (lastFrame ?? time-16)) / 106)
    lastFrame = time
    const g = geometry
    if (Math.abs(y - scroll) > 3) {
      bar.classList.toggle('away', y > scroll && y > 120 && !$('.menu').matches('[aria-expanded=true]') && !bar.matches(':focus-within'))
      scroll = y
    }
    // Native anchor scrolling can land a fraction of a pixel above the target.
    unfold(reduced ? 0 : y >= g.travel - 1 ? 1 : clamp(y/g.travel), amount)
    showMoez(y, amount, reduced)
    race.draw(y, reduced)
    aerial.draw(y, reduced)
    const aboutProgress = reduced ? 1 : ease(-.89, -.1, (y - g.aboutStart) / g.height)
    setFocus(bio, aboutProgress, 50)
    const contactEnd = Math.min(g.contactStart - .38*g.height, g.bottom - 1)
    const contactProgress = reduced ? 1 : ease(g.contactStart - .82*g.height, contactEnd, y)
    // Leave the section and footer on the page without a blurring filter.
    contactContent.style.opacity = contactProgress
    contactContent.style.translate = contactProgress === 1 ? '' : '0 ' + (1 - contactProgress) * 24 + 'px'
    // Give the grains time to settle even after a quick flick or anchor jump.
    // Reversing the scroll retraces the same path without restarting a timer.
    const target = clamp((y - g.photoStart + g.height) / g.photoTravel)
    const step = 1 - (1 - amount) ** .35
    photoProgress = reduced ? 1 : mix(photoProgress, target, step)
    if (Math.abs(photoProgress - target) < .002) photoProgress = target
    else if (!reduced) schedule()
    if (photoProgress > 0 && photoProgress < 1) particles(photoProgress, document.documentElement.classList.contains('dark'))
    const crossfade = ease(.65, .97, photoProgress)
    canvas.style.opacity = 1-crossfade
    mountain.style.opacity = crossfade
  }

  work.addEventListener('focusin', () => {
    if (!motionOff.matches && scrollY < geometry.travel - 1) {
      work.scrollIntoView({ behavior: 'instant' })
    }
  })
  moez.addEventListener('focusin', e => {
    if (e.target.matches(':focus-visible') && scrollY < geometry.moezStart - geometry.height * .28) {
      moez.scrollIntoView({ behavior: 'instant' })
    }
  })
  addEventListener('keydown', e => {
    if (portfolio.hidden || e.defaultPrevented || $('dialog[open]') || e.metaKey || e.altKey || e.ctrlKey) return
    if (!['ArrowRight','ArrowLeft'].includes(e.key)) return
    const step = e.key === 'ArrowRight' ? 1 : -1
    if (scrollY < (motionOff.matches ? geometry.height*.6 : geometry.travel*.55)) rolodex.choose(step)
    else if (scrollY > geometry.moezStart - geometry.height*.48 && scrollY < geometry.moezStart + geometry.moezTravel + geometry.height*.4) rail.choose(step)
    else return
    e.preventDefault()
  })
  addEventListener('scroll', schedule, { passive: true })
  addEventListener('resize', measure)
  motionOff.addEventListener('change', measure)
  mountain.addEventListener('load', schedule)
  document.fonts.ready.then(measure)
  measure()
  return { repaint: schedule, measure }
}
