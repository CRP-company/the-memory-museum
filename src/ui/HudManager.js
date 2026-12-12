/**
 * Minimal in-museum HUD:
 * - Gaze reticle and subtle photograph interaction prompt
 * - Brief room-transition title banner
 * - Transient control hints on initial entry
 * - Pause / audio control overlay when pointer lock is released
 */
export class HudManager {
  constructor({ audioManager, onResume } = {}) {
    this.audioManager = audioManager;
    this.onResume = onResume;

    this.hudEl = document.getElementById('hud');
    this.reticleEl = document.getElementById('reticle');
    this.interactEl = document.getElementById('interact-prompt');
    this.interactTitleEl = document.getElementById('interact-prompt-title');
    this.hintsEl = document.getElementById('control-hints');
    this.pointerLockHintEl = document.getElementById('pointer-lock-hint');
    this.roomIndicatorEl = document.getElementById('room-indicator');
    this.roomLabelEl = document.getElementById('room-indicator-label');

    this.pauseEl = document.getElementById('pause-overlay');
    this.pauseRoomEl = document.getElementById('pause-room-name');
    this.resumeBtn = document.getElementById('resume-museum-btn');
    this.muteBtn = document.getElementById('mute-toggle-btn');
    this.volumeSlider = document.getElementById('volume-slider');

    this.lastRoomId = null;
    this.roomBannerTimer = null;
    this.hintsTimer = null;

    this.#bindEvents();
  }

  #bindEvents() {
    this.resumeBtn.addEventListener('click', () => {
      this.onResume?.();
    });

    this.muteBtn.addEventListener('click', () => {
      const muted = this.audioManager.toggleMute();
      this.#syncAudioUI(muted);
    });

    this.volumeSlider.addEventListener('input', (e) => {
      const val = Number(e.target.value) / 100;
      this.audioManager.setVolume(val);
      this.#syncAudioUI(this.audioManager.muted);
    });
  }

  #syncAudioUI(muted) {
    this.muteBtn.textContent = muted ? 'Sound Off' : 'Sound On';
    this.volumeSlider.value = Math.round(this.audioManager.volume * 100);
  }

  showExploringHud(showInitialHints = false) {
    this.hudEl.classList.remove('is-hidden');
    this.pauseEl.classList.add('is-hidden');

    if (showInitialHints) {
      this.hintsEl.classList.add('is-visible');
      if (this.hintsTimer) window.clearTimeout(this.hintsTimer);
      this.hintsTimer = window.setTimeout(() => {
        this.hintsEl.classList.remove('is-visible');
      }, 7500);
    }
  }

  hideAll() {
    this.hudEl.classList.add('is-hidden');
    this.pauseEl.classList.add('is-hidden');
    this.setInteractTarget(null);
  }

  showPauseMenu(roomName) {
    this.hudEl.classList.add('is-hidden');
    this.pauseRoomEl.textContent = roomName || 'Main Exhibition Hall';
    this.#syncAudioUI(this.audioManager.muted);
    this.pauseEl.classList.remove('is-hidden');
  }

  setPointerLockHint(visible) {
    if (visible) {
      this.pointerLockHintEl.classList.add('is-visible');
    } else {
      this.pointerLockHintEl.classList.remove('is-visible');
    }
  }

  setInteractTarget(entry) {
    if (entry) {
      this.reticleEl.classList.add('is-active');
      this.interactTitleEl.textContent = entry.cfg.title || 'Untitled';
      this.interactEl.classList.add('is-visible');
    } else {
      this.reticleEl.classList.remove('is-active');
      this.interactEl.classList.remove('is-visible');
    }
  }

  updateRoom(room) {
    if (!room || room.id === this.lastRoomId) return;
    this.lastRoomId = room.id;
    this.roomLabelEl.textContent = room.name;
    this.roomIndicatorEl.classList.add('is-visible');

    if (this.roomBannerTimer) window.clearTimeout(this.roomBannerTimer);
    this.roomBannerTimer = window.setTimeout(() => {
      this.roomIndicatorEl.classList.remove('is-visible');
    }, 3200);
  }

  syncMuteState() {
    this.#syncAudioUI(this.audioManager.muted);
  }
}
