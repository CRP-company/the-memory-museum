# Personal Photographs Directory

Place your personal photographs (`.jpg`, `.jpeg`, `.png`, `.webp`) in this folder.

Then open `src/config/photos.js` and add or update an entry with:
- `image`: `'assets/photos/your-photo-filename.jpg'`
- `title`: Title of the photograph
- `description`: Optional personal memory or story
- `date`: Optional date (e.g. `'Summer 2019'`)
- `room`: Exhibition room (`'entrance'`, `'main-hall'`, `'west-gallery'`, `'east-gallery'`, etc.)
- `wall`: Wall name (e.g. `'north'`, `'south'`, `'east'`, `'west'`, `'center-south'`, `'center-north'`)
- `frameStyle`: `'oak-gallery'`, `'dark-walnut'`, `'brushed-brass'`, `'matte-black'`, or `'frameless-float'`
- `size`: `'small'`, `'medium'`, `'large'`, or `'hero'`

Both portrait and landscape photographs are supported automatically — frames adapt to each image's exact aspect ratio.
