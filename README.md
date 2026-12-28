# Mazen Photography · Inlay

Mazen’s [@mazzenph](https://www.instagram.com/mazzenph/) portfolio includes 74 photographs in seven collections. The 16 photographs in Black and white also appear in their original collections. The site uses vanilla JavaScript and Vite.

## Run locally

Use Node.js 22.12 or later. From the repository root, run

```sh
npm ci
npm run dev
```

The first run generates WebP thumbnails and previews with Sharp. Later runs reuse them until the source JPEG or the image processing script changes.

- `npm run build` builds the static site in `dist/`. Serve this directory at the root of a website.
- `npm run preview` lets you check the production build locally.
- `npm run offline` creates a self-contained `Mazen-Inlay.html` in the parent directory of the repository. Open it directly in a browser. The offline viewer uses previews up to 1440 pixels on the long edge. The gallery needs no network access. Contact links open Instagram and the device’s phone app.

## Viewing the portfolio

The opening reel unfolds into Landscapes and City life. Scroll on to see the minarets of Moez Street in Cairo give way to the painted rosette in *Ceiling of Stars*. An eight-pointed star frames the rosette before the photograph fills the screen.

Continue to **Formula 1** to follow the red car from *At the Apex* around the bend and into *Trackside*. Scroll up to reverse the pass. Select the scene to view the original photograph or choose any of the five photographs in the strip.

Open **Collections** for the complete index or **All photos** for the full gallery. The index has its own `#collections` address and works in the offline copy. Choose a cover to see the collection’s grid, then select a photograph to open the viewer. Swipe or use the arrows to change photographs. Press Escape to close the viewer.

Use `#moez` for the street view, `#inlay` for the star, `#formula-1` for the race and `#night` for the night sky gallery. With reduced motion enabled, visitors can browse all the photographs without the extended scroll sequences.

## Updating the portfolio

- Add JPEGs to `public/images/`. In `src/photos.js`, use the filename without its extension as the ID. Include the original width and height, title and alt text. Add each ID to its collection.
- Choose the opening sequence with `featured`. Include all six photographs from `covers` so each can animate into its collection thumbnail. Update the preload in `index.html` if the opening image changes.
- Set the street and ceiling photographs first and second in `moezReel`. The focal points in `src/motion.js` position each ceiling’s rosette. The two rotated squares, surrounding lattice and photo mask share dimensions in `src/inlay.js`.
- Choose the index covers in `src/collections.js`. Use one photograph from each collection.
- The circuit, car and barrier in `src/apex.js` use coordinates from `at-the-apex.jpg`. Preserve that crop when replacing the image, or update the outlines. The canvas draws these layers in memory and leaves the JPEG unchanged.
- Edit the biography, awards and contact links in `index.html`. Both Instagram links use `@mazzenph`.
- The online viewer loads the full JPEG on demand. The grid uses thumbnails up to 540 pixels on the long edge. The scroll sequence uses previews, except for *Ceiling of Stars* and *At the Apex*, which use full JPEGs.
- Local font files come from Fontsource. Their licenses are in `public/licenses/`.

All photography is by Mazen. The gallery combines his supplied JPEGs with selections from [Alberta in black and white](https://www.instagram.com/p/CriL4klOunG/) and [Sun Glitter](https://www.instagram.com/reel/DbAYJyTtImq/).
