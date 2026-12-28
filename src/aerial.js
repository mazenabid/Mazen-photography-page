import './aerial.css'

export function createAerial() {
  const section = document.querySelector('.aerial')
  const stage = section.querySelector('.aerial-stage')
  const reel = stage.querySelector('video')
  const progress = stage.querySelector('.aerial-progress')
  const cinema = document.querySelector('.cinema')
  const player = cinema.querySelector('video')
  let start, travel, height, target = 0, requested = false

  // Coalesce scroll events while a frame is decoding, then seek the latest position.
  function seek() {
    if (reel.seeking || !Number.isFinite(reel.duration)) return
    const time = target * Math.max(0, reel.duration - 1 / 15)
    if (Math.abs(time - reel.currentTime) > 1 / 30) reel.currentTime = time
  }
  reel.addEventListener('loadedmetadata', seek)
  reel.addEventListener('seeked', seek)

  stage.querySelector('button').onclick = () => {
    cinema.showModal()
    // The portable export reuses the embedded film to keep its file size down.
    if (!player.src) player.src = reel.src.startsWith('data:') ? reel.src : '/films/from-above.mp4'
    player.currentTime = 0
    player.play().catch(() => { /* Native controls remain available. */ })
  }
  cinema.querySelector('button').onclick = () => cinema.close()
  cinema.onclick = event => { if (event.target === cinema) cinema.close() }
  cinema.onclose = () => player.pause()

  return {
    measure() {
      start = section.getBoundingClientRect().top + scrollY
      height = stage.offsetHeight
      travel = section.offsetHeight - height
    },
    draw(y, reduced) {
      if (reduced || !travel || y < start - 1.6 * height || y > start + travel + height) return
      target = Math.min(1, Math.max(0, (y - start) / travel))
      if (!requested) {
        requested = true
        reel.preload = 'auto'
        reel.load()
      }
      progress.style.setProperty('--played', target)
      seek()
    },
  }
}
