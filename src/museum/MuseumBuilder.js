import * as THREE from 'three';
import {
  MUSEUM_ROOMS,
  THRESHOLD_SLABS,
  WALL_THICKNESS,
} from '../config/museumLayout.js';

/**
 * Normalizes BoxGeometry UVs so procedural textures tile seamlessly in real meters.
 */
function applyMeterBoxUVs(geometry, sx, sy, sz, tileMeters = 2.4) {
  const uv = geometry.attributes.uv;
  const norm = geometry.attributes.normal;
  const pos = geometry.attributes.position;

  for (let i = 0; i < uv.count; i++) {
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const x = pos.getX(i) * sx;
    const y = pos.getY(i) * sy;
    const z = pos.getZ(i) * sz;

    if (ny > 0.5) {
      uv.setXY(i, x / tileMeters, z / tileMeters);
    } else if (nx > 0.5) {
      uv.setXY(i, z / tileMeters, y / tileMeters);
    } else {
      uv.setXY(i, x / tileMeters, y / tileMeters);
    }
  }
  uv.needsUpdate = true;
}

function createBoxMesh(w, h, d, material, tileMeters = 2.4, { castShadow = false, receiveShadow = true } = {}) {
  const geo = new THREE.BoxGeometry(w, h, d);
  applyMeterBoxUVs(geo, 1, 1, 1, tileMeters);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  return mesh;
}

