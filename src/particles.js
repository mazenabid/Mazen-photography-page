// Sample the same centered, cover-sized crop as the photograph behind the canvas.
function samplePhoto(img, width, height, dark) {
  const buffer = document.createElement('canvas')
  buffer.width = width
  buffer.height = height
  const ctx = buffer.getContext('2d', { willReadFrequently: true })
  const scale = Math.max(width / img.naturalWidth, height / img.naturalHeight)
  const w = img.naturalWidth * scale
  const h = img.naturalHeight * scale
  ctx.drawImage(img, (width - w) / 2, (height - h) / 2, w, h)
  const pixels = ctx.getImageData(0, 0, width, height).data

  // Seeded scattering keeps every point on its own reversible path while scrolling.
  let seed = 7459
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0
    return 0.5 + seed / 4294967296
  }
  const points = new Float32Array(width * height * 4)
  let length = 0
  for (let y = 0; y < height; y++) {
    const v = y / height - 0.5
    for (let x = 0; x < width; x++) {
      const u = x / width - 0.5
      const tone = pixels[4 * (y * width + x)] / 255
      const ink = Math.max(0, (dark ? tone : 1 - tone) - 0.12)
      const edge = Math.min(1, (0.25 - u * u) * (0.25 - v * v) * 34)
      if (random() >= ink * ink * 1.35 * edge) continue
      points[length++] = x
      points[length++] = y
      points[length++] = (random() - random()) * width
      points[length++] = (random() - random()) * height
    }
  }
  return points.slice(0, length)
}

export function createParticles(canvas, img) {
  const ctx = canvas.getContext('2d')
  let frame, points, lastProgress, lastDark, pending
  function draw(progress, dark) {
    if (!ctx) return
    if (!img.complete) {
      if (!pending) img.addEventListener('load', () => draw(...pending), { once: true })
      pending = [progress, dark]
      return
    }
    if (!img.naturalWidth) return
    const p = Math.max(0, Math.min(1, progress / 0.93))
    const scale = Math.min(1.3, window.devicePixelRatio, 560 / canvas.clientWidth)
    const w = Math.round(canvas.clientWidth * scale)
    const h = Math.round(canvas.clientHeight * scale)
    if (!w || !h) return

    if (!frame || w !== canvas.width || h !== canvas.height || dark !== lastDark) {
      canvas.width = w
      canvas.height = h
      frame = ctx.createImageData(w, h)
      if (dark) frame.data.fill(255)
      points = samplePhoto(img, w, h, dark)
      lastDark = dark
    } else if (lastProgress === p) return
    lastProgress = p

    // Accumulate four neighboring alpha values per grain for subpixel drift.
    const data = frame.data
    for (let i = 3; i < data.length; i += 4) data[i] = 0
    const spread = (1 - p) ** 1.72
    const curl = p * spread
    const opacity = 68 + 280 * p
    const fade = 7 / Math.min(w, h)
    for (let i = 0; i < points.length; i += 4) {
      const dx = points[i + 2]
      const dy = points[i + 3]
      const x = points[i] + dx * spread - dy * curl
      const y = points[i + 1] + dy * spread + dx * curl
      if (x < 0 || y < 0 || x >= w - 1 || y >= h - 1) continue
      const left = Math.floor(x)
      const top = Math.floor(y)
      const pixel = 4 * (top * w + left) + 3
      const fx = x - left
      const fy = y - top
      const strength = opacity * Math.min(1, fade * Math.min(x, y, w - x, h - y))
      data[pixel] += strength * (1 - fx) * (1 - fy)
      data[pixel + 4] += strength * fx * (1 - fy)
      data[pixel + 4 * w] += strength * (1 - fx) * fy
      data[pixel + 4 * w + 4] += strength * fx * fy
    }
    ctx.putImageData(frame, 0, 0)
  }
  return draw
}
