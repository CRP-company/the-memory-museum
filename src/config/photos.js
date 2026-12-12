/**
 * ============================================================================
 *  THE MEMORY MUSEUM — PHOTOGRAPH CONFIGURATION
 * ============================================================================
 *
 * Adding a new photograph is simple:
 *  1. Drop your image file (.jpg, .png, .webp) into `assets/photos/`
 *  2. Add an object to the `PHOTOS` array below.
 *
 * Supported fields:
 *  - id          (string)  Unique identifier
 *  - image       (string)  Path relative to project root, e.g. 'assets/photos/trip.jpg'
 *  - title       (string)  Display title shown on wall plaque and in viewer
 *  - description (string)  Optional memory, story, or caption
 *  - date        (string)  Optional date or place label
 *  - room        (string)  'entrance' | 'main-hall' | 'west-gallery' | 'east-gallery'
 *  - wall        (string)  'north' | 'south' | 'east' | 'west' | 'center-south' | 'center-north'
 *                          (or 'west-north', 'west-south', 'east-north', 'east-south',
 *                           'south-west', 'south-east' for split walls with doorways)
 *  - frameStyle  (string)  'oak-gallery' | 'dark-walnut' | 'brushed-brass' | 'matte-black' | 'frameless-float'
 *  - size        (string)  'small' | 'medium' | 'large' | 'hero'
 *                          (aspect ratio is detected automatically from your image!)
 *  - offset      (number)  Optional horizontal shift in meters along the wall
 */

export const PHOTOS = [
  // ── ENTRANCE FOYER ────────────────────────────────────────────────────────
  {
    id: 'entrance-study-west',
    image: 'assets/photos/photo1.png',
    title: 'משחקים שש בש בבית של גלי',
    description:
      '',
    date: '',
    room: 'entrance',
    wall: 'west',
    frameStyle: 'oak-gallery',
    size: 'medium',
  },
  {
    id: 'entrance-study-east',
    image: 'assets/photos/photo2.png',
    title: 'ארוחת צהריים באנה כינרת',
    description:
      '',
    date: 'סוכות 2024',
    room: 'entrance',
    wall: 'east',
    frameStyle: 'oak-gallery',
    size: 'medium',
  },

  // ── MAIN EXHIBITION HALL — CENTRAL PARTITION ──────────────────────────────
  {
    id: 'main-center-hero',
    image: 'assets/photos/photo5.png',
    title: 'סתם דיבורים וצחוקים',
    description:
      '',
    date: 'ראש השנה 2026',
    room: 'main-hall',
    wall: 'center-south',
    frameStyle: 'brushed-brass',
    size: 'hero',
  },
  {
    id: 'main-center-reverse',
    image: 'assets/photos/photo4.png',
    title: 'Sample Square — Still Water',
    description:
      'Placeholder square-format photograph mounted on the north face of the central partition.',
    date: 'Placeholder Study',
    room: 'main-hall',
    wall: 'center-north',
    frameStyle: 'matte-black',
    size: 'large',
  },

  // ── MAIN EXHIBITION HALL — NORTH PANORAMA WALL ────────────────────────────
  {
    id: 'main-north-1',
    image: 'assets/photos/photo3.png',
    title: 'יום הולדת לסבתא',
    description:
      '',
    date: '14 november, 2026',
    room: 'main-hall',
    wall: 'north',
    frameStyle: 'dark-walnut',
    size: 'large',
  },
  {
    id: 'main-north-2',
    image: 'assets/photos/photo6.png',
    title: 'יום הולדת של איתי',
    description:
      '',
    date: '11 april, 2026',
    room: 'main-hall',
    wall: 'north',
    frameStyle: 'oak-gallery',
    size: 'hero',
  },
  {
    id: 'main-north-3',
    image: 'assets/photos/study-11-silver.png',
    title: 'Sample Study V — Silver Mist',
    description:
      'Placeholder monochrome portrait study balancing the north exhibition wall.',
    date: 'Placeholder Study',
    room: 'main-hall',
    wall: 'north',
    frameStyle: 'dark-walnut',
    size: 'large',
  },

  // ── MAIN EXHIBITION HALL — SIDE WALLS ─────────────────────────────────────
  {
    id: 'main-west-north',
    image: 'assets/photos/study-05-dunes.png',
    title: 'Sample Study VI — Warm Dunes',
    description: 'Placeholder landscape photograph along the west wall of the Main Exhibition Hall.',
    date: 'Placeholder Study',
    room: 'main-hall',
    wall: 'west-north',
    frameStyle: 'oak-gallery',
    size: 'large',
  },
  {
    id: 'main-east-north',
    image: 'assets/photos/study-10-amber.png',
    title: 'Sample Study VII — Amber Tide',
    description: 'Placeholder landscape photograph along the east wall of the Main Exhibition Hall.',
    date: 'Placeholder Study',
    room: 'main-hall',
    wall: 'east-north',
    frameStyle: 'brushed-brass',
    size: 'large',
  },

  // ── WEST GALLERY ──────────────────────────────────────────────────────────
  {
    id: 'west-gallery-west',
    image: 'assets/photos/study-08-ridge.png',
    title: 'Sample Study VIII — Distant Ridge',
    description:
      'Placeholder photograph inside the West Gallery, reached through the West Gallery Passage.',
    date: 'Placeholder Study',
    room: 'west-gallery',
    wall: 'west',
    frameStyle: 'matte-black',
    size: 'hero',
  },
  {
    id: 'west-gallery-north',
    image: 'assets/photos/study-09-fern.png',
    title: 'Sample Study IX — Shadow Leaf',
    description: 'Placeholder portrait photograph mounted in the West Gallery.',
    date: 'Placeholder Study',
    room: 'west-gallery',
    wall: 'north',
    frameStyle: 'dark-walnut',
    size: 'large',
  },

  // ── EAST GALLERY ──────────────────────────────────────────────────────────
  {
    id: 'east-gallery-east',
    image: 'assets/photos/study-12-dawn.png',
    title: 'Sample Study X — Soft Dawn',
    description:
      'Placeholder photograph inside the East Gallery, reached through the East Gallery Passage.',
    date: 'Placeholder Study',
    room: 'east-gallery',
    wall: 'east',
    frameStyle: 'frameless-float',
    size: 'hero',
  },
  {
    id: 'east-gallery-south',
    image: 'assets/photos/study-02-monolith.png',
    title: 'Sample Study XI — Light Geometry',
    description: 'Placeholder portrait photograph displayed with brushed-brass framing in the East Gallery.',
    date: 'Placeholder Study',
    room: 'east-gallery',
    wall: 'south',
    frameStyle: 'brushed-brass',
    size: 'large',
  },
];
