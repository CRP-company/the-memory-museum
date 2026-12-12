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
    title: 'ראש שנה',
    description:
      '',
    date: '',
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
    image: 'assets/photos/photo7.png',
    title: 'תמונה ישנה',
    description:
      '',
    date: '',
    room: 'main-hall',
    wall: 'north',
    frameStyle: 'dark-walnut',
    size: 'large',
  },

  // ── MAIN EXHIBITION HALL — SIDE WALLS ─────────────────────────────────────
  {
    id: 'main-west-north',
    image: 'assets/photos/photo8.png',
    title: 'נוביגוד',
    description: '',
    date: '2025',
    room: 'main-hall',
    wall: 'west-north',
    frameStyle: 'oak-gallery',
    size: 'large',
  },
  {
    id: 'main-east-north',
    image: 'assets/photos/photo9.png',
    title: 'עולים למצדה',
    description: '',
    date: '2025',
    room: 'main-hall',
    wall: 'east-north',
    frameStyle: 'brushed-brass',
    size: 'large',
  },

  // ── WEST GALLERY ──────────────────────────────────────────────────────────
  {
    id: 'west-gallery-west',
    image: 'assets/photos/photo10.png',
    title: 'החתונה של אילנה',
    description:
      '',
    date: '2022',
    room: 'west-gallery',
    wall: 'west',
    frameStyle: 'matte-black',
    size: 'hero',
  },
  {
    id: 'west-gallery-north',
    image: 'assets/photos/photo11.png',
    title: 'הולכים לזיווה',
    description: '',
    date: '2026',
    room: 'west-gallery',
    wall: 'north',
    frameStyle: 'dark-walnut',
    size: 'large',
  },

  // ── EAST GALLERY ──────────────────────────────────────────────────────────
  {
    id: 'east-gallery-east',
    image: 'assets/photos/photo12.png',
    title: 'יום הולדת לאמיר בקורונה',
    description:
      '',
    date: '2020',
    room: 'east-gallery',
    wall: 'east',
    frameStyle: 'frameless-float',
    size: 'hero',
  },
  {
    id: 'east-gallery-south',
    image: 'assets/photos/photo13.png',
    title: 'הולכים לטיול בכרמל',
    description: '',
    date: '2018',
    room: 'east-gallery',
    wall: 'south',
    frameStyle: 'brushed-brass',
    size: 'large',
  },
];
