import * as THREE from 'three';

const SIZE_HEIGHTS = {
  small: 0.72,
  medium: 1.0,
  large: 1.26,
  hero: 1.54,
};

const MAX_PRINT_WIDTH = {
  small: 1.05,
  medium: 1.48,
  large: 1.88,
  hero: 2.35,
};

const EYE_LEVEL_Y = 1.6;

/**
 * Creates crisp canvas texture for small gallery wall caption plaques beside each frame.
 */
function createCaptionPlaqueTexture(title, date) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f5f1e9';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = 'rgba(40, 34, 28, 0.16)';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);

  ctx.fillStyle = '#201c18';
  ctx.font = '600 32px "Montserrat", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';

  const maxTextW = canvas.width - 56;
  const words = (title || 'Untitled').split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxTextW && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);

  const visibleLines = lines.slice(0, 2);
  let y = 34;
  for (const l of visibleLines) {
    ctx.fillText(l, 28, y, maxTextW);
    y += 40;
  }

  if (date) {
    ctx.fillStyle = '#756b5d';
    ctx.font = '500 22px "Montserrat", sans-serif';
    ctx.fillText(date, 28, Math.max(y + 12, 128), maxTextW);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds and mounts framed photographs across museum walls with:
 * - Automatic aspect-ratio matching (portrait, landscape, square)
 * - Automatic balanced spacing across shared wall segments
 * - Multiple realistic museum frame styles
 * - Individual track spotlight heads and soft gallery wall-wash glow
 * - Raycastable interactive metadata for the PhotoViewer
 */
export class PhotoFrameSystem {
  constructor(scene, materials, hangableWalls, lightingRig) {
    this.scene = scene;
    this.materials = materials;
    this.hangableWalls = hangableWalls;
    this.lightingRig = lightingRig;

    this.root = new THREE.Group();
    this.root.name = 'PhotoExhibition';
    this.scene.add(this.root);

    /** @type {Array<{ mesh: THREE.Object3D, data: object, worldPos: THREE.Vector3, wallNormal: THREE.Vector3 }>} */
    this.interactiveFrames = [];
    this.raycastTargets = [];
  }

  /**
   * Builds all configured photographs onto their designated walls.
   */
  buildAll(photoConfigs, loadedAssets) {
    // Group configs by `${room}:${wall}` so multiple works on one wall auto-distribute evenly
    const groups = new Map();
    for (let i = 0; i < photoConfigs.length; i++) {
      const cfg = photoConfigs[i];
      const key = `${cfg.room}:${cfg.wall}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push({ cfg, index: i });
    }

    for (const [key, items] of groups.entries()) {
      const segments = this.hangableWalls.get(key);
      if (!segments || segments.length === 0) {
        console.warn(`[PhotoFrameSystem] No hangable wall found for "${key}". Skipping ${items.length} photo(s).`);
        continue;
      }

      // If a split wall (e.g. 'main-hall:west') has 2 segments, distribute cleanly across them
      if (segments.length === 1) {
        this.#placeGroupOnSegment(items, segments[0], loadedAssets);
      } else {
        items.forEach((item, idx) => {
          const seg = segments[idx % segments.length];
          const subIdx = Math.floor(idx / segments.length);
          const countInSeg = Math.ceil((items.length - (idx % segments.length)) / segments.length);
          this.#placeItemOnSegment(item, subIdx, countInSeg, seg, loadedAssets);
        });
      }
    }

    return {
      interactiveFrames: this.interactiveFrames,
      raycastTargets: this.raycastTargets,
    };
  }

  #placeGroupOnSegment(items, segment, loadedAssets) {
    const n = items.length;
    for (let i = 0; i < n; i++) {
      this.#placeItemOnSegment(items[i], i, n, segment, loadedAssets);
    }
  }

  #placeItemOnSegment({ cfg, index }, slotIndex, slotCount, segment, loadedAssets) {
    const asset = loadedAssets.get(cfg.image);
    const aspect = asset?.aspect || 4 / 3;

    // Compute balanced horizontal offset along the wall tangent with corner breathing room
    const span = Math.max(0.5, segment.length - 0.8);
    const baseT = slotCount === 1 ? 0 : (slotIndex / (slotCount - 1) - 0.5);
    const spreadRatio = Math.min(0.84, 0.34 + Math.max(0, slotCount - 1) * 0.21);
    const alongDist = baseT * span * spreadRatio + (cfg.offset || 0);

    const wallCenter = segment.center.clone().addScaledVector(segment.tangent, alongDist);
    const frameY = cfg.elevation ?? EYE_LEVEL_Y;

    const frameGroup = this.#createFrameAssembly(cfg, asset, aspect, index);
    frameGroup.position.set(wallCenter.x, frameY, wallCenter.z);

    // Orient frame so its local +Z points along the wall normal into the room
    const yaw = Math.atan2(segment.normal.x, segment.normal.z);
    frameGroup.rotation.y = yaw;
    this.root.add(frameGroup);

    // Add soft wall-wash spotlight glow on the plaster wall behind/above the frame
    const washSize = Math.max(2.6, frameGroup.userData.outerHeight * 2.15);
    const wash = new THREE.Mesh(
      new THREE.PlaneGeometry(washSize * 1.05, washSize * 1.25),
      new THREE.MeshBasicMaterial({
        map: this.materials.wallWashTexture,
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    wash.position.set(
      wallCenter.x + segment.normal.x * 0.008,
      frameY + 0.25,
      wallCenter.z + segment.normal.z * 0.008
    );
    wash.rotation.y = yaw;
    this.root.add(wash);

    // Mount ceiling track spotlight fixture aimed at this photograph
    const lightPos = new THREE.Vector3(
      wallCenter.x + segment.normal.x * (segment.trackDist || 1.15),
      segment.trackY || 4.2,
      wallCenter.z + segment.normal.z * (segment.trackDist || 1.15)
    );
    const targetPos = new THREE.Vector3(
      wallCenter.x + segment.normal.x * 0.05,
      frameY,
      wallCenter.z + segment.normal.z * 0.05
    );

    this.#createTrackSpotlightFixture(lightPos, targetPos);
    this.lightingRig.registerArtworkLight({
      id: cfg.id,
      lightPos,
      targetPos,
      intensity: 5.5,
    });

    const entry = {
      index,
      id: cfg.id,
      cfg,
      roomName: segment.roomName,
      group: frameGroup,
      worldPos: targetPos,
      wallNormal: segment.normal.clone(),
    };
    this.interactiveFrames.push(entry);

    const hitTarget = frameGroup.userData.hitMesh;
    hitTarget.userData.photoEntry = entry;
    this.raycastTargets.push(hitTarget);
  }

  #createFrameAssembly(cfg, asset, aspect, index) {
    const sizeKey = cfg.size || 'medium';
    let printH = cfg.heightMeters || SIZE_HEIGHTS[sizeKey] || SIZE_HEIGHTS.medium;
    let printW = printH * aspect;

    const maxW = MAX_PRINT_WIDTH[sizeKey] || MAX_PRINT_WIDTH.large;
    if (printW > maxW) {
      printW = maxW;
      printH = printW / aspect;
    }

    const style = cfg.frameStyle || 'oak-gallery';
    const isFrameless = style === 'frameless-float';
    const hasMat = !isFrameless;
    const matBorder = hasMat ? Math.min(0.11, Math.max(0.065, Math.min(printW, printH) * 0.095)) : 0;
    const mouldingW = isFrameless ? 0.008 : style === 'brushed-brass' ? 0.028 : 0.044;
    const mouldingD = isFrameless ? 0.032 : 0.052;

    const innerW = printW + matBorder * 2;
    const innerH = printH + matBorder * 2;
    const outerW = innerW + mouldingW * 2;
    const outerH = innerH + mouldingW * 2;

    const group = new THREE.Group();
    group.userData.outerWidth = outerW;
    group.userData.outerHeight = outerH;

    // 1. Subtle wall drop shadow behind the frame
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(outerW + 0.24, outerH + 0.26),
      new THREE.MeshBasicMaterial({
        map: this.materials.shadowDecalTexture,
        transparent: true,
        opacity: isFrameless ? 0.55 : 0.44,
        depthWrite: false,
      })
    );
    shadow.position.set(0, -0.025, 0.004);
    group.add(shadow);

    // 2. Outer frame material
    const frameMat = this.#getFrameMaterial(style);

    if (isFrameless) {
      // Gallery dibond backing block sitting slightly off wall
      const backing = new THREE.Mesh(
        new THREE.BoxGeometry(outerW - 0.04, outerH - 0.04, 0.022),
        this.materials.matteBlack
      );
      backing.position.z = 0.011;
      group.add(backing);

      const plate = new THREE.Mesh(
        new THREE.BoxGeometry(outerW, outerH, 0.012),
        this.materials.matteBlack
      );
      plate.position.z = 0.026;
      plate.castShadow = true;
      group.add(plate);
    } else {
      // 4 mitered-style outer moulding rails + solid backing board
      const backBoard = new THREE.Mesh(
        new THREE.BoxGeometry(innerW + 0.01, innerH + 0.01, 0.016),
        this.materials.matteBlack
      );
      backBoard.position.z = 0.008;
      group.add(backBoard);

      const topRail = new THREE.Mesh(
        new THREE.BoxGeometry(outerW, mouldingW, mouldingD),
        frameMat
      );
      topRail.position.set(0, (innerH + mouldingW) / 2, mouldingD / 2);
      topRail.castShadow = true;

      const bottomRail = new THREE.Mesh(
        new THREE.BoxGeometry(outerW, mouldingW, mouldingD),
        frameMat
      );
      bottomRail.position.set(0, -(innerH + mouldingW) / 2, mouldingD / 2);
      bottomRail.castShadow = true;

      const leftRail = new THREE.Mesh(
        new THREE.BoxGeometry(mouldingW, innerH, mouldingD),
        frameMat
      );
      leftRail.position.set(-(innerW + mouldingW) / 2, 0, mouldingD / 2);
      leftRail.castShadow = true;

      const rightRail = new THREE.Mesh(
        new THREE.BoxGeometry(mouldingW, innerH, mouldingD),
        frameMat
      );
      rightRail.position.set((innerW + mouldingW) / 2, 0, mouldingD / 2);
      rightRail.castShadow = true;

      group.add(topRail, bottomRail, leftRail, rightRail);

      // Archival cotton mat board (passe-partout)
      const matPlane = new THREE.Mesh(
        new THREE.BoxGeometry(innerW, innerH, 0.006),
        this.materials.matBoard
      );
      matPlane.position.z = 0.019;
      group.add(matPlane);

      // Inner crisp bevel outline around photo print
      const bevel = new THREE.Mesh(
        new THREE.BoxGeometry(printW + 0.012, printH + 0.012, 0.003),
        new THREE.MeshStandardMaterial({ color: 0xd6cfc2, roughness: 0.9 })
      );
      bevel.position.z = 0.022;
      group.add(bevel);
    }

    // 3. Photograph print plane
    const printZ = isFrameless ? 0.0335 : 0.025;
    const photoMat = new THREE.MeshStandardMaterial({
      map: asset?.texture || null,
      roughness: isFrameless ? 0.25 : 0.42,
      metalness: 0.02,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: asset?.texture || null,
      emissiveIntensity: 0.14,
    });
    const printMesh = new THREE.Mesh(new THREE.PlaneGeometry(printW, printH), photoMat);
    printMesh.position.z = printZ;
    group.add(printMesh);

    // 4. Museum glazing glass pane
    if (!isFrameless) {
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(innerW, innerH), this.materials.galleryGlass);
      glass.position.z = 0.038;
      group.add(glass);
    }

    // 5. Small museum wall caption plaque beside bottom-right of frame
    const plaqueTex = createCaptionPlaqueTexture(cfg.title, cfg.date);
    const plaqueMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.09, 0.008),
      new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.65, metalness: 0.04 })
    );
    plaqueMesh.position.set(outerW / 2 + 0.19, -outerH / 2 + 0.08, 0.006);
    group.add(plaqueMesh);

    // 6. Invisible generous raycast hit box for effortless interaction
    const hitMesh = new THREE.Mesh(
      new THREE.BoxGeometry(outerW + 0.28, outerH + 0.28, 0.14),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.z = 0.05;
    hitMesh.name = `photo-hit-${index}`;
    group.add(hitMesh);
    group.userData.hitMesh = hitMesh;

    return group;
  }

  #getFrameMaterial(style) {
    switch (style) {
      case 'dark-walnut':
        return this.materials.walnutFrame;
      case 'brushed-brass':
        return this.materials.brass;
      case 'matte-black':
        return this.materials.matteBlack;
      case 'oak-gallery':
      default:
        return this.materials.oakFrame;
    }
  }

  #createTrackSpotlightFixture(lightPos, targetPos) {
    const fixture = new THREE.Group();
    fixture.position.copy(lightPos);
    fixture.updateMatrixWorld(true);

    // Stem connecting to ceiling rail
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, 0.14, 8),
      this.materials.bronze
    );
    stem.position.y = 0.07;
    fixture.add(stem);

    // Aimed spotlight barrel (+Z faces target)
    const aimGroup = new THREE.Group();
    fixture.add(aimGroup);
    aimGroup.lookAt(targetPos);

    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.044, 0.15, 12),
      this.materials.matteBlack
    );
    barrel.rotation.x = Math.PI / 2;
    aimGroup.add(barrel);

    // Warm emissive lens cap inside spotlight snoot
    const lens = new THREE.Mesh(
      new THREE.CircleGeometry(0.034, 12),
      new THREE.MeshBasicMaterial({ color: 0xffefd4 })
    );
    lens.position.z = 0.076;
    aimGroup.add(lens);

    fixture.add(aimGroup);
    this.root.add(fixture);
  }
}
