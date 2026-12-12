# The Memory Museum

An interactive 3D virtual photography museum built with **Three.js** and **Vite**. Walk freely through modern architectural exhibition halls, explore connected wings, and inspect framed personal photographs up close.

---

## Running Locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`).

### Production Build & Deployment

```bash
npm run build
```

The static build in `dist/` (including `dist/assets/`) can be deployed directly to Netlify, Vercel, Cloudflare Pages, GitHub Pages, or any static web server. You can preview the production bundle locally with:

```bash
npm run preview
```

---

## Adding Your Personal Photographs

Adding a photograph takes two steps:

1. **Place your image file** (`.jpg`, `.jpeg`, `.png`, or `.webp`) inside `assets/photos/`.
2. **Add an entry** to the `PHOTOS` array in `src/config/photos.js`:

```js
{
  id: 'trip-2019',
  image: 'assets/photos/trip-2019.jpg',
  title: 'Summer Afternoon',
  description: 'A personal note or story shown in the gallery viewer.',
  date: 'July 2019',
  room: 'main-hall',
  wall: 'north',
  frameStyle: 'oak-gallery',
  size: 'large',
}
```

### Configuration Options

- **Orientation & Aspect Ratio**: Both portrait and landscape (as well as square) photographs are detected automatically from each image's natural dimensions — frames, archival mats, and museum glass scale without cropping or distortion.
- **Automatic Spacing**: Multiple photographs assigned to the same `room` and `wall` automatically space themselves evenly across unobstructed wall segments (avoiding doorways). You can optionally add `offset: 1.2` (in meters) or `elevation: 1.65` to fine-tune placement.
- **`room` options**: `'entrance'`, `'main-hall'`, `'west-gallery'`, `'east-gallery'`
- **`wall` options**: `'north'`, `'south'`, `'east'`, `'west'`, `'center-south'`, `'center-north'`, or split doorway piers (`'west-north'`, `'west-south'`, `'east-north'`, `'east-south'`, `'south-west'`, `'south-east'`)
- **`frameStyle` options**: `'oak-gallery'`, `'dark-walnut'`, `'brushed-brass'`, `'matte-black'`, `'frameless-float'`
- **`size` options**: `'small'`, `'medium'`, `'large'`, `'hero'`

---

## Adding More Exhibition Rooms

The museum architecture is defined declaratively in `src/config/museumLayout.js`. To expand the museum with additional wings, add a new room entry and connecting corridor to `MUSEUM_ROOMS` (plus a doorway opening on the connecting wall and a floor transition slab in `THRESHOLD_SLABS`).

---

## Procedural Gallery Greenery

The museum includes lightweight, geometry-based fiddle-leaf figs, monsteras, and snake plants in reusable ceramic-style pots. Their surveyed positions are maintained in `src/museum/GreenerySystem.js`; all planters remain floor-standing and use the existing collision system. Seating is kept clear.

---

## Audio Customization

By default, The Memory Museum synthesizes a royalty-free Web Audio ambient soundscape, natural acoustic room tone, floor-aware footsteps (oak vs. limestone), and subtle interaction chimes.

To use your own audio tracks instead:
1. Place `.mp3`, `.ogg`, or `.wav` files in `assets/audio/`.
2. Set their paths inside `src/config/audio.js`:
   ```js
   customFiles: {
     ambientMusic: 'assets/audio/ambient-music.mp3',
     roomAmbience: 'assets/audio/room-ambience.mp3',
   }
   ```

Volume and mute state can be adjusted anytime via `M` or the pause menu (`ESC`).

---

## Controls

- **W A S D / Arrow Keys**: Walk (`Shift` for brisk walk)
- **Mouse**: Look around (pointer lock engages on entry; click-and-drag also rotates view when unlocked)
- **E / Left Click**: Open focused photograph in the gallery viewer
- **Arrow Left / Right**: Step between photographs inside the viewer
- **M**: Mute / Unmute audio
- **ESC**: Exit pointer lock / pause menu (or close the photograph viewer)
