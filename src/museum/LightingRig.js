import * as THREE from 'three';

/**
 * Architectural lighting rig:
 * - Warm museum skylight bounce (Hemisphere + Ambient + shadow-casting Key Light)
 * - Soft architectural room fills across entrance, corridors, and side wings
 * - Dynamic pool of 4 real SpotLights that smoothly track the closest artworks
 *   to provide live specular highlights on frames and museum glazing without
 *   exceeding GPU shader/shadow limits.
 */
export class LightingRig {
  constructor(scene) {
    this.scene = scene;
    this.artworkTargets = [];
    this.spotPool = [];

    this.#setupBaseLights();
    this.#setupDynamicSpotPool(4);
  }

  #setupBaseLights() {
    const hemi = new THREE.HemisphereLight(0xfff8f1, 0xb5aa99, 0.76);
    this.scene.add(hemi);

    const ambient = new THREE.AmbientLight(0xfff2e5, 0.29);
    this.scene.add(ambient);

    // Primary skylight directional light casting architectural shadows in the Main Hall
    const keyLight = new THREE.DirectionalLight(0xfff0df, 0.98);
    keyLight.position.set(5.5, 13.5, 4.8);
    keyLight.target.position.set(0, 0, -0.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 32;
    keyLight.shadow.camera.left = -13;
    keyLight.shadow.camera.right = 13;
    keyLight.shadow.camera.top = 13;
    keyLight.shadow.camera.bottom = -13;
    keyLight.shadow.bias = -0.00035;
    keyLight.shadow.normalBias = 0.025;
    this.scene.add(keyLight);
    this.scene.add(keyLight.target);

    // Architectural room fills (intensity tuned for physically plausible light decay)
    const roomFills = [
      { x: 0, y: 3.9, z: 12.0, color: 0xfff0e2, intensity: 4.4, distance: 12, decay: 1.5 },
      { x: 0, y: 4.9, z: -0.4, color: 0xfff0e2, intensity: 7.2, distance: 18, decay: 1.45 },
      { x: -12.0, y: 3.4, z: 0, color: 0xffeadb, intensity: 2.2, distance: 8.5, decay: 1.6 },
      { x: 12.0, y: 3.4, z: 0, color: 0xffeadb, intensity: 2.2, distance: 8.5, decay: 1.6 },
      { x: -20.0, y: 4.3, z: 0, color: 0xfff0e2, intensity: 7.2, distance: 16, decay: 1.45 },
      { x: 20.0, y: 4.3, z: 0, color: 0xfff0e2, intensity: 7.2, distance: 16, decay: 1.45 },
    ];

    for (const f of roomFills) {
      const pt = new THREE.PointLight(f.color, f.intensity, f.distance, f.decay);
      pt.position.set(f.x, f.y, f.z);
      this.scene.add(pt);
    }
  }

  #setupDynamicSpotPool(count) {
    for (let i = 0; i < count; i++) {
      const spot = new THREE.SpotLight(0xffead5, 0, 8.5, Math.PI / 5.2, 0.68, 1.35);
      spot.castShadow = false;
      this.scene.add(spot);
      this.scene.add(spot.target);
      this.spotPool.push({
        light: spot,
        assignedId: null,
        targetIntensity: 0,
      });
    }
  }

  /**
   * Registers an artwork's light position and focus center for the dynamic spotlight pool.
   */
  registerArtworkLight({ id, lightPos, targetPos, intensity = 5.2 }) {
    this.artworkTargets.push({
      id,
      lightPos: lightPos.clone(),
      targetPos: targetPos.clone(),
      intensity,
    });
  }

  /**
   * Updates the nearest dynamic spotlights smoothly based on player/camera position.
   */
  update(cameraPosition, dt) {
    if (this.artworkTargets.length === 0) return;

    const sorted = this.artworkTargets
      .map((item) => ({
        item,
        distSq: cameraPosition.distanceToSquared(item.targetPos),
      }))
      .sort((a, b) => a.distSq - b.distSq)
      .slice(0, this.spotPool.length);

    const smooth = Math.min(1, dt * 6);

    for (let i = 0; i < this.spotPool.length; i++) {
      const slot = this.spotPool[i];
      const entry = sorted[i];
      if (!entry) {
        slot.light.intensity += (0 - slot.light.intensity) * smooth;
        continue;
      }

      const { item } = entry;
      if (slot.assignedId !== item.id) {
        slot.assignedId = item.id;
        slot.light.position.copy(item.lightPos);
        slot.light.target.position.copy(item.targetPos);
        slot.light.target.updateMatrixWorld();
      }
      slot.light.intensity += (item.intensity - slot.light.intensity) * smooth;
    }
  }
}