function createTextPlaqueTexture({ title, subtitle, align = 'center', dark = true }) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = dark ? '#1d1a16' : '#f2ede3';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = dark ? 'rgba(203, 181, 142, 0.45)' : 'rgba(60, 52, 42, 0.25)';
  ctx.lineWidth = 3;
  ctx.strokeRect(20, 20, canvas.width - 40, canvas.height - 40);

  ctx.textAlign = align;
  const x = align === 'center' ? canvas.width / 2 : 70;

  ctx.fillStyle = dark ? '#cbb58e' : '#7a684d';
  ctx.font = '600 22px "Montserrat", sans-serif';
  ctx.fillText('EXHIBITION', x, 118);

  ctx.fillStyle = dark ? '#f3efe6' : '#1b1815';
  ctx.font = '700 54px "Montserrat", sans-serif';
  ctx.fillText(title, x, 198);

  if (subtitle) {
    ctx.fillStyle = dark ? '#bfb6a6' : '#574f45';
    ctx.font = '500 30px "Montserrat", sans-serif';
    ctx.fillText(subtitle, x, 268);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds the 3D museum architecture, floors, walls, doorways, skylights,
 * gallery track rails, benches, and registers collision boxes + hangable wall metadata.
 */
export class MuseumBuilder {
  constructor(scene, materials, collisionSystem) {
    this.scene = scene;
    this.materials = materials;
    this.collisionSystem = collisionSystem;

    this.root = new THREE.Group();
    this.root.name = 'MuseumArchitecture';
    this.scene.add(this.root);

    /** @type {Array<{ id: string, name: string, bounds: object, floorMaterial: string }>} */
    this.roomZones = [];

    /** Wall and partition meshes used to block gaze raycasts through walls. */
    this.occluders = [];

    /**
     * Keyed by `${roomId}:${wallKey}` -> Array of hangable wall segments
     * Each segment: { roomId, wallKey, center: Vector3, normal: Vector3, tangent: Vector3, length: number, height: number, trackY: number, trackOffset: number }
     */
    this.hangableWalls = new Map();
  }

  build() {
    for (const room of MUSEUM_ROOMS) {
      this.#buildRoom(room);
    }
    for (const slab of THRESHOLD_SLABS) {
      this.#buildThresholdFloor(slab);
    }
    return {
      roomZones: this.roomZones,
      hangableWalls: this.hangableWalls,
      occluders: this.occluders,
    };
  }

  #registerWallSegment(key, segment) {
    if (!this.hangableWalls.has(key)) {
      this.hangableWalls.set(key, []);
    }
    this.hangableWalls.get(key).push(segment);
  }

  #buildRoom(room) {
    const { minX, maxX, minZ, maxZ } = room.bounds;
    const width = maxX - minX;
    const depth = maxZ - minZ;
    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;

    this.roomZones.push({
      id: room.id,
      name: room.name,
      bounds: room.bounds,
      floorMaterial: room.floorMaterial,
      benches: room.benches || [],
      partitions: room.partitions || [],
    });

    // Floor slab
    this.#buildFloorRect(minX, maxX, minZ, maxZ, room.floorMaterial);

    // Ceiling (with optional skylight coffer cutout)
    if (room.skylight) {
      this.#buildCeilingWithSkylight(room);
    } else {
      const ceil = createBoxMesh(width, 0.25, depth, this.materials.ceiling, 3.0, {
        castShadow: false,
        receiveShadow: true,
      });
      ceil.position.set(cx, room.height + 0.125, cz);
      this.root.add(ceil);
    }

    // Perimeter walls
    this.#buildPerimeterWalls(room);

    // Perimeter ceiling light track rails (for gallery rooms)
    if (!room.isCorridor) {
      this.#buildCeilingTrackRails(room);
    }

    // Freestanding partition walls (e.g. Main Hall centerpiece)
    if (room.partitions?.length) {
      for (const part of room.partitions) {
        this.#buildPartition(room, part);
      }
    }

    // Minimalist museum benches
    if (room.benches?.length) {
      for (const bench of room.benches) {
        this.#buildBench(bench);
      }
    }

    // Entrance welcome architectural plaque
    if (room.walls.south?.plaque) {
      this.#buildWelcomePlaque(room, room.walls.south.plaque);
    }
  }

  #buildFloorRect(minX, maxX, minZ, maxZ, floorType) {
    const w = maxX - minX;
    const d = maxZ - minZ;
    const geo = new THREE.PlaneGeometry(w, d);
    const uv = geo.attributes.uv;
    const tileMeters = 2.4;
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i);
      const v = uv.getY(i);
      uv.setXY(i, (minX + u * w) / tileMeters, (minZ + (1 - v) * d) / tileMeters);
    }
    uv.needsUpdate = true;

    const mat = floorType === 'travertine' ? this.materials.travertine : this.materials.oak;
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set((minX + maxX) / 2, 0, (minZ + maxZ) / 2);
    mesh.receiveShadow = true;
    this.root.add(mesh);
  }

  #buildThresholdFloor(slab) {
    this.#buildFloorRect(slab.minX, slab.maxX, slab.minZ, slab.maxZ, slab.floorMaterial);

    const w = slab.maxX - slab.minX;
    const d = slab.maxZ - slab.minZ;
    const cx = (slab.minX + slab.maxX) / 2;
    const cz = (slab.minZ + slab.maxZ) / 2;

    // Subtle brass inlay dividers along the transition seams
    if (w > d) {
      // North-South passage (entrance <-> main hall)
      for (const zEdge of [slab.minZ, slab.maxZ]) {
        const strip = new THREE.Mesh(
          new THREE.BoxGeometry(w, 0.003, 0.025),
          this.materials.brass
        );
        strip.position.set(cx, 0.0015, zEdge);
        this.root.add(strip);
      }
    } else {
      // East-West passage (corridor portals)
      for (const xEdge of [slab.minX, slab.maxX]) {
        const strip = new THREE.Mesh(
          new THREE.BoxGeometry(0.025, 0.003, d),
          this.materials.brass
        );
        strip.position.set(xEdge, 0.0015, cz);
        this.root.add(strip);
      }
    }
  }

  #buildCeilingWithSkylight(room) {
    const { minX, maxX, minZ, maxZ } = room.bounds;
    const s = room.skylight;
    const h = room.height;
    const slabH = 0.25;

    // Four ceiling perimeter panels framing the skylight opening cleanly
    const panels = [
      // North strip
      [minX, maxX, minZ, s.minZ],
      // South strip
      [minX, maxX, s.maxZ, maxZ],
      // West strip (between skylight Z bounds)
      [minX, s.minX, s.minZ, s.maxZ],
      // East strip (between skylight Z bounds)
      [s.maxX, maxX, s.minZ, s.maxZ],
    ];

    for (const [x0, x1, z0, z1] of panels) {
      const pw = x1 - x0;
      const pd = z1 - z0;
      if (pw <= 0.01 || pd <= 0.01) continue;
      const panel = createBoxMesh(pw, slabH, pd, this.materials.ceiling, 3.0, {
        castShadow: false,
        receiveShadow: true,
      });
      panel.position.set((x0 + x1) / 2, h + slabH / 2, (z0 + z1) / 2);
      this.root.add(panel);
    }

    // Recessed skylight coffer walls
    const sw = s.maxX - s.minX;
    const sd = s.maxZ - s.minZ;
    const scx = (s.minX + s.maxX) / 2;
    const scz = (s.minZ + s.maxZ) / 2;
    const wallThick = 0.16;

    const cofferNorth = createBoxMesh(sw + wallThick * 2, s.depth, wallThick, this.materials.plasterWall, 2.5);
    cofferNorth.position.set(scx, h + s.depth / 2, s.minZ - wallThick / 2);
    this.root.add(cofferNorth);

    const cofferSouth = createBoxMesh(sw + wallThick * 2, s.depth, wallThick, this.materials.plasterWall, 2.5);
    cofferSouth.position.set(scx, h + s.depth / 2, s.maxZ + wallThick / 2);
    this.root.add(cofferSouth);

    const cofferWest = createBoxMesh(wallThick, s.depth, sd, this.materials.plasterWall, 2.5);
    cofferWest.position.set(s.minX - wallThick / 2, h + s.depth / 2, scz);
    this.root.add(cofferWest);

    const cofferEast = createBoxMesh(wallThick, s.depth, sd, this.materials.plasterWall, 2.5);
    cofferEast.position.set(s.maxX + wallThick / 2, h + s.depth / 2, scz);
    this.root.add(cofferEast);

    // Diffused daylight cap
    const diffuser = new THREE.Mesh(
      new THREE.PlaneGeometry(sw, sd),
      this.materials.skylightGlow
    );
    diffuser.rotation.x = Math.PI / 2;
    diffuser.position.set(scx, h + s.depth - 0.02, scz);
    this.root.add(diffuser);

    // Architectural bronze trim around skylight rim
    const trimH = 0.04;
    const trimT = 0.03;
    const rimN = new THREE.Mesh(new THREE.BoxGeometry(sw + trimT * 2, trimH, trimT), this.materials.bronze);
    rimN.position.set(scx, h + trimH / 2, s.minZ - trimT / 2);
    const rimS = new THREE.Mesh(new THREE.BoxGeometry(sw + trimT * 2, trimH, trimT), this.materials.bronze);
    rimS.position.set(scx, h + trimH / 2, s.maxZ + trimT / 2);
    const rimW = new THREE.Mesh(new THREE.BoxGeometry(trimT, trimH, sd), this.materials.bronze);
    rimW.position.set(s.minX - trimT / 2, h + trimH / 2, scz);
    const rimE = new THREE.Mesh(new THREE.BoxGeometry(trimT, trimH, sd), this.materials.bronze);
    rimE.position.set(s.maxX + trimT / 2, h + trimH / 2, scz);
    this.root.add(rimN, rimS, rimW, rimE);

    // Smoked-oak architectural louvers spanning the skylight
    const louverCount = s.louvers || 5;
    for (let i = 1; i <= louverCount; i++) {
      const t = i / (louverCount + 1);
      const lz = s.minZ + t * sd;
      const blade = createBoxMesh(sw - 0.06, 0.22, 0.055, this.materials.smokedOak, 2.0, {
        castShadow: true,
        receiveShadow: false,
      });
      blade.position.set(scx, h + 0.14, lz);
      this.root.add(blade);
    }
  }

  #buildCeilingTrackRails(room) {
    const { minX, maxX, minZ, maxZ } = room.bounds;
    const offset = 1.15; // Track rail distance from walls for ideal 30-degree gallery wash
    const y = room.height - 0.1;
    const railSize = 0.035;

    const xSpan = maxX - minX - offset * 2;
    const zSpan = maxZ - minZ - offset * 2;
    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;

    if (xSpan > 1) {
      for (const zPos of [minZ + offset, maxZ - offset]) {
        const rail = new THREE.Mesh(
          new THREE.BoxGeometry(xSpan, railSize, railSize),
          this.materials.bronze
        );
        rail.position.set(cx, y, zPos);
        this.root.add(rail);
      }
    }
    if (zSpan > 1) {
      for (const xPos of [minX + offset, maxX - offset]) {
        const rail = new THREE.Mesh(
          new THREE.BoxGeometry(railSize, railSize, zSpan),
          this.materials.bronze
        );
        rail.position.set(xPos, y, cz);
        this.root.add(rail);
      }
    }
  }

  #buildPerimeterWalls(room) {
    const { minX, maxX, minZ, maxZ } = room.bounds;
    const T = WALL_THICKNESS;
    const H = room.height;
    const walls = room.walls || {};

    // Entrance shares its North wall physical slab with main-hall South wall
    const buildSharedSouthIntoEntrance = room.id === 'entrance';

    // North wall (spans minX - T .. maxX + T unless corridor)
    if (!walls.north?.open && !buildSharedSouthIntoEntrance) {
      const spanMin = room.isCorridor ? minX : minX - T;
      const spanMax = room.isCorridor ? maxX : maxX + T;
      this.#buildWallRun({
        room,
        wallKey: 'north',
        axis: 'x',
        fixedCoord: minZ - T / 2,
        innerCoord: minZ,
        spanMin,
        spanMax,
        innerMin: minX,
        innerMax: maxX,
        height: H,
        normal: new THREE.Vector3(0, 0, 1),
        tangent: new THREE.Vector3(1, 0, 0),
        spec: walls.north || {},
      });
    }

    // South wall
    if (!walls.south?.open) {
      const spanMin = room.isCorridor ? minX : minX - T;
      const spanMax = room.isCorridor ? maxX : maxX + T;
      this.#buildWallRun({
        room,
        wallKey: 'south',
        axis: 'x',
        fixedCoord: maxZ + T / 2,
        innerCoord: maxZ,
        spanMin,
        spanMax,
        innerMin: minX,
        innerMax: maxX,
        height: H,
        normal: new THREE.Vector3(0, 0, -1),
        tangent: new THREE.Vector3(-1, 0, 0),
        spec: walls.south || {},
      });
    }

    // West wall
    if (!walls.west?.open) {
      this.#buildWallRun({
        room,
        wallKey: 'west',
        axis: 'z',
        fixedCoord: minX - T / 2,
        innerCoord: minX,
        spanMin: minZ,
        spanMax: maxZ,
        innerMin: minZ,
        innerMax: maxZ,
        height: H,
        normal: new THREE.Vector3(1, 0, 0),
        tangent: new THREE.Vector3(0, 0, -1),
        spec: walls.west || {},
      });
    }

    // East wall
    if (!walls.east?.open) {
      this.#buildWallRun({
        room,
        wallKey: 'east',
        axis: 'z',
        fixedCoord: maxX + T / 2,
        innerCoord: maxX,
        spanMin: minZ,
        spanMax: maxZ,
        innerMin: minZ,
        innerMax: maxZ,
        height: H,
        normal: new THREE.Vector3(-1, 0, 0),
        tangent: new THREE.Vector3(0, 0, 1),
        spec: walls.east || {},
      });
    }
  }

  #buildWallRun({
    room,
    wallKey,
    axis,
    fixedCoord,
    innerCoord,
    spanMin,
    spanMax,
    innerMin,
    innerMax,
    height,
    normal,
    tangent,
    spec,
  }) {
    const T = WALL_THICKNESS;
    const doorway = spec.doorway;

    const addSegmentBox = (a0, a1, y0, y1, addCollider = true) => {
      const len = a1 - a0;
      const h = y1 - y0;
      if (len <= 0.005 || h <= 0.005) return;
      const midA = (a0 + a1) / 2;
      const midY = (y0 + y1) / 2;

      const w = axis === 'x' ? len : T;
      const d = axis === 'x' ? T : len;
      const mesh = createBoxMesh(w, h, d, this.materials.plasterWall, 3.2, {
        castShadow: true,
        receiveShadow: true,
      });

      if (axis === 'x') {
        mesh.position.set(midA, midY, fixedCoord);
      } else {
        mesh.position.set(fixedCoord, midY, midA);
      }
      this.root.add(mesh);
      this.occluders.push(mesh);

      if (addCollider) {
        const minX = axis === 'x' ? a0 : fixedCoord - T / 2;
        const maxX = axis === 'x' ? a1 : fixedCoord + T / 2;
        const minZ = axis === 'x' ? fixedCoord - T / 2 : a0;
        const maxZ = axis === 'x' ? fixedCoord + T / 2 : a1;
        this.collisionSystem.addBox(minX, maxX, minZ, maxZ, `wall:${room.id}:${wallKey}`);
      }
    };

    const addBaseboard = (a0, a1) => {
      const len = a1 - a0;
      if (len <= 0.1) return;
      const bh = 0.075;
      const bt = 0.014;
      const mid = (a0 + a1) / 2;
      const w = axis === 'x' ? len : bt;
      const d = axis === 'x' ? bt : len;
      const board = new THREE.Mesh(new THREE.BoxGeometry(w, bh, d), this.materials.bronze);
      if (axis === 'x') {
        board.position.set(mid, bh / 2, innerCoord + normal.z * (bt / 2));
      } else {
        board.position.set(innerCoord + normal.x * (bt / 2), bh / 2, mid);
      }
      this.root.add(board);
    };

    const registerHangSegment = (subKey, a0, a1) => {
      const margin = 0.55;
      const usableMin = a0 + margin;
      const usableMax = a1 - margin;
      const usableLen = usableMax - usableMin;
      if (usableLen < 1.2) return;

      const mid = (usableMin + usableMax) / 2;
      const center =
        axis === 'x'
          ? new THREE.Vector3(mid, 0, innerCoord)
          : new THREE.Vector3(innerCoord, 0, mid);

      const segment = {
        roomId: room.id,
        roomName: room.name,
        wallKey: subKey,
        center,
        normal: normal.clone(),
        tangent: tangent.clone(),
        length: usableLen,
        height,
        trackY: height - 0.12,
        trackDist: 1.15,
      };
      this.#registerWallSegment(`${room.id}:${subKey}`, segment);
      if (subKey !== wallKey) {
        this.#registerWallSegment(`${room.id}:${wallKey}`, segment);
      }
    };

    if (!doorway) {
      addSegmentBox(spanMin, spanMax, 0, height, true);
      addBaseboard(innerMin, innerMax);
      if (!room.isCorridor && !spec.plaque) {
        registerHangSegment(wallKey, innerMin, innerMax);
      }

      if (spec.architecturalRibs) {
        this.#buildCorridorRibs(axis, innerCoord, normal, innerMin, innerMax, height);
      }
      return;
    }

    // Wall split by a doorway opening
    const d0 = doorway.center - doorway.width / 2;
    const d1 = doorway.center + doorway.width / 2;

    addSegmentBox(spanMin, d0, 0, height, true);
    addSegmentBox(d1, spanMax, 0, height, true);
    addSegmentBox(d0, d1, doorway.height, height, false);

    addBaseboard(innerMin, d0);
    addBaseboard(d1, innerMax);

    // Architectural doorway portal casing
    if (!doorway.sharedPortalFrom) {
      this.#buildPortalCasing(axis, fixedCoord, d0, d1, doorway.height);
    }

    // Register unobstructed piers on either side of the doorway
    const leftKey = axis === 'x' ? `${wallKey}-west` : `${wallKey}-north`;
    const rightKey = axis === 'x' ? `${wallKey}-east` : `${wallKey}-south`;
    registerHangSegment(leftKey, innerMin, d0);
    registerHangSegment(rightKey, d1, innerMax);
  }

  #buildPortalCasing(axis, fixedCoord, d0, d1, doorHeight) {
    const depth = WALL_THICKNESS + 0.03;
    const frameThick = 0.065;
    const mid = (d0 + d1) / 2;
    const span = d1 - d0;

    // Jambs
    for (const pos of [d0 + frameThick / 2, d1 - frameThick / 2]) {
      const w = axis === 'x' ? frameThick : depth;
      const d = axis === 'x' ? depth : frameThick;
      const jamb = new THREE.Mesh(new THREE.BoxGeometry(w, doorHeight, d), this.materials.bronze);
      if (axis === 'x') {
        jamb.position.set(pos, doorHeight / 2, fixedCoord);
      } else {
        jamb.position.set(fixedCoord, doorHeight / 2, pos);
      }
      jamb.castShadow = true;
      jamb.receiveShadow = true;
      this.root.add(jamb);
    }

    // Lintel
    const lw = axis === 'x' ? span : depth;
    const ld = axis === 'x' ? depth : span;
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(lw, frameThick, ld), this.materials.bronze);
    if (axis === 'x') {
      lintel.position.set(mid, doorHeight - frameThick / 2, fixedCoord);
    } else {
      lintel.position.set(fixedCoord, doorHeight - frameThick / 2, mid);
    }
    this.root.add(lintel);
  }

  #buildCorridorRibs(axis, innerCoord, normal, innerMin, innerMax, height) {
    const count = 4;
    const ribW = 0.14;
    const ribDepth = 0.12;
    const len = innerMax - innerMin;

    for (let i = 1; i <= count; i++) {
      const t = i / (count + 1);
      const pos = innerMin + t * len;

      const rib = createBoxMesh(
        axis === 'x' ? ribW : ribDepth,
        height,
        axis === 'x' ? ribDepth : ribW,
        this.materials.plasterWall,
        2.5,
        { castShadow: true, receiveShadow: true }
      );

      // Bronze vertical accent inlay on the face of the rib
      const inlay = new THREE.Mesh(
        new THREE.BoxGeometry(
          axis === 'x' ? 0.025 : 0.015,
          height - 0.3,
          axis === 'x' ? 0.015 : 0.025
        ),
        this.materials.bronze
      );

      if (axis === 'x') {
        rib.position.set(pos, height / 2, innerCoord + normal.z * (ribDepth / 2));
        inlay.position.set(pos, height / 2, innerCoord + normal.z * (ribDepth + 0.008));
      } else {
        rib.position.set(innerCoord + normal.x * (ribDepth / 2), height / 2, pos);
        inlay.position.set(innerCoord + normal.x * (ribDepth + 0.008), height / 2, pos);
      }
      this.root.add(rib, inlay);
    }
  }

  #buildPartition(room, part) {
    const w = part.maxX - part.minX;
    const d = part.maxZ - part.minZ;
    const h = part.height;
    const cx = (part.minX + part.maxX) / 2;
    const cz = (part.minZ + part.maxZ) / 2;

    const wall = createBoxMesh(w, h, d, this.materials.plasterWall, 3.2, {
      castShadow: true,
      receiveShadow: true,
    });
    wall.position.set(cx, h / 2, cz);
    this.root.add(wall);
    this.occluders.push(wall);

    // Dark bronze cap rail and base shadow-gap trim
    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.02, 0.035, d + 0.02),
      this.materials.bronze
    );
    cap.position.set(cx, h + 0.0175, cz);
    this.root.add(cap);

    const base = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.02, 0.075, d + 0.02),
      this.materials.bronze
    );
    base.position.set(cx, 0.0375, cz);
    this.root.add(base);

    // Subtle floor contact shadow around the partition
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(w + 0.9, d + 0.9),
      new THREE.MeshBasicMaterial({
        map: this.materials.shadowDecalTexture,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(cx, 0.002, cz);
    this.root.add(shadow);

    this.collisionSystem.addBox(part.minX, part.maxX, part.minZ, part.maxZ, `partition:${part.id}`);

    // Register South and North exhibition faces
    const usableLen = w - 0.8;
    const trackY = room.height - 0.12;
    const trackDist = 1.5;

    // Suspended gallery track rails illuminating both sides of the freestanding partition
    const railSpan = room.skylight ? room.skylight.maxX - room.skylight.minX : w + 1.6;
    const railCenterX = room.skylight ? (room.skylight.minX + room.skylight.maxX) / 2 : cx;
    const railY = trackY + 0.02;
    for (const zRail of [part.maxZ + trackDist, part.minZ - trackDist]) {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(railSpan, 0.035, 0.035),
        this.materials.bronze
      );
      rail.position.set(railCenterX, railY, zRail);
      this.root.add(rail);

      if (room.skylight) {
        // Slender vertical suspension rods up to skylight coffer height
        const rodLen = room.skylight.depth + 0.1;
        for (const xRod of [railCenterX - railSpan * 0.34, railCenterX + railSpan * 0.34]) {
          const rod = new THREE.Mesh(
            new THREE.CylinderGeometry(0.008, 0.008, rodLen, 8),
            this.materials.bronze
          );
          rod.position.set(xRod, railY + rodLen / 2, zRail);
          this.root.add(rod);
        }
      }
    }

    this.#registerWallSegment(`${room.id}:${part.id}-south`, {
      roomId: room.id,
      roomName: room.name,
      wallKey: `${part.id}-south`,
      center: new THREE.Vector3(cx, 0, part.maxZ),
      normal: new THREE.Vector3(0, 0, 1),
      tangent: new THREE.Vector3(1, 0, 0),
      length: usableLen,
      height: h,
      trackY,
      trackDist,
    });
    this.#registerWallSegment(`${room.id}:${part.id}-north`, {
      roomId: room.id,
      roomName: room.name,
      wallKey: `${part.id}-north`,
      center: new THREE.Vector3(cx, 0, part.minZ),
      normal: new THREE.Vector3(0, 0, -1),
      tangent: new THREE.Vector3(-1, 0, 0),
      length: usableLen,
      height: h,
      trackY,
      trackDist,
    });
  }

  #buildBench({ x, z, width, depth }) {
    const seatHeight = 0.44;
    const seatThick = 0.075;
    const group = new THREE.Group();
    group.position.set(x, 0, z);

    // Smoked-oak slatted/solid bench top
    const seat = createBoxMesh(width, seatThick, depth, this.materials.smokedOak, 1.5, {
      castShadow: true,
      receiveShadow: true,
    });
    seat.position.y = seatHeight - seatThick / 2;
    group.add(seat);

    // Recessed bronze edge inlay strip
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.008, 0.012, depth + 0.008),
      this.materials.bronze
    );
    trim.position.y = seatHeight - seatThick;
    group.add(trim);

    // Twin architectural bronze pedestal legs
    const legH = seatHeight - seatThick;
    const alongX = width >= depth;
    const legSpan = alongX ? width * 0.62 : depth * 0.62;
    const legW = alongX ? 0.14 : depth * 0.72;
    const legD = alongX ? depth * 0.72 : 0.14;

    for (const dir of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(legW, legH, legD), this.materials.bronze);
      leg.position.set(
        alongX ? (dir * legSpan) / 2 : 0,
        legH / 2,
        alongX ? 0 : (dir * legSpan) / 2
      );
      leg.castShadow = true;
      leg.receiveShadow = true;
      group.add(leg);
    }

    // Soft contact shadow decal on floor
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(width + 0.65, depth + 0.65),
      new THREE.MeshBasicMaterial({
        map: this.materials.shadowDecalTexture,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
      })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.002;
    group.add(shadow);

    this.root.add(group);
    this.collisionSystem.addBox(
      x - width / 2,
      x + width / 2,
      z - depth / 2,
      z + depth / 2,
      'bench'
    );
  }

  #buildWelcomePlaque(room, plaque) {
    const tex = createTextPlaqueTexture({
      title: plaque.title,
      subtitle: plaque.subtitle,
      dark: true,
    });
    const w = 2.6;
    const h = 0.98;
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.06, h + 0.06, 0.04),
      this.materials.bronze
    );
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0.05 })
    );
    face.position.z = 0.022;
    frame.add(face);

    const cx = (room.bounds.minX + room.bounds.maxX) / 2;
    frame.position.set(cx, 1.72, room.bounds.maxZ - 0.025);
    frame.rotation.y = Math.PI;
    this.root.add(frame);
  }
}
