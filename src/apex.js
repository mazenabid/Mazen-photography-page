// Coordinates in At the Apex (1702 × 2560). The outline includes the gaps
// below the halo and the rear wing. Only the browser animation uses this mask.
const silhouette = `
 M230 464 Q222 452 240 384 Q239 369 279 363 L291 441 L305 446 L316 438
 Q307 420 305 381 Q306 305 337 293 L389 280 L387 270 Q441 276 447 330
 L501 327 L551 281 L563 276 L563 269 L544 269 L540 253 L575 247 L582 277
 L660 259 L670 228 Q636 224 671 199 L767 181 L758 168 L777 149 L783 134
 L757 131 L757 123 L831 116 L826 130 L810 133 L803 149 L828 149 L878 162
 L910 164 L923 145 L950 132 L1182 108 L1209 121 L1210 140 L1230 141 L1216 177
 Q1282 178 1295 267 Q1307 354 1259 371 L1179 376 Q1156 375 1146 365
 L1038 395 L847 441 L755 453 L715 435 L487 449 L451 454 L429 475 L353 483
 L326 466 L244 470 Z
 M1018 186 Q1091 183 1164 149 L1155 188 Q1126 190 1116 236 L1091 244
 Q1097 206 1035 232 L1021 227 Z
 M694 227 Q705 211 725 212 L707 240 L689 245 Z`

function layer(w, h) {
  const surface = document.createElement('canvas')
  surface.width = w
  surface.height = h
  return surface.getContext('2d')
}

// Lay the clear stretch of asphalt just to the left of the car along the
// two photographed edges of the bend. This runs once, never on scroll.
function emptyTrack(source) {
  const plate = layer(1702, 2560)
  plate.drawImage(source, 0, 0)
  const verge = x => 1157 - .144 * x
  const kerb = x => 1235 - .279 * (x - 600) + .000075 * (x - 600) ** 2
  const clamp = n => Math.max(0, Math.min(1, n))
  // Sample at subpixel heights so the white line stays continuous at high zoom.
  const patch = plate.getImageData(500, 900, 700, 400)
  const pixels = patch.data
  const stride = patch.width * 4
  for (let x = 592; x < 1182; x++) {
    const sample = 516 + Math.abs((x - 516) % 152 - 76)
    const a = verge(x), b = kerb(x)
    const ratio = (kerb(sample) - verge(sample)) / (b - a)
    const start = a - 39 * clamp((x - 786) / 55)
    const end = b - 4 + 19 * clamp((x - 695) / 100)
    for (let y = Math.ceil(start); y < end; y++) {
      const weight = clamp(Math.min((x - 592) / 17, (1182 - x) / 30,
        (y - start) / 6, (end - y) / 7))
      const sy = verge(sample) + (y - a) * ratio - 900
      const fraction = sy - Math.floor(sy)
      const src = Math.floor(sy) * stride + (sample - 500) * 4
      const dest = (y - 900) * stride + (x - 500) * 4
      for (let i = 0; i < 3; i++) {
        const tone = pixels[src+i] * (1-fraction) + pixels[src+i+stride] * fraction
        pixels[dest+i] += (tone - pixels[dest+i]) * weight
      }
    }
  }
  plate.putImageData(patch, 500, 900)
  return plate.canvas
}

export function prepareApex(image) {
  const original = layer(1702, 2560)
  original.drawImage(image, 0, 0, 1702, 2560)
  const track = emptyTrack(original.canvas)
  const car = layer(565, 226)
  car.save()
  car.translate(-97, -37)
  car.scale(.5, .5)
  car.clip(new Path2D(silhouette), 'evenodd')
  car.drawImage(original.canvas, -1006, -1874, 3404, 5120)
  car.restore()

  // Keep the marshal's barrier in front of the car as it enters the turn.
  const fence = layer(502, 490)
  fence.translate(-1200, -800)
  fence.clip(new Path2D('M1212 1290 L1212 1097 L1268 1088 L1253 1031 L1215 996 L1221 989 L1249 999 L1234 800 H1702 V1290 Z'))
  fence.drawImage(original.canvas, 0, 0)

  // A downsample along the track tangent models a panning shutter.
  const streak = layer(60, 1090)
  streak.setTransform(60 / 1702, .072, 0, .4, 0, 0)
  streak.drawImage(track, 0, 0)

  return function render(ctx, progress) {
    const { width, height } = ctx.canvas
    const p = progress
    // Follow the subject through the middle of the turn. The camera lags
    // as it accelerates away. All poses are a pure function of scroll.
    const t = (p - .32) / .48
    const lens = Math.max(width / 1470, height / 1880) * (1 + .17 * p + .22 * p ** 3)
    const cx = 876 - 132 * t
    const cy = 1094 + 46 * t
    const dx = -(width / lens) * (.32 * t + .36 * t ** 3) - 330 * t ** 5
    const distance = 876 - (cx + dx)
    const size = 1 + distance * .00049
    const bend = .171 * distance + .000068 * distance ** 2
    const speed = Math.min(1, .14 + 1.52 * t * t)
    ctx.save()
    ctx.translate(width / 2, height * .525)
    ctx.scale(lens, lens)
    ctx.translate(-cx, -cy)
    ctx.drawImage(track, 0, 0)
    ctx.save()
    ctx.globalAlpha = .16 + .65 * speed
    ctx.transform(1702 / 60, -.18 * 1702 / 60, 0, 2.5, 0, 0)
    ctx.drawImage(streak.canvas, 0, 0)
    ctx.restore()

    ctx.save()
    ctx.translate(cx + dx, 1094 + bend)
    ctx.rotate(-distance * .000115)
    ctx.scale(size, size)
    // The cast shadow tracks the tire contact patches, below the body.
    ctx.save()
    ctx.rotate(-.144)
    ctx.scale(1, .065)
    const shade = ctx.createRadialGradient(0, 880, 0, 0, 880, 280)
    shade.addColorStop(0, '#110e0cff')
    shade.addColorStop(.68, '#110f0bc4')
    shade.addColorStop(1, '#100d0900')
    ctx.fillStyle = shade
    ctx.fillRect(-280, 625, 560, 560)
    ctx.restore()
    // Short exposure trail in the direction of travel, sharp at the apex.
    for (let i = 5; i > 0; i--) {
      const offset = i * 6 * speed ** 3
      ctx.globalAlpha = speed * (6 - i) * .041
      ctx.drawImage(car.canvas, -276 + offset, -120 - offset * .18)
    }
    ctx.globalAlpha = 1
    ctx.drawImage(car.canvas, -276, -120)
    ctx.restore()
    ctx.drawImage(fence.canvas, 1200, 800)
    ctx.restore()
  }
}
