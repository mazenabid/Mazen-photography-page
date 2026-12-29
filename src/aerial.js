import './aerial.css'

export function createAerial() {
  const section = document.querySelector('.aerial')
  const stage = section.querySelector('.aerial-stage')
  const shots = [...stage.querySelectorAll('video')]
  const progress = stage.querySelector('.aerial-progress')
  const toggle = stage.querySelector('.aerial-toggle')
  const count = stage.querySelector('.aerial-count')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let start, travel, visible = false, paused = false
  let wanted = 0, current = 0, blend = null
  section.style.setProperty('--shots', shots.length)

  function setCount(index) {
    const number = n => String(n).padStart(2, '0')
    count.textContent = number(index + 1) + ' / ' + number(shots.length)
  }
  setCount(current)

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
    setCount(index)
    // Keep the outgoing frame opaque until the incoming picture covers it.
    shot.style.zIndex = 1
    const fade = shot.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 1600, easing: 'ease-in-out', fill: 'both',
    })
    blend = { index, fade, reversing: false }
    fade.onfinish = () => {
      const outgoing = blend.reversing ? shot : shots[current]
      outgoing.style.opacity = 0
      outgoing.pause()
      if (!blend.reversing) current = index
      shots[current].style.opacity = 1
      shot.style.zIndex = ''
      fade.cancel()
      blend = null
      update()
    }
  }

  function update() {
    if (!visible || document.hidden || reduced.matches) {
      shots.forEach(shot => shot.pause())
      return
    }
    load(wanted)
    if (paused) {
      shots.forEach(shot => shot.pause())
    } else {
      play(shots[current])
      if (blend) play(shots[blend.index])
    }
    // Retrace the same dissolve if the visitor scrolls back across the boundary.
    // Longer jumps skip intermediate clips as soon as this blend settles.
    if (blend) {
      const reversing = wanted === current
      if (reversing !== blend.reversing) {
        blend.reversing = reversing
        blend.fade.reverse()
        setCount(reversing ? current : blend.index)
      }
      return
    }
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
  // Give the first HD frame a head start when approaching from either side.
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !reduced.matches) load(wanted)
  }, { rootMargin: '600px 0px' }).observe(stage)
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    update()
  }).observe(stage)
  document.addEventListener('visibilitychange', update)
  reduced.addEventListener('change', update)
  toggle.onclick = () => setPaused(!paused)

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
