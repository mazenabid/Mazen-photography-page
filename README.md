# Mazen Photography · Inlay

Mazen’s [@mazzenph](https://www.instagram.com/mazzenph/) portfolio includes 96 photographs in ten collections and one short aerial film. The 17 photographs in Black and white also appear in their original collections. The site uses vanilla JavaScript and Vite.

## Run locally

Use Node.js 22.12 or later. From the repository root, run

```sh
npm ci
npm run dev
```

The first run generates WebP thumbnails and previews with Sharp. Later runs reuse them until the source image, photo catalog or image processing script changes.

- `npm run build` builds the static site in `dist/`. Serve this directory at the root of a website.
- `npm run preview` lets you check the production build locally.
- `npm run offline` creates a self-contained `Mazen-Inlay.html` in the parent directory of the repository. Open it directly in a browser. The offline viewer uses previews up to 1440 pixels on the long edge, with full-size copies for the award photos. Browsing the gallery needs no network access. The awards and contact links open external sites or the device’s phone app.

## Viewing the portfolio

The opening reel unfolds into Landscapes and City life. Scroll on to see the minarets of Moez Street in Cairo give way to the painted rosette in *Ceiling of Stars*. An eight-pointed star frames the rosette before the photograph fills the screen.

In **Formula 1**, diagonal strips part to reveal the car from *At the Apex*. The grandstand and wheel fill the number 55 behind it. As the car leaves the frame, the strips come together in *Trackside*. Scroll up to reverse the sequence. Select the scene to open the original photograph or choose any of the five photographs in the strip.

**From Above** combines seven five-second clips into a silent 28.6-second aerial film. At `#from-above`, each shot plays on its own in a muted forward-and-reverse loop. Scrolling across one of seven chapters triggers an 850ms dissolve. The circular control pauses or resumes the background. Choose **Play film** for the original linear edit with native controls. The online player loads the 1080p MP4 on demand. The offline copy embeds the individual loops and a 720p version of the film. Reduced motion keeps a still poster and the play button.

Under **About**, select any of the three VSCO features or *Framing Regina* to open the photograph in the viewer. The VSCO icon opens the platform. The Finding Calista medal links to the archived contest page and **Second place** opens [Mazen’s original post](https://www.instagram.com/p/B9N9UbOAKYG/?img_index=1).

Open **Collections** for the complete index or **All photos** for the full gallery. The index has its own `#collections` address and works in the offline copy. Choose a cover to see the collection’s grid, then select a photograph to open the viewer. Swipe or use the arrows to change photographs. Press Escape to close the viewer.

Use `#moez` for the street view, `#inlay` for the star, `#formula-1` for the race and `#night` for the night sky gallery. With reduced motion enabled, visitors can browse all the photographs without the extended scroll sequences.

## Updating the portfolio

- Add JPEGs or WebP files to `public/images/`. In `src/photos.js`, use the filename without its extension as the ID. Set `format` to `webp` for WebP sources. Include the original width and height, title and alt text. Add each ID to its collection.
- Choose the opening sequence with `featured`. Include all six photographs from `covers` so each can animate into its collection thumbnail. Update the preload in `index.html` if the opening image changes.
- Set the street and ceiling photographs first and second in `moezReel`. The focal points in `src/motion.js` position each ceiling’s rosette. The two rotated squares, surrounding lattice and photo mask share dimensions in `src/inlay.js`.
- Choose the index covers in `src/collections.js`. The VSCO cover uses all three photographs in collection order. The same order appears under Awards & achievements.
- The car outline in `src/apex.js` follows the original crop of `at-the-apex.jpg`. The scroll timing, number and moving panels are in `src/race.js`. The browser draws these layers on a canvas and leaves the photographs unchanged.
- Edit the biography, awards and contact links in `index.html`. Both Instagram links use `@mazzenph`.
- The three VSCO features and *Framing Regina* use lightly sharpened, lossless WebP copies at their original dimensions. The online viewer loads the full source file for other photographs. The grid uses thumbnails up to 540 pixels on the long edge. The scroll sequence uses previews, except for *Ceiling of Stars* and *At the Apex*, which use full JPEGs.
- Local font files come from Fontsource. Their licenses are in `public/licenses/`.

The [Queen City Ex](https://www.behance.net/gallery/126152709/Queen-City-Ex) and [Regina portraits](https://www.behance.net/gallery/129458665/REGINA-PHOTOSHOOT-Sazzad-Tasin) sets retain the original Behance WebP exports. *Café Night* is from the Arab Night archive. *A Break in the Clouds* uses the larger [Alberta](https://www.behance.net/gallery/129405065/A-L-B-E-R-T-A) export.

All photography is by Mazen. The gallery combines his supplied JPEGs with selections from [Alberta in black and white](https://www.instagram.com/p/CriL4klOunG/) and [Sun Glitter](https://www.instagram.com/reel/DbAYJyTtImq/).
