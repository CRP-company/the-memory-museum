/**
 * Resolves 2D horizontal circle-vs-AABB collisions so the visitor moves smoothly
 * along museum walls, partitions, and benches without clipping or corner snagging.
 */
export class CollisionSystem {
  constructor(playerRadius = 0.42) {
    this.playerRadius = playerRadius;
    /** @type {Array<{ minX: number, maxX: number, minZ: number, maxZ: number, tag: string }>} */
    this.colliders = [];
  }

  addBox(minX, maxX, minZ, maxZ, tag = 'obstacle') {
    this.colliders.push({ minX, maxX, minZ, maxZ, tag });
  }

  /**
   * Resolves position (x, z) against all registered colliders and returns safe coordinates.
   */
  resolve(x, z) {
    let px = x;
    let pz = z;
    const r = this.playerRadius;
    const rSq = r * r;

    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < this.colliders.length; i++) {
        const b = this.colliders[i];
        const cx = px < b.minX ? b.minX : px > b.maxX ? b.maxX : px;
        const cz = pz < b.minZ ? b.minZ : pz > b.maxZ ? b.maxZ : pz;

        const dx = px - cx;
        const dz = pz - cz;
        const distSq = dx * dx + dz * dz;

        if (distSq >= rSq) continue;

        if (distSq > 1e-8) {
          const dist = Math.sqrt(distSq);
          const push = r - dist;
          px += (dx / dist) * push;
          pz += (dz / dist) * push;
        } else {
          // Center inside AABB: push out along nearest face
          const dLeft = Math.abs(px - b.minX);
          const dRight = Math.abs(b.maxX - px);
          const dTop = Math.abs(pz - b.minZ);
          const dBottom = Math.abs(b.maxZ - pz);
          const m = Math.min(dLeft, dRight, dTop, dBottom);
          if (m === dLeft) px = b.minX - r;
          else if (m === dRight) px = b.maxX + r;
          else if (m === dTop) pz = b.minZ - r;
          else pz = b.maxZ + r;
        }
      }
    }

    return { x: px, z: pz };
  }
}
