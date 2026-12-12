import * as THREE from 'three';
import { EYE_HEIGHT, PLAYER_SPAWN } from '../config/museumLayout.js';

/**
 * First-person museum explorer with smooth damped WASD movement,
 * pointer-lock mouse look, collision resolution, and subtle footstep cadence.
 */
export class PlayerController {
  constructor(camera, domElement, collisionSystem, roomZones, { onFootstep, onPointerLockChange } = {}) {
    this.camera = camera;
    this.domElement = domElement;
    this.collisionSystem = collisionSystem;
    this.roomZones = roomZones;
    this.onFootstep = onFootstep;
    this.onPointerLockChange = onPointerLockChange;

    this.enabled = false;
    this.isLocked = false;
    this.isDragging = false;
    this.dragMoved = false;

    this.position = new THREE.Vector3(PLAYER_SPAWN.x, EYE_HEIGHT, PLAYER_SPAWN.z);
    this.yaw = PLAYER_SPAWN.yaw;
    this.pitch = PLAYER_SPAWN.pitch;

    this.velocity = new THREE.Vector3();
    this.walkSpeed = 3.1;
    this.briskSpeed = 4.6;
    this.mouseSensitivity = 0.0019;
    this.seated = false;
    this.seatTargetY = EYE_HEIGHT;
    this.touchMove = { forward: 0, strafe: 0 };
    this.touchDirections = new Set();
    this.touchLookX = 0;
    this.isTouchDevice =
      window.matchMedia('(pointer: coarse)').matches ||
      window.navigator.maxTouchPoints > 0 ||
      'ontouchstart' in window ||
      window.matchMedia('(max-width: 720px)').matches;

    this.strideDistance = 0;
    this.strideLength = 0.78;
    this.bobPhase = 0;

    this.keys = new Set();

    this.#bindEvents();
    this.syncCamera();
  }

  #onKeyDown;
  #onKeyUp;
  #onMouseMove;
  #onPointerLock;
  #onPointerLockError;
  #onBlur;
  #onTouchLookMove;
  #onTouchLookStart;
  #onTouchLookEnd;

