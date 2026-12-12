/**
 * Controls the loading progress screen and the introductory "THE MEMORY MUSEUM" overlay.
 */
export class IntroOverlay {
  constructor({ onEnter } = {}) {
    this.loadingEl = document.getElementById('loading-screen');
    this.barEl = document.getElementById('loading-bar-fill');
    this.statusEl = document.getElementById('loading-status');

    this.introEl = document.getElementById('intro-screen');
    this.enterBtn = document.getElementById('enter-museum-btn');

    this.enterBtn.addEventListener('click', () => {
      onEnter?.();
    });
  }

  setProgress(fraction, statusText) {
    const pct = Math.max(0, Math.min(100, Math.round(fraction * 100)));
    this.barEl.style.width = `${pct}%`;
    if (statusText) {
      this.statusEl.textContent = statusText;
    }
  }

  showIntro() {
    this.loadingEl.classList.add('is-hidden');
    this.introEl.classList.remove('is-hidden');
  }

  hideIntro() {
    this.introEl.classList.add('is-hidden');
  }
}
