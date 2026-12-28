# Mazzen Photography · Inlay

A photography portfolio for [@mazzenph](https://www.instagram.com/mazzenph/) built with vanilla JavaScript and Vite. The gallery includes 15 photographs and an interactive night sky collection framed by an eight-pointed star.

## Night sky

Choose **Night sky** to go straight to the eight-pointed star. Swipe or use the arrows to change photographs. Scroll up to see the gallery, then down to see the lines interlace and the central photograph expand. On a served copy, add `#night` to the URL to start at the carousel or `#inlay` to start at the star.

The Islamic geometric pattern and the small mark in the header are drawn as vectors. The central figure uses two equal squares rotated 45 degrees apart. The surrounding lattice and photograph opening share the same measurements. The soft colour behind the pattern comes from the current photograph. `src/inlay.js` draws the pattern and `src/motion.js` connects it to scrolling, the gallery and the motion preference.

## Run locally

Use Node.js 22.12 or later. Run these commands from the repository root.

```sh
npm ci
npm run dev
```

Use `npm run build` to generate the static site in `dist/` and `npm run preview` to check the result. Serve the contents of `dist/` at the root of a website.

For an offline copy, run `npm run offline` and open `Mazzen-Inlay.html` in the parent directory of the repository. Only the Instagram links need an internet connection.

## Viewing the portfolio

Scroll down to unfold the opening reel into two collections. The night sky carousel follows the collections. Drag or swipe a reel, use its arrows, or press the left and right arrow keys. Select the central photograph to open the full frame. Use the grid icon in the viewer or **All photos** in the navigation to browse by category. Press Escape to close the viewer.

The site follows the device’s reduced motion setting. With reduced motion enabled, visitors can use the same controls and view all photographs without the extended scroll transitions.

## Photography

The gallery uses local copies of 15 images from @mazzenph, including the cover frame of the Sun Glitter reel. The animated previews crop the photographs to fill their frames. The full-screen viewer shows the entire image at its original aspect ratio.

- Put new JPEGs in `public/images/` and add their details in `src/photos.js`. Each ID matches the file name without its extension. Enter the actual image dimensions, a short title and a descriptive alt text.
- Choose the opening sequence with the `featured` list. Include all six photographs from `covers` so each one can animate into its collection thumbnail. If the first image changes, update the matching preload in `index.html`.
- Edit the biography, location and contact links in `index.html`. The Instagram buttons currently link to @mazzenph.
- Local font files come from Fontsource. Their licenses are in `public/licenses/`.

## Image sources

- [Alberta in black and white](https://www.instagram.com/p/CriL4klOunG/)
- [Northern lights and the Milky Way](https://www.instagram.com/p/DeGwUpgFYKP/)
- [Regina car meet](https://www.instagram.com/p/C9MMWfButyz/)
- [Sun Glitter](https://www.instagram.com/reel/DbAYJyTtImq/)
