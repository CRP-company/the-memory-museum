import * as THREE from 'three';

/**
 * Raycasts from the center of the viewport to detect interactive photographs
 * within comfortable museum viewing distance, honoring wall occlusion and facing angle.
 */
export class InteractionManager {
  constructor(camera, raycastTargets, occluders = [], { maxDistance = 5.2, onTargetChange } = {}) {
    this.camera = camera;
    this.raycastTargets = raycastTargets;
    this.allTargets = [...raycastTargets, ...occluders];
    this.maxDistance = maxDistance;
    this.onTargetChange = onTargetChange;

    this.raycaster = new THREE.Raycaster();
    this.raycaster.far = maxDistance;
    this.centerNdc = new THREE.Vector2(0, 0);
    this.lookDir = new THREE.Vector3();

    this.currentTarget = null;
  }

  update(enabled) {
    if (!enabled || this.raycastTargets.length === 0) {
      if (this.currentTarget !== null) {
        this.currentTarget = null;
        this.onTargetChange?.(null);
      }
      return;
    }

    this.raycaster.setFromCamera(this.centerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.allTargets, false);

    let nextTarget = null;
    if (hits.length > 0) {
      const entry = hits[0].object.userData?.photoEntry;
      if (entry) {
        this.camera.getWorldDirection(this.lookDir);
        const frontFacingDot = this.lookDir.dot(entry.wallNormal);
        if (frontFacingDot < -0.15) {
          nextTarget = entry;
        }
      }
    }

    if (nextTarget !== this.currentTarget) {
      this.currentTarget = nextTarget;
      this.onTargetChange?.(nextTarget);
    }
  }
}
