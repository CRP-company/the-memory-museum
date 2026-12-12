/**
 * Gallery-grade editorial photograph viewer displaying high-resolution artwork,
 * archival matting, title, optional date, optional personal memory/description,
 * and keyboard/button navigation.
 */
export class PhotoViewer {
  constructor({ onClose, onNavigate } = {}) {
    this.onClose = onClose;
    this.onNavigate = onNavigate;

    this.rootEl = document.getElementById('photo-viewer');
    this.roomEl = document.getElementById('viewer-room');
    this.counterEl = document.getElementById('viewer-counter');
    this.imageEl = document.getElementById('viewer-image');
    this.dateEl = document.getElementById('viewer-date');
    this.titleEl = document.getElementById('viewer-title');
    this.descEl = document.getElementById('viewer-description');

    this.closeBtn = document.getElementById('viewer-close-btn');
    this.returnBtn = document.getElementById('viewer-return-btn');
    this.prevBtn = document.getElementById('viewer-prev-btn');
    this.nextBtn = document.getElementById('viewer-next-btn');

    this.isOpen = false;
    this.entries = [];
    this.currentIndex = 0;

    this.#bindEvents();
  }

  #bindEvents() {
    const closeHandler = () => this.close();
    this.closeBtn.addEventListener('click', closeHandler);
    this.returnBtn.addEventListener('click', closeHandler);

    this.prevBtn.addEventListener('click', () => this.step(-1));
    this.nextBtn.addEventListener('click', () => this.step(1));

    // Close when clicking outer dimmed backdrop
    this.rootEl.addEventListener('click', (e) => {
      if (e.target === this.rootEl) {
        this.close();
      }
    });

    window.addEventListener('keydown', (e) => {
      if (!this.isOpen) return;
      if (e.code === 'Escape' || e.code === 'KeyE') {
        e.preventDefault();
        this.close();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        this.step(-1);
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        this.step(1);
      }
    });
  }

  setCatalog(entries) {
    this.entries = entries;
  }

  open(entry) {
    if (!entry) return;
    this.currentIndex = Math.max(
      0,
      this.entries.findIndex((item) => item.id === entry.id)
    );
    this.#renderCurrent();
    this.isOpen = true;
    this.rootEl.classList.remove('is-hidden');
  }

  step(delta) {
    if (!this.isOpen || this.entries.length === 0) return;
    this.currentIndex = (this.currentIndex + delta + this.entries.length) % this.entries.length;
    this.#renderCurrent();
    this.onNavigate?.(this.entries[this.currentIndex]);
  }

  #renderCurrent() {
    const item = this.entries[this.currentIndex];
    if (!item) return;

    const { cfg, roomName } = item;
    this.roomEl.textContent = roomName || 'Exhibition Gallery';
    this.counterEl.textContent = `${this.currentIndex + 1} / ${this.entries.length}`;
    this.imageEl.src = cfg.image;
    this.imageEl.alt = cfg.title || 'Museum photograph';
    this.titleEl.textContent = cfg.title || 'Untitled';
    this.dateEl.textContent = cfg.date || '';
    this.descEl.textContent = cfg.description || '';
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.rootEl.classList.add('is-hidden');
    this.onClose?.();
  }
}