  #bindEvents() {
    this.#onKeyDown = (e) => {
      this.keys.add(e.code);
    };

    this.#onKeyUp = (e) => {
      this.keys.delete(e.code);
    };

    this.#onMouseMove = (e) => {
      if (!this.enabled) return;
      if (!this.isLocked && !this.isDragging) return;
      if (this.isDragging && (Math.abs(e.movementX) > 1 || Math.abs(e.movementY) > 1)) {
        this.dragMoved = true;
      }
      this.yaw -= e.movementX * this.mouseSensitivity;
      this.pitch -= e.movementY * this.mouseSensitivity;
      const maxPitch = 1.28;
      this.pitch = Math.max(-maxPitch, Math.min(maxPitch, this.pitch));
    };

    const onMouseDown = (e) => {
      if (e.button === 0 && this.enabled && !this.isLocked) {
        this.isDragging = true;
        this.dragMoved = false;
      }
    };

    const onMouseUp = () => {
      this.isDragging = false;
    };

    this.#onPointerLock = () => {
      this.isLocked = document.pointerLockElement === this.domElement;
      if (!this.isLocked) {
        this.keys.clear();
      }
      this.onPointerLockChange?.(this.isLocked);
    };

    this.#onPointerLockError = () => {
      this.isLocked = false;
      this.onPointerLockChange?.(false);
    };

    this.#onBlur = () => {
      this.keys.clear();
    };

    this.#onTouchLookStart = (e) => {
      if (!this.enabled || e.touches.length !== 1) return;
      this.isDragging = true;
      this.dragMoved = false;
      this.touchLookLastX = e.touches[0].clientX;
      this.touchLookLastY = e.touches[0].clientY;
      e.preventDefault();
    };

    this.#onTouchLookMove = (e) => {
      if (!this.enabled || !this.isDragging || e.touches.length !== 1) return;
      const touch = e.touches[0];
      const dx = touch.clientX - this.touchLookLastX;
      const dy = touch.clientY - this.touchLookLastY;
      this.touchLookLastX = touch.clientX;
      this.touchLookLastY = touch.clientY;
      this.yaw -= dx * this.mouseSensitivity * 1.25;
      this.pitch -= dy * this.mouseSensitivity * 1.25;
      const maxPitch = 1.28;
      this.pitch = Math.max(-maxPitch, Math.min(maxPitch, this.pitch));
      this.dragMoved = Math.abs(dx) + Math.abs(dy) > 4;
      e.preventDefault();
    };

    this.#onTouchLookEnd = () => {
      this.isDragging = false;
    };

    window.addEventListener('keydown', this.#onKeyDown);
    window.addEventListener('keyup', this.#onKeyUp);
    window.addEventListener('mousemove', this.#onMouseMove);
    this.domElement.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('blur', this.#onBlur);
    document.addEventListener('pointerlockchange', this.#onPointerLock);
    document.addEventListener('pointerlockerror', this.#onPointerLockError);
    if (this.isTouchDevice) {
      this.domElement.addEventListener('touchstart', this.#onTouchLookStart, { passive: false });
      this.domElement.addEventListener('touchmove', this.#onTouchLookMove, { passive: false });
      this.domElement.addEventListener('touchend', this.#onTouchLookEnd);
      this.domElement.addEventListener('touchcancel', this.#onTouchLookEnd);
    }
    this.#onMouseDown = onMouseDown;
    this.#onMouseUp = onMouseUp;
  }

  #onMouseDown;
  #onMouseUp;

  setEnabled(enabled) {
    this.enabled = enabled;
    if (!enabled) {
      this.keys.clear();
      this.touchDirections.clear();
      this.touchMove.forward = 0;
      this.touchMove.strafe = 0;
      this.touchLookX = 0;
      this.velocity.set(0, 0, 0);
    }
  }

  setTouchMove(direction, pressed) {
    if (pressed) {
      this.touchDirections.add(direction);
    } else {
      this.touchDirections.delete(direction);
    }
    this.touchMove.forward =
      (this.touchDirections.has('forward') ? 1 : 0) -
      (this.touchDirections.has('backward') ? 1 : 0);
    this.touchMove.strafe =
      (this.touchDirections.has('right') ? 1 : 0) -
      (this.touchDirections.has('left') ? 1 : 0);
  }

  nudgeLook(direction) {
    this.touchLookX = direction;
  }

  requestPointerLock() {
    if (this.isTouchDevice) return;
    if (document.pointerLockElement !== this.domElement) {
      try {
        const result = this.domElement.requestPointerLock?.();
        if (result && typeof result.catch === 'function') {
          result.catch(() => {});
        }
      } catch {
        // Browsers may reject if not inside a direct user gesture
      }
    }
  }

  exitPointerLock() {
    if (this.isTouchDevice) return;
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
  }

  syncCamera() {
    this.camera.position.set(this.position.x, this.position.y, this.position.z);
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
  }

  /**
   * Finds which architectural zone (room/corridor) contains the player.
   */
  getCurrentRoom() {
    const { x, z } = this.position;
    for (const room of this.roomZones) {
      const b = room.bounds;
      if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ) {
        return room;
      }
    }
    return null;
  }

  update(dt) {
    if (!this.enabled) return;

    const clampedDt = Math.min(dt, 0.05);

    const forwardInput =
      (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
      (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0) +
      this.touchMove.forward;
    const strafeInput =
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0) +
      this.touchMove.strafe;

    if (this.touchLookX !== 0) {
      this.yaw -= this.touchLookX * clampedDt * 1.35;
    }

    const forwardVec = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const rightVec = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));

    const moveDir = new THREE.Vector3()
      .addScaledVector(forwardVec, forwardInput)
      .addScaledVector(rightVec, strafeInput);

    if (moveDir.lengthSq() > 0) {
      moveDir.normalize();
    }

    const isBrisk = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const speed = isBrisk ? this.briskSpeed : this.walkSpeed;
    const targetVx = moveDir.x * speed;
    const targetVz = moveDir.z * speed;

    const accel = moveDir.lengthSq() > 0 ? 11.5 : 13.0;
    const factor = 1 - Math.exp(-accel * clampedDt);
    this.velocity.x += (targetVx - this.velocity.x) * factor;
    this.velocity.z += (targetVz - this.velocity.z) * factor;

    const prevX = this.position.x;
    const prevZ = this.position.z;
    const nextX = prevX + this.velocity.x * clampedDt;
    const nextZ = prevZ + this.velocity.z * clampedDt;

    const resolved = this.collisionSystem.resolve(nextX, nextZ);
    this.position.x = resolved.x;
    this.position.z = resolved.z;

    const movedDist = Math.hypot(this.position.x - prevX, this.position.z - prevZ);

    // Subtle footstep rhythm and head bob
    if (movedDist > 0.002) {
      this.strideDistance += movedDist;
      this.bobPhase += (movedDist / this.strideLength) * Math.PI;
      if (this.strideDistance >= this.strideLength) {
        this.strideDistance -= this.strideLength;
        const room = this.getCurrentRoom();
        this.onFootstep?.(room?.floorMaterial || 'travertine');
      }
    } else {
      // Gently relax bob phase back to neutral standing eye level
      this.bobPhase += (Math.round(this.bobPhase / Math.PI) * Math.PI - this.bobPhase) * Math.min(1, clampedDt * 8);
    }

    const speedRatio = Math.min(1, Math.hypot(this.velocity.x, this.velocity.z) / this.walkSpeed);
    const bobOffset = Math.sin(this.bobPhase * 2) * 0.011 * speedRatio;

    // Sit on benches when close enough; release when no longer near one
    const room = this.getCurrentRoom();
    let nearBench = false;
    if (room) {
      for (const bench of (room.benches ?? [])) {
        if (Math.abs(this.position.x - bench.x) < 1.5 && Math.abs(this.position.z - bench.z) < 1.5) {
          nearBench = true;
          break;
        }
      }
    }
    this.seated = nearBench;

    if (this.seated) {
      // Seated: stay at the bench seat height and freeze horizontal movement
      this.seatTargetY = 0.44;
      this.position.y = 0.44;
      this.position.x = prevX;
      this.position.z = prevZ;
    } else {
      this.position.y = EYE_HEIGHT + bobOffset;
    }

    this.syncCamera();
  }

  dispose() {
    window.removeEventListener('keydown', this.#onKeyDown);
    window.removeEventListener('keyup', this.#onKeyUp);
    window.removeEventListener('mousemove', this.#onMouseMove);
    this.domElement.removeEventListener('mousedown', this.#onMouseDown);
    window.removeEventListener('mouseup', this.#onMouseUp);
    window.removeEventListener('blur', this.#onBlur);
    document.removeEventListener('pointerlockchange', this.#onPointerLock);
    document.removeEventListener('pointerlockerror', this.#onPointerLockError);
    if (this.isTouchDevice) {
      this.domElement.removeEventListener('touchstart', this.#onTouchLookStart);
      this.domElement.removeEventListener('touchmove', this.#onTouchLookMove);
      this.domElement.removeEventListener('touchend', this.#onTouchLookEnd);
      this.domElement.removeEventListener('touchcancel', this.#onTouchLookEnd);
    }
  }
}
