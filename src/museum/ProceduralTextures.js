import * as THREE from 'three';

function createSeededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function makeCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return { canvas, ctx: canvas.getContext('2d') };
}

function toTiledTexture(canvas, { color = false, anisotropy = 4 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = anisotropy;
  if (color) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates shared procedural PBR materials and architectural lighting decals
 * with real-world meter UV scale compatibility.
 */
export function createMaterialLibrary(renderer) {
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 4);

  // 1. European White Oak Wide-Plank Floor (represents 2.4m x 2.4m tileable patch)
  const oak = (() => {
    const size = 1024;
    const { canvas: cColor, ctx: gC } = makeCanvas(size, size);
    const { canvas: cRough, ctx: gR } = makeCanvas(size, size);
    const { canvas: cBump, ctx: gB } = makeCanvas(size, size);
    const rand = createSeededRandom(101);

    const numCols = 8; // 8 planks across 2.4m => 0.30m wide, or 10 => 0.24m
    const plankW = size / numCols;

    gC.fillStyle = '#b89b78';
    gC.fillRect(0, 0, size, size);
    gR.fillStyle = 'rgb(145,145,145)';
    gR.fillRect(0, 0, size, size);
    gB.fillStyle = 'rgb(140,140,140)';
    gB.fillRect(0, 0, size, size);

    for (let col = 0; col < numCols; col++) {
      const x = col * plankW;
      const numRows = 2 + (col % 2);
      const yOffset = ((col * 317) % size);
      const segH = size / numRows;

      for (let r = -1; r <= numRows; r++) {
        const y = r * segH + yOffset;
        const toneShift = (rand() - 0.5) * 18;
        const baseR = Math.round(182 + toneShift);
        const baseG = Math.round(152 + toneShift * 0.85);
        const baseB = Math.round(118 + toneShift * 0.65);

        gC.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
        gC.fillRect(x + 1, y + 1, plankW - 2, segH - 2);

        const roughVal = Math.round(125 + rand() * 38);
        gR.fillStyle = `rgb(${roughVal},${roughVal},${roughVal})`;
        gR.fillRect(x + 1, y + 1, plankW - 2, segH - 2);

        gB.fillStyle = 'rgb(155,155,155)';
        gB.fillRect(x + 1, y + 1, plankW - 2, segH - 2);

        // Subtle longitudinal wood grain streaks
        for (let s = 0; s < 36; s++) {
          const sx = x + 3 + rand() * (plankW - 6);
          const sw = 1 + rand() * 2.5;
          const dark = rand() > 0.45 ? -10 : 8;
          gC.fillStyle = `rgba(${Math.max(0, baseR + dark)},${Math.max(0, baseG + dark)},${Math.max(0, baseB + dark)},0.22)`;
          gC.fillRect(sx, y + 2, sw, segH - 4);

          const rv = roughVal + (dark < 0 ? 18 : -10);
          gR.fillStyle = `rgba(${rv},${rv},${rv},0.28)`;
          gR.fillRect(sx, y + 2, sw, segH - 4);
        }

        // Crisp plank micro-seams
        gC.fillStyle = 'rgba(72, 56, 40, 0.55)';
        gC.fillRect(x, y, plankW, 2);
        gC.fillRect(x, y, 2, segH);

        gB.fillStyle = 'rgb(70,70,70)';
        gB.fillRect(x, y, plankW, 2);
        gB.fillRect(x, y, 2, segH);
      }
    }

    return new THREE.MeshStandardMaterial({
      map: toTiledTexture(cColor, { color: true, anisotropy: maxAniso }),
      roughnessMap: toTiledTexture(cRough, { anisotropy: maxAniso }),
      bumpMap: toTiledTexture(cBump, { anisotropy: maxAniso }),
      bumpScale: 0.008,
      roughness: 0.62,
      metalness: 0.02,
    });
  })();

  // 2. Honed Travertine / Limestone Tiles (represents 2.4m x 2.4m = 3x3 0.8m slabs)
  const travertine = (() => {
    const size = 1024;
    const { canvas: cColor, ctx: gC } = makeCanvas(size, size);
    const { canvas: cRough, ctx: gR } = makeCanvas(size, size);
    const { canvas: cBump, ctx: gB } = makeCanvas(size, size);
    const rand = createSeededRandom(202);

    const grid = 2;
    const tile = size / grid;

    gC.fillStyle = '#ddd5c7';
    gC.fillRect(0, 0, size, size);
    gR.fillStyle = 'rgb(150,150,150)';
    gR.fillRect(0, 0, size, size);
    gB.fillStyle = 'rgb(165,165,165)';
    gB.fillRect(0, 0, size, size);

    for (let gy = 0; gy < grid; gy++) {
      for (let gx = 0; gx < grid; gx++) {
        const x = gx * tile;
        const y = gy * tile;
        const delta = (rand() - 0.5) * 10;
        const r = Math.round(218 + delta);
        const g = Math.round(210 + delta);
        const b = Math.round(196 + delta);

        gC.fillStyle = `rgb(${r},${g},${b})`;
        gC.fillRect(x + 2, y + 2, tile - 4, tile - 4);

        // Soft linear travertine sedimentary veining
        for (let v = 0; v < 45; v++) {
          const vy = y + rand() * tile;
          const vh = 2 + rand() * 10;
          const shade = (rand() - 0.5) * 14;
          gC.fillStyle = `rgba(${Math.round(r + shade)},${Math.round(g + shade)},${Math.round(b + shade)},0.25)`;
          gC.fillRect(x + 2, vy, tile - 4, vh);
        }

        // Faint natural stone mottling
        for (let m = 0; m < 120; m++) {
          const mx = x + 4 + rand() * (tile - 8);
          const my = y + 4 + rand() * (tile - 8);
          const rad = 4 + rand() * 18;
          const grad = gC.createRadialGradient(mx, my, 0, mx, my, rad);
          grad.addColorStop(0, 'rgba(182, 170, 152, 0.08)');
          grad.addColorStop(1, 'rgba(182, 170, 152, 0)');
          gC.fillStyle = grad;
          gC.beginPath();
          gC.arc(mx, my, rad, 0, Math.PI * 2);
          gC.fill();

          const rv = Math.round(135 + rand() * 45);
          gR.fillStyle = `rgba(${rv},${rv},${rv},0.22)`;
          gR.fillRect(mx - rad * 0.5, my - 2, rad, 4);
        }

        // Hairline architectural stone joints
        gC.fillStyle = 'rgba(148, 138, 124, 0.55)';
        gC.fillRect(x, y, tile, 3);
        gC.fillRect(x, y, 3, tile);

        gB.fillStyle = 'rgb(90,90,90)';
        gB.fillRect(x, y, tile, 3);
        gB.fillRect(x, y, 3, tile);
      }
    }

    return new THREE.MeshStandardMaterial({
      map: toTiledTexture(cColor, { color: true, anisotropy: maxAniso }),
      roughnessMap: toTiledTexture(cRough, { anisotropy: maxAniso }),
      bumpMap: toTiledTexture(cBump, { anisotropy: maxAniso }),
      bumpScale: 0.006,
      roughness: 0.52,
      metalness: 0.03,
    });
  })();

  // 3. Venetian Gallery Limewash Plaster Walls (warm gallery off-white)
  const plasterWall = (() => {
    const size = 512;
    const { canvas: cColor, ctx: gC } = makeCanvas(size, size);
    const { canvas: cBump, ctx: gB } = makeCanvas(size, size);
    const rand = createSeededRandom(303);

    gC.fillStyle = '#ece7de';
    gC.fillRect(0, 0, size, size);
    gB.fillStyle = 'rgb(128,128,128)';
    gB.fillRect(0, 0, size, size);

    for (let i = 0; i < 240; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const rad = 28 + rand() * 75;
      const light = rand() > 0.5 ? 248 : 222;
      const grad = gC.createRadialGradient(x, y, 0, x, y, rad);
      grad.addColorStop(0, `rgba(${light},${light - 4},${light - 10},0.065)`);
      grad.addColorStop(1, 'rgba(236,231,222,0)');
      gC.fillStyle = grad;
      gC.beginPath();
      gC.arc(x, y, rad, 0, Math.PI * 2);
      gC.fill();

      const bVal = rand() > 0.5 ? 145 : 112;
      gB.fillStyle = `rgba(${bVal},${bVal},${bVal},0.12)`;
      gB.beginPath();
      gB.arc(x, y, rad * 0.45, 0, Math.PI * 2);
      gB.fill();
    }

    return new THREE.MeshStandardMaterial({
      map: toTiledTexture(cColor, { color: true, anisotropy: maxAniso }),
      bumpMap: toTiledTexture(cBump, { anisotropy: maxAniso }),
      bumpScale: 0.003,
      roughness: 0.9,
      metalness: 0.0,
    });
  })();

  // 4. Matte Acoustic Gallery Ceiling
  const ceiling = new THREE.MeshStandardMaterial({
    color: 0xf1ede5,
    roughness: 0.94,
    metalness: 0.0,
  });

  // 5. Brushed Dark Architectural Bronze (baseboards, track rails, portal reveals)
  const bronze = new THREE.MeshStandardMaterial({
    color: 0x26211c,
    roughness: 0.36,
    metalness: 0.78,
  });

  // 6. Champagne Brushed Brass (frame style & threshold floor strips)
  const brass = new THREE.MeshStandardMaterial({
    color: 0xc2a673,
    roughness: 0.28,
    metalness: 0.88,
  });

  // 7. Smoked Oak Furniture / Louvers / Frames
  const smokedOak = (() => {
    const size = 512;
    const { canvas, ctx } = makeCanvas(size, size);
    const rand = createSeededRandom(404);
    ctx.fillStyle = '#4f3d2d';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 160; i++) {
      const y = rand() * size;
      const h = 1 + rand() * 3;
      const c = rand() > 0.5 ? 'rgba(92,72,54,0.28)' : 'rgba(42,32,24,0.28)';
      ctx.fillStyle = c;
      ctx.fillRect(0, y, size, h);
    }
    return new THREE.MeshStandardMaterial({
      map: toTiledTexture(canvas, { color: true, anisotropy: maxAniso }),
      roughness: 0.58,
      metalness: 0.04,
    });
  })();

  // 8. Natural White Oak (picture frames)
  const oakFrame = (() => {
    const size = 256;
    const { canvas, ctx } = makeCanvas(size, size);
    const rand = createSeededRandom(505);
    ctx.fillStyle = '#b99971';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 90; i++) {
      const y = rand() * size;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(155,124,88,0.28)' : 'rgba(204,174,136,0.22)';
      ctx.fillRect(0, y, size, 1 + rand() * 2.5);
    }
    return new THREE.MeshStandardMaterial({
      map: toTiledTexture(canvas, { color: true, anisotropy: maxAniso }),
      roughness: 0.52,
      metalness: 0.03,
    });
  })();

  // 9. Dark Walnut (picture frames)
  const walnutFrame = new THREE.MeshStandardMaterial({
    color: 0x33241a,
    roughness: 0.44,
    metalness: 0.06,
  });

  // 10. Matte Anodized Charcoal Aluminum (picture frames & spotlight heads)
  const matteBlack = new THREE.MeshStandardMaterial({
    color: 0x1a1918,
    roughness: 0.42,
    metalness: 0.45,
  });

  // 11. Cotton Archival Mat Board (passe-partout)
  const matBoard = new THREE.MeshStandardMaterial({
    color: 0xf4efe5,
    roughness: 0.92,
    metalness: 0.0,
  });

  // 12. Subtle Museum Glazing Glass
  const galleryGlass = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.075,
    roughness: 0.06,
    metalness: 0.0,
    reflectivity: 0.75,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    depthWrite: false,
  });

  // 13. Luminous Skylight Diffuser Panel
  const skylightGlow = new THREE.MeshBasicMaterial({
    color: 0xfff8ec,
  });

  // 14. Parabolic Gallery Spotlight Wall-Wash Decal Texture
  const wallWashTexture = (() => {
    const size = 512;
    const { canvas, ctx } = makeCanvas(size, size);
    // Soft parabolic gallery beam pool centered horizontally, brighter near upper-center
    const grad = ctx.createRadialGradient(size * 0.5, size * 0.42, size * 0.04, size * 0.5, size * 0.48, size * 0.5);
    grad.addColorStop(0.0, 'rgba(255, 240, 214, 0.42)');
    grad.addColorStop(0.38, 'rgba(255, 232, 198, 0.20)');
    grad.addColorStop(0.72, 'rgba(255, 224, 184, 0.06)');
    grad.addColorStop(1.0, 'rgba(255, 224, 184, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  })();

  // 15. Soft Ambient Occlusion / Contact Shadow Decal Texture
  const shadowDecalTexture = (() => {
    const size = 256;
    const { canvas, ctx } = makeCanvas(size, size);
    const grad = ctx.createRadialGradient(size * 0.5, size * 0.5, size * 0.14, size * 0.5, size * 0.5, size * 0.5);
    grad.addColorStop(0.0, 'rgba(12, 10, 8, 0.48)');
    grad.addColorStop(0.55, 'rgba(12, 10, 8, 0.20)');
    grad.addColorStop(1.0, 'rgba(12, 10, 8, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  })();

  return {
    oak,
    travertine,
    plasterWall,
    ceiling,
    bronze,
    brass,
    smokedOak,
    oakFrame,
    walnutFrame,
    matteBlack,
    matBoard,
    galleryGlass,
    skylightGlow,
    wallWashTexture,
    shadowDecalTexture,
  };
}
