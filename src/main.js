import * as THREE from 'three';
import { INTRO_CAMERA_ORBIT, PLAYER_SPAWN } from './config/museumLayout.js';
import { PHOTOS } from './config/photos.js';
import { SceneManager } from './core/SceneManager.js';
import { AssetLoader } from './core/AssetLoader.js';
import { createMaterialLibrary } from './museum/ProceduralTextures.js';
import { MuseumBuilder } from './museum/MuseumBuilder.js';
import { LightingRig } from './museum/LightingRig.js';
import { PhotoFrameSystem } from './museum/PhotoFrameSystem.js';
import { GreenerySystem } from './museum/GreenerySystem.js';
import { CollisionSystem } from './player/CollisionSystem.js';
import { PlayerController } from './player/PlayerController.js';
import { InteractionManager } from './interaction/InteractionManager.js';
import { AudioManager } from './audio/AudioManager.js';
import { IntroOverlay } from './ui/IntroOverlay.js';
import { PhotoViewer } from './ui/PhotoViewer.js';
import { HudManager } from './ui/HudManager.js';

const STATE = {
  LOADING: 'loading',
  INTRO: 'intro',
  EXPLORING: 'exploring',
  PAUSED: 'paused',
  VIEWING: 'viewing',
};

async function bootstrap() {
  const container = document.getElementById('museum-canvas-container');
  const sceneManager = new SceneManager(container);
  const audioManager = new AudioManager();

  let appState = STATE.LOADING;
  let introTime = 0;
  let hasEnteredOnce = false;
  let transitionProgress = 1;
  const transitionFromPos = new THREE.Vector3();
  const transitionFromLook = new THREE.Vector3();

  // Initialize UI controllers
  const introOverlay = new IntroOverlay({
    onEnter: () => enterMuseum(),
  });

  const hudManager = new HudManager({
    audioManager,
    onResume: () => resumeMuseum(),
  });

  const photoViewer = new PhotoViewer({
    onClose: () => {
      audioManager.playInteract(false);
      resumeMuseum();
    },
    onNavigate: () => {
      audioManager.playInteract(true);
    },
  });

  // Load photograph assets with progress updates
  introOverlay.setProgress(0.08, 'Preparing architectural spaces…');
  const assetLoader = new AssetLoader(sceneManager.renderer);
  const loadedAssets = await assetLoader.loadPhotos(PHOTOS, (fraction, label) => {
    introOverlay.setProgress(0.12 + fraction * 0.78, label);
  });

  // Build museum architecture, lighting, and photograph frames
  introOverlay.setProgress(0.94, 'Setting warm gallery lighting…');
  const materials = createMaterialLibrary(sceneManager.renderer);
  const collisionSystem = new CollisionSystem(0.42);
  const museumBuilder = new MuseumBuilder(sceneManager.scene, materials, collisionSystem);
  const { roomZones, hangableWalls, occluders } = museumBuilder.build();

  const greenerySystem = new GreenerySystem(sceneManager.scene, collisionSystem);
  greenerySystem.build();

  const lightingRig = new LightingRig(sceneManager.scene);
  const photoSystem = new PhotoFrameSystem(
    sceneManager.scene,
    materials,
    hangableWalls,
    lightingRig
  );
  const { interactiveFrames, raycastTargets } = photoSystem.buildAll(PHOTOS, loadedAssets);
  photoViewer.setCatalog(interactiveFrames);

  // Player controller & gaze interaction
  const playerController = new PlayerController(
    sceneManager.camera,
    sceneManager.renderer.domElement,
    collisionSystem,
    roomZones,
    {
      onFootstep: (floorMat) => audioManager.playFootstep(floorMat),
      onPointerLockChange: (isLocked) => {
        if (playerController.isTouchDevice) return;
        if (!isLocked && appState === STATE.EXPLORING) {
          appState = STATE.PAUSED;
          playerController.setEnabled(false);
          hudManager.setPointerLockHint(false);
          const room = playerController.getCurrentRoom();
          hudManager.showPauseMenu(room?.name);
        } else if (isLocked && (appState === STATE.PAUSED || appState === STATE.EXPLORING)) {
          appState = STATE.EXPLORING;
          playerController.setEnabled(true);
          hudManager.setPointerLockHint(false);
          hudManager.showExploringHud(false);
        }
      },
    }
  );

  const interactionManager = new InteractionManager(
    sceneManager.camera,
    raycastTargets,
    occluders,
    {
      maxDistance: 5.2,
      onTargetChange: (entry) => {
        if (appState === STATE.EXPLORING) {
          hudManager.setInteractTarget(entry);
        }
      },
    }
  );

  const touchControlsEl = document.getElementById('touch-controls');
  const touchInspectBtn = document.getElementById('touch-inspect');
  const setTouchControlsActive = (active) => {
    if (!playerController.isTouchDevice) return;
    touchControlsEl.classList.toggle('is-active', active);
  };

  if (playerController.isTouchDevice) {
    touchControlsEl.classList.add('is-supported');

    for (const button of touchControlsEl.querySelectorAll('[data-touch-move]')) {
      const direction = button.dataset.touchMove;
      const press = (e) => {
        e.preventDefault();
        button.setPointerCapture?.(e.pointerId);
        playerController.setTouchMove(direction, true);
      };
      const release = (e) => {
        e.preventDefault?.();
        playerController.setTouchMove(direction, false);
      };
      button.addEventListener('pointerdown', press);
      button.addEventListener('pointerup', release);
      button.addEventListener('pointercancel', release);
      button.addEventListener('pointerleave', release);
      button.addEventListener('touchstart', press, { passive: false });
      button.addEventListener('touchend', release, { passive: false });
      button.addEventListener('touchcancel', release, { passive: false });
    }

    const lookLeftBtn = document.getElementById('touch-look-left');
    const lookRightBtn = document.getElementById('touch-look-right');
    lookLeftBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      playerController.nudgeLook(-1);
    });
    lookRightBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      playerController.nudgeLook(1);
    });
    for (const button of [lookLeftBtn, lookRightBtn]) {
      button.addEventListener('pointerup', () => playerController.nudgeLook(0));
      button.addEventListener('pointercancel', () => playerController.nudgeLook(0));
      button.addEventListener('pointerleave', () => playerController.nudgeLook(0));
    }

    touchInspectBtn.addEventListener('click', (e) => {
      e.preventDefault();
      openActivePhotograph();
    });
  }

  function enterMuseum() {
    if (appState !== STATE.INTRO) return;
    audioManager.init();
    introOverlay.hideIntro();

    // Smooth camera glide from intro preview pose to Entrance Foyer spawn
    transitionFromPos.copy(sceneManager.camera.position);
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(sceneManager.camera.quaternion);
    transitionFromLook.copy(sceneManager.camera.position).add(forward.multiplyScalar(5));
    transitionProgress = 0;

    appState = STATE.EXPLORING;
    playerController.setEnabled(true);
    setTouchControlsActive(true);
    playerController.requestPointerLock();
    hudManager.showExploringHud(!hasEnteredOnce);
    hudManager.setPointerLockHint(!playerController.isTouchDevice && !playerController.isLocked);
    hasEnteredOnce = true;

    const startRoom = playerController.getCurrentRoom();
    if (startRoom) hudManager.updateRoom(startRoom);
  }

  function resumeMuseum() {
    if (appState === STATE.INTRO || appState === STATE.LOADING) return;
    appState = STATE.EXPLORING;
    playerController.setEnabled(true);
    setTouchControlsActive(true);
    playerController.requestPointerLock();
    hudManager.showExploringHud(false);
    hudManager.setPointerLockHint(!playerController.isTouchDevice && !playerController.isLocked);
  }

  function openActivePhotograph() {
    const target = interactionManager.currentTarget;
    if (!target || appState !== STATE.EXPLORING) return;

    appState = STATE.VIEWING;
    playerController.setEnabled(false);
    setTouchControlsActive(false);
    playerController.exitPointerLock();
    hudManager.hideAll();
    audioManager.playInteract(true);
    photoViewer.open(target);
  }

  // Input listeners for photo interaction, canvas click-to-resume, and audio mute
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyM' && appState !== STATE.LOADING) {
      audioManager.toggleMute();
      hudManager.syncMuteState();
    } else if (e.code === 'KeyE' && appState === STATE.EXPLORING && !e.repeat) {
      openActivePhotograph();
    }
  });

  sceneManager.renderer.domElement.addEventListener('click', (e) => {
    if (e.button !== 0) return;
    if (appState === STATE.EXPLORING) {
      if (playerController.isLocked) {
        if (interactionManager.currentTarget) {
          openActivePhotograph();
        }
      } else if (!playerController.dragMoved) {
        if (interactionManager.currentTarget) {
          openActivePhotograph();
        } else {
          playerController.requestPointerLock();
        }
      }
    } else if (appState === STATE.PAUSED) {
      resumeMuseum();
    }
  });

  // Complete loading & show Intro over live 3D museum preview
  introOverlay.setProgress(1, 'Exhibition ready.');
  appState = STATE.INTRO;
  window.setTimeout(() => {
    introOverlay.showIntro();
  }, 260);

  // Main animation loop
  const clock = new THREE.Clock();
  const spawnPos = new THREE.Vector3(PLAYER_SPAWN.x, PLAYER_SPAWN.y, PLAYER_SPAWN.z);
  const spawnLook = new THREE.Vector3(0, PLAYER_SPAWN.y, -2.0);
  const tempLook = new THREE.Vector3();

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.1);

    if (appState === STATE.INTRO) {
      introTime += dt * INTRO_CAMERA_ORBIT.speed;
      const cx = INTRO_CAMERA_ORBIT.center.x + Math.sin(introTime) * INTRO_CAMERA_ORBIT.swayX;
      const cz = INTRO_CAMERA_ORBIT.baseZ + Math.cos(introTime * 0.8) * INTRO_CAMERA_ORBIT.swayZ;
      sceneManager.camera.position.set(cx, INTRO_CAMERA_ORBIT.height, cz);
      sceneManager.camera.lookAt(
        INTRO_CAMERA_ORBIT.center.x,
        INTRO_CAMERA_ORBIT.center.y,
        INTRO_CAMERA_ORBIT.center.z
      );
    } else if (transitionProgress < 1) {
      transitionProgress = Math.min(1, transitionProgress + dt * 1.15);
      const ease = 1 - Math.pow(1 - transitionProgress, 3);
      sceneManager.camera.position.lerpVectors(transitionFromPos, spawnPos, ease);
      tempLook.lerpVectors(transitionFromLook, spawnLook, ease);
      sceneManager.camera.lookAt(tempLook);
      if (transitionProgress >= 1) {
        playerController.syncCamera();
      }
    } else {
      playerController.update(dt);
      const isExploring = appState === STATE.EXPLORING;
      interactionManager.update(isExploring);

      if (isExploring) {
        hudManager.setPointerLockHint(!playerController.isLocked);
        const room = playerController.getCurrentRoom();
        if (room) hudManager.updateRoom(room);
      }
    }

    lightingRig.update(sceneManager.camera.position, dt);
    sceneManager.render();
  }

  animate();
}

bootstrap();
