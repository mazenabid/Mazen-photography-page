# Mazen Photography · Inlay

Mazen’s [@mazzenph](https://www.instagram.com/mazzenph/) portfolio includes 74 photographs across Moez Street, Landscapes, Night sky, City life, Formula 1 and Events. The site uses vanilla JavaScript and Vite.

## Run locally

Use Node.js 22.12 or later. From the repository root, run

```sh
npm ci
npm run dev
```

The first run generates WebP thumbnails and previews with Sharp. Later runs reuse them until the source JPEG or the image processing script changes.

- `npm run build` builds the static site in `dist/`. Serve this directory at the root of a website.
- `npm run preview` lets you check the production build locally.
- `npm run offline` creates a self-contained `Mazen-Inlay.html` in the parent directory of the repository. Open it directly in a browser. The offline viewer uses previews up to 1440 pixels on the long edge. Only the Instagram links need an internet connection.

## Viewing the portfolio

The opening reel unfolds into Landscapes and City life. Scroll on to see the minarets of Moez Street in Cairo give way to the painted rosette in *Ceiling of Stars*. An eight-pointed star frames the rosette before the photograph fills the screen.

Choose **Moez Street** in the navigation to jump straight to the star. Swipe, drag or use the arrows to change photographs. Select the central photograph to see the entire frame. Use the grid button to browse the collection, **All photos** to see the whole gallery or **Night sky** to open that collection. Press Escape to close the viewer.

Use `#moez` for the street view, `#inlay` for the star and `#night` for the night sky gallery. The site respects the device’s reduced motion setting and keeps all five Moez Street photographs accessible without the extended scroll sequence.

## Updating the portfolio

- Add JPEGs to `public/images/`. In `src/photos.js`, use the filename without its extension as the ID. Include the original width and height, title and alt text. Add each ID to its collection.
- Choose the opening sequence with `featured`. Include all six photographs from `covers` so each can animate into its collection thumbnail. Update the preload in `index.html` if the opening image changes.
- Set the street and ceiling photographs first and second in `moezReel`. The focal points in `src/motion.js` position each ceiling’s rosette. The two rotated squares, surrounding lattice and photo mask share dimensions in `src/inlay.js`.
- Edit the biography, location and contact links in `index.html`. Both Instagram links use `@mazzenph`.
- The online viewer loads the full JPEG on demand. The grid uses thumbnails up to 540 pixels on the long edge. The scroll sequence uses previews, except for the ceiling photograph that expands to fill the screen.
- Local font files come from Fontsource. Their licenses are in `public/licenses/`.

All photography is by Mazen. The gallery combines his supplied JPEGs with selections from [Alberta in black and white](https://www.instagram.com/p/CriL4klOunG/) and [Sun Glitter](https://www.instagram.com/reel/DbAYJyTtImq/).
