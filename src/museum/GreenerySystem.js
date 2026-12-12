import * as THREE from 'three';

const LEAF_COLORS = [0x52654d, 0x66765a, 0x405644, 0x778563];
const POT_COLORS = [0xe8e0d3, 0xc5b7a3, 0x55544f];

const LEAF_GEOMETRIES = {
  oval: createLeafGeometry('oval'),
  monstera: createLeafGeometry('monstera'),
  blade: createLeafGeometry('blade'),
};

const PETIOLE_GEOMETRY = new THREE.CylinderGeometry(0.55, 1, 1, 5);

function createLeafGeometry(shape) {
  const lengthSegments = 24;
  const widthSegments = 12;
  const positions = [];
  const indices = [];

  for (let i = 0; i <= lengthSegments; i++) {
    const t = i / lengthSegments;
    for (let j = 0; j <= widthSegments; j++) {
      const across = (j / widthSegments) * 2 - 1;
      const taper =
        shape === 'blade'
          ? Math.sin(Math.PI * t) ** 0.6
          : Math.sin(Math.PI * t) ** (shape === 'monstera' ? 0.7 : 0.88);
      const lobes = shape === 'monstera' ? 0.88 + 0.12 * Math.cos(t * Math.PI * 6) : 1;
      const halfWidth = (shape === 'blade' ? 0.18 : 0.5) * taper * lobes;
      const ridge = (1 - Math.abs(across)) * Math.sin(Math.PI * t) * 0.065;
      const curl = -(t * t) * 0.055;
      positions.push(across * halfWidth, t, ridge + curl);
    }
  }

  const isFenestration = (t, across) => {
    if (shape !== 'monstera') return false;
    return [-0.56, 0.56].some((center) =>
      [[0.43, 0.095], [0.62, 0.105]].some(
        ([centerT, radiusT]) =>
          ((across - center) / 0.17) ** 2 + ((t - centerT) / radiusT) ** 2 < 1
      )
    );
  };

  for (let i = 0; i < lengthSegments; i++) {
    for (let j = 0; j < widthSegments; j++) {
      const t = (i + 0.5) / lengthSegments;
      const across = ((j + 0.5) / widthSegments) * 2 - 1;
      if (isFenestration(t, across)) continue;

      const a = i * (widthSegments + 1) + j;
      const b = a + widthSegments + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function createLeafMaterials() {
  return LEAF_COLORS.map(
    (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.72, side: THREE.DoubleSide })
  );
}

function makePotGeometry(height, radius) {
  return new THREE.LatheGeometry(
    [
      new THREE.Vector2(radius * 0.68, 0),
      new THREE.Vector2(radius * 0.84, height * 0.08),
      new THREE.Vector2(radius * 0.96, height * 0.82),
      new THREE.Vector2(radius, height * 0.91),
      new THREE.Vector2(radius * 0.92, height * 0.95),
      new THREE.Vector2(radius * 0.84, height * 0.9),
      new THREE.Vector2(radius * 0.78, height * 0.2),
      new THREE.Vector2(0, height * 0.2),
    ],
    16
  );
}

function addStem(group, start, end, radius, material) {
  const direction = new THREE.Vector3().subVectors(end, start);
  const stem = new THREE.Mesh(PETIOLE_GEOMETRY, material);
  stem.position.copy(start).add(end).multiplyScalar(0.5);
  stem.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize());
  stem.scale.set(radius, direction.length(), radius);
  stem.castShadow = false;
  group.add(stem);
}

function addLeaf(group, { shape = 'oval', start, direction, length, width, material }) {
  const leaf = new THREE.Mesh(LEAF_GEOMETRIES[shape], material);
  const normalizedDirection = direction.clone().normalize();
  leaf.position.copy(start);
  leaf.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normalizedDirection);
  leaf.scale.set(width, length, width);
  leaf.castShadow = false;
  leaf.receiveShadow = false;
  group.add(leaf);
}

function buildFiddleLeafFig(group, baseY, height, materials, seed = 0) {
  const trunkHeight = height * 0.52;
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(height * 0.023, height * 0.04, trunkHeight, 8),
    materials.bark
  );
  trunk.position.y = baseY + trunkHeight / 2;
  trunk.castShadow = true;
  group.add(trunk);

  for (let i = 0; i < 9; i++) {
    const angle = (i / 9) * Math.PI * 2 + seed;
    const start = new THREE.Vector3(
      Math.cos(angle) * height * 0.06,
      baseY + trunkHeight * (0.53 + (i % 3) * 0.14),
      Math.sin(angle) * height * 0.06
    );
    const direction = new THREE.Vector3(
      Math.cos(angle) * (0.72 + (i % 3) * 0.08),
      0.34 + (i % 3) * 0.08,
      Math.sin(angle) * (0.72 + (i % 3) * 0.08)
    );
    const length = height * (0.25 + (i % 3) * 0.025);
    const end = start.clone().add(direction.clone().normalize().multiplyScalar(length * 0.3));
    addStem(group, start, end, height * 0.009, materials.bark);
    addLeaf(group, {
      shape: 'oval',
      start: end,
      direction,
      length,
      width: length * 0.68,
      material: materials.leaves[i % materials.leaves.length],
    });
  }
}

