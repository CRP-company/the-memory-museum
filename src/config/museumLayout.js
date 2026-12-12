/**
 * Declarative architectural specification for The Memory Museum.
 *
 * Units are in meters.
 * Coordinate system: -Z = North, +Z = South, -X = West, +X = East, Y = Up (floor at Y = 0).
 *
 * Additional wings or rooms can be added by appending room definitions here and
 * linking them via doorway openings and corridor connections.
 */

export const WALL_THICKNESS = 0.45;
export const EYE_HEIGHT = 1.66;

export const PLAYER_SPAWN = {
  x: 0,
  y: EYE_HEIGHT,
  z: 13.7,
  yaw: 0, // Facing North (-Z) through the entrance portal into the Main Hall
  pitch: 0.02,
};

export const INTRO_CAMERA_ORBIT = {
  center: { x: 0, y: 1.9, z: -1.6 },
  swayX: 1.35,
  baseZ: 5.0,
  swayZ: 0.9,
  height: 2.15,
  speed: 0.14,
};

/**
 * Architectural rooms and corridors.
 * Walls with `open: true` omit the wall slab (used at open corridor ends).
 */
export const MUSEUM_ROOMS = [
  {
    id: 'entrance',
    name: 'Entrance Foyer',
    subtitle: 'Welcome Threshold',
    bounds: { minX: -3.5, maxX: 3.5, minZ: 8.45, maxZ: 15.45 },
    height: 4.3,
    floorMaterial: 'travertine',
    skylight: {
      minX: -1.7,
      maxX: 1.7,
      minZ: 10.3,
      maxZ: 13.7,
      depth: 0.55,
      louvers: 5,
    },
    walls: {
      north: {
        doorway: { center: 0, width: 3.8, height: 3.7, portalStyle: 'bronze-stone' },
      },
      south: { plaque: { title: 'THE MEMORY MUSEUM', subtitle: 'Curated Personal Exhibition' } },
      west: {},
      east: {},
    },
    benches: [],
    partitions: [],
  },
  {
    id: 'main-hall',
    name: 'Main Exhibition Hall',
    subtitle: 'Central Atrium',
    bounds: { minX: -9.0, maxX: 9.0, minZ: -8.0, maxZ: 8.0 },
    height: 5.4,
    floorMaterial: 'oak',
    skylight: {
      minX: -4.4,
      maxX: 4.4,
      minZ: -3.8,
      maxZ: 3.8,
      depth: 0.78,
      louvers: 9,
    },
    walls: {
      north: {},
      south: {
        doorway: { center: 0, width: 3.8, height: 3.7, sharedPortalFrom: 'entrance' },
      },
      west: {
        doorway: { center: 0, width: 3.2, height: 3.5, portalStyle: 'bronze-oak' },
      },
      east: {
        doorway: { center: 0, width: 3.2, height: 3.5, portalStyle: 'bronze-oak' },
      },
    },
    partitions: [
      {
        id: 'center',
        minX: -3.3,
        maxX: 3.3,
        minZ: -0.68,
        maxZ: -0.2,
        height: 3.65,
      },
    ],
    benches: [
      { x: 0, z: 3.15, width: 2.8, depth: 0.68 },
      { x: 0, z: -4.15, width: 2.8, depth: 0.68 },
    ],
  },
  {
    id: 'west-corridor',
    name: 'West Gallery Passage',
    subtitle: 'Connecting Corridor',
    bounds: { minX: -14.55, maxX: -9.45, minZ: -1.8, maxZ: 1.8 },
    height: 3.85,
    floorMaterial: 'travertine',
    isCorridor: true,
    corridorAxis: 'x',
    walls: {
      north: { architecturalRibs: true },
      south: { architecturalRibs: true },
      west: { open: true },
      east: { open: true },
    },
    benches: [],
    partitions: [],
  },
  {
    id: 'west-gallery',
    name: 'West Gallery',
    subtitle: 'Quiet Studies & Light',
    bounds: { minX: -25.0, maxX: -15.0, minZ: -5.5, maxZ: 5.5 },
    height: 4.7,
    floorMaterial: 'oak',
    skylight: {
      minX: -22.2,
      maxX: -17.8,
      minZ: -2.4,
      maxZ: 2.4,
      depth: 0.62,
      louvers: 5,
    },
    walls: {
      north: {},
      south: {},
      west: {},
      east: {
        doorway: { center: 0, width: 3.2, height: 3.5, portalStyle: 'bronze-oak' },
      },
    },
    benches: [{ x: -20.0, z: 0, width: 0.68, depth: 2.6 }],
    partitions: [],
  },
  {
    id: 'east-corridor',
    name: 'East Gallery Passage',
    subtitle: 'Connecting Corridor',
    bounds: { minX: 9.45, maxX: 14.55, minZ: -1.8, maxZ: 1.8 },
    height: 3.85,
    floorMaterial: 'travertine',
    isCorridor: true,
    corridorAxis: 'x',
    walls: {
      north: { architecturalRibs: true },
      south: { architecturalRibs: true },
      west: { open: true },
      east: { open: true },
    },
    benches: [],
    partitions: [],
  },
  {
    id: 'east-gallery',
    name: 'East Gallery',
    subtitle: 'Form & Stillness',
    bounds: { minX: 15.0, maxX: 25.0, minZ: -5.5, maxZ: 5.5 },
    height: 4.7,
    floorMaterial: 'oak',
    skylight: {
      minX: 17.8,
      maxX: 22.2,
      minZ: -2.4,
      maxZ: 2.4,
      depth: 0.62,
      louvers: 5,
    },
    walls: {
      north: {},
      south: {},
      west: {
        doorway: { center: 0, width: 3.2, height: 3.5, portalStyle: 'bronze-oak' },
      },
      east: {},
    },
    benches: [{ x: 20.0, z: 0, width: 0.68, depth: 2.6 }],
    partitions: [],
  },
];

/**
 * Connecting threshold floor slabs inside wall doorways (prevents gaps and z-fighting).
 */
export const THRESHOLD_SLABS = [
  { minX: -1.9, maxX: 1.9, minZ: 8.0, maxZ: 8.45, floorMaterial: 'travertine' },
  { minX: -9.45, maxX: -9.0, minZ: -1.6, maxZ: 1.6, floorMaterial: 'travertine' },
  { minX: -15.0, maxX: -14.55, minZ: -1.6, maxZ: 1.6, floorMaterial: 'travertine' },
  { minX: 9.0, maxX: 9.45, minZ: -1.6, maxZ: 1.6, floorMaterial: 'travertine' },
  { minX: 14.55, maxX: 15.0, minZ: -1.6, maxZ: 1.6, floorMaterial: 'travertine' },
];
