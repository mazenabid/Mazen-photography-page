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

// Draw the original pixels over the paper edge wherever the car breaks
// out of its frame. The plate and silhouette always share a transform.
const mask = new Path2D(silhouette)
export function drawCutout(ctx, photo, x, y, width, edge) {
  const scale = width / 1702
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale / 2, scale / 2)
  ctx.translate(1006, 1874)
  if (edge) {
    ctx.globalCompositeOperation = 'destination-out'
    ctx.lineWidth = 4 * edge / scale
    ctx.lineJoin = 'round'
    ctx.stroke(mask)
    ctx.globalCompositeOperation = 'source-over'
  }
  ctx.clip(mask, 'evenodd')
  ctx.drawImage(photo, -1006, -1874, 3404, 5120)
  ctx.restore()
}
