import './aerial.css'

export function createAerial() {
  const section = document.querySelector('.aerial')
  const stage = section.querySelector('.aerial-stage')
  const shots = [...stage.querySelectorAll('video')]
  const progress = stage.querySelector('.aerial-progress')
  const toggle = stage.querySelector('.aerial-toggle')
  const cinema = document.querySelector('.cinema')
  const player = cinema.querySelector('video')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let start, travel, visible = false, paused = false
  let wanted = 0, current = 0, incoming = null

  function load(index) {
    const shot = shots[index]
    if (!shot || shot.hasAttribute('src')) return
    shot.muted = true
    shot.src = shot.dataset.src
    shot.preload = 'auto'
  }

  function setPaused(value) {
    paused = value
    toggle.setAttribute('aria-label', value ? 'Resume background video' : 'Pause background video')
    toggle.classList.toggle('paused', value)
    update()
  }

  function play(shot) {
    if (!shot.hasAttribute('src') || !shot.paused || shot.error) return
    shot.play().catch(error => {
      if (error.name === 'NotAllowedError') setPaused(true)
    })
  }

  function show(index) {
    const shot = shots[index]
    incoming = index
    // Keep the outgoing frame opaque until the incoming picture covers it.
    shot.style.zIndex = 1
    shot.style.opacity = 1
    const fade = shot.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 850, easing: 'cubic-bezier(.37,0,.23,1)',
    })
    fade.onfinish = () => {
      shots[current].style.opacity = 0
      shots[current].pause()
      shot.style.zIndex = ''
      current = index
      incoming = null
      update()
    }
  }

  function update() {
    if (!visible || document.hidden || reduced.matches || cinema.open) {
      shots.forEach(shot => shot.pause())
      return
    }
    load(wanted)
    if (paused) {
      shots.forEach(shot => shot.pause())
    } else {
      play(shots[current])
      if (incoming !== null) play(shots[incoming])
    }
    // A fast flick can cross several chapters. Dissolve straight to the latest
    // request once the previous blend is complete and a frame is available.
    if (incoming !== null) return
    if (wanted !== current) {
      const next = shots[wanted]
      if (next.readyState < 2) return
      if (!paused) play(next)
      show(wanted)
    } else {
      load(current - 1)
      load(current + 1)
    }
  }

  shots.forEach(shot => shot.addEventListener('loadeddata', update))
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    update()
  }).observe(stage)
  document.addEventListener('visibilitychange', update)
  reduced.addEventListener('change', update)
  toggle.onclick = () => setPaused(!paused)

  stage.querySelector('.pill').onclick = () => {
    cinema.showModal()
    update()
    if (!player.src) player.src = player.dataset.src
    player.currentTime = 0
    player.play().catch(() => { /* Native controls remain available. */ })
  }
  cinema.querySelector('button').onclick = () => cinema.close()
  cinema.onclick = event => { if (event.target === cinema) cinema.close() }
  cinema.onclose = () => {
    player.pause()
    update()
  }

  return {
    measure() {
      start = section.getBoundingClientRect().top + scrollY
      travel = section.offsetHeight - stage.offsetHeight
    },
    draw(y, motionOff) {
      if (motionOff || !travel) return
      const position = Math.min(1, Math.max(0, (y - start) / travel))
      progress.style.setProperty('--played', position)
      const chapter = Math.min(shots.length - 1, Math.floor(position * shots.length))
      if (chapter !== wanted) {
        wanted = chapter
        update()
      }
    },
  }
}