function buildMonstera(group, baseY, height, materials, seed = 0) {
  const stemHeight = height * 0.38;
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(height * 0.03, height * 0.045, stemHeight, 8),
    materials.bark
  );
  stem.position.y = baseY + stemHeight / 2;
  stem.castShadow = true;
  group.add(stem);

  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + seed;
    const heightOffset = height * (0.12 + (i % 4) * 0.075);
    const start = new THREE.Vector3(
      Math.cos(angle) * height * 0.1,
      baseY + heightOffset,
      Math.sin(angle) * height * 0.1
    );
    const direction = new THREE.Vector3(
      Math.cos(angle) * (0.65 + (i % 2) * 0.12),
      0.48 + (i % 3) * 0.08,
      Math.sin(angle) * (0.65 + (i % 2) * 0.12)
    );
    const length = height * (0.34 + (i % 3) * 0.025);
    const end = start.clone().add(direction.clone().normalize().multiplyScalar(length * 0.25));
    addStem(group, start, end, height * 0.01, materials.bark);
    addLeaf(group, {
      shape: 'monstera',
      start: end,
      direction,
      length,
      width: length * 0.86,
      material: materials.leaves[i % materials.leaves.length],
    });
  }
}

function buildSnakePlant(group, baseY, height, materials, seed = 0) {
  for (let i = 0; i < 9; i++) {
    const angle = (i / 9) * Math.PI * 2 + seed;
    const direction = new THREE.Vector3(
      Math.cos(angle) * (0.18 + (i % 3) * 0.07),
      0.92,
      Math.sin(angle) * (0.18 + (i % 3) * 0.07)
    );
    const length = height * (0.62 + (i % 4) * 0.085);
    addLeaf(group, {
      shape: 'blade',
      start: new THREE.Vector3(0, baseY + height * 0.03, 0),
      direction,
      length,
      width: height * 0.2,
      material: materials.leaves[i % materials.leaves.length],
    });
  }
}

const FLOOR_PLANTS = [
  { x: -2.62, z: 14.62, species: 'snake', potRadius: 0.26, potHeight: 0.36, plantHeight: 0.78, seed: 0.3 },
  { x: 2.62, z: 14.62, species: 'snake', potRadius: 0.26, potHeight: 0.36, plantHeight: 0.78, seed: 1.1 },
  { x: -7.35, z: 6.35, species: 'fig', potRadius: 0.38, potHeight: 0.48, plantHeight: 1.62, seed: 0.2 },
  { x: 7.35, z: 6.35, species: 'monstera', potRadius: 0.38, potHeight: 0.48, plantHeight: 1.5, seed: 0.6 },
  { x: -16.35, z: -4.15, species: 'monstera', potRadius: 0.32, potHeight: 0.43, plantHeight: 1.28, seed: 0.5 },
  { x: -16.35, z: 4.15, species: 'fig', potRadius: 0.32, potHeight: 0.43, plantHeight: 1.32, seed: 0.9 },
  { x: 16.35, z: -4.15, species: 'fig', potRadius: 0.32, potHeight: 0.43, plantHeight: 1.32, seed: 0.2 },
  { x: 16.35, z: 4.15, species: 'monstera', potRadius: 0.32, potHeight: 0.43, plantHeight: 1.28, seed: 1.1 },
];

/**
 * Adds low-poly, reusable procedural plants without changing the museum layout.
 */
export class GreenerySystem {
  constructor(scene, collisionSystem) {
    this.scene = scene;
    this.collisionSystem = collisionSystem;
    this.root = new THREE.Group();
    this.root.name = 'MuseumGreenery';
    this.scene.add(this.root);

    this.leafMaterials = createLeafMaterials();
    this.potMaterials = POT_COLORS.map(
      (color, index) =>
        new THREE.MeshStandardMaterial({
          color,
          roughness: index === 2 ? 0.78 : 0.48,
          metalness: 0.015,
        })
    );
    this.soilMaterial = new THREE.MeshStandardMaterial({ color: 0x39362f, roughness: 1 });
    this.barkMaterial = new THREE.MeshStandardMaterial({ color: 0x665342, roughness: 0.9 });
  }

  build() {
    FLOOR_PLANTS.forEach((plant, index) => this.#addPlant(plant, index));
  }

  #addPlant(plant, index) {
    const { x, z, species, potRadius, potHeight, plantHeight, seed = 0 } = plant;
    const pot = new THREE.Mesh(
      makePotGeometry(potHeight, potRadius),
      this.potMaterials[index % this.potMaterials.length]
    );
    pot.position.set(x, 0, z);
    pot.castShadow = true;
    pot.receiveShadow = true;
    this.root.add(pot);

    const soil = new THREE.Mesh(
      new THREE.CircleGeometry(potRadius * 0.79, 16),
      this.soilMaterial
    );
    soil.rotation.x = -Math.PI / 2;
    soil.position.set(x, potHeight * 0.9, z);
    this.root.add(soil);

    const foliage = new THREE.Group();
    foliage.position.set(x, 0, z);
    const materials = {
      bark: this.barkMaterial,
      leaves: this.leafMaterials,
    };
    const baseY = potHeight * 0.88;
    if (species === 'fig') {
      buildFiddleLeafFig(foliage, baseY, plantHeight, materials, seed);
    } else if (species === 'monstera') {
      buildMonstera(foliage, baseY, plantHeight, materials, seed);
    } else {
      buildSnakePlant(foliage, baseY, plantHeight, materials, seed);
    }
    this.root.add(foliage);

    const clearance = potRadius + 0.06;
    this.collisionSystem.addBox(
      x - clearance,
      x + clearance,
      z - clearance,
      z + clearance,
      `plant-pot:${species}`
    );
  }
}
