import * as THREE from 'three';

/**
 * Loads configured photograph images as GPU-optimized Three.js textures,
 * preserving natural aspect ratios and generating graceful fallbacks if a file is missing.
 */
export class AssetLoader {
  constructor(renderer) {
    this.maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 4);
    this.cache = new Map();
  }

  /**
   * Loads all unique images in the photo config list.
   * @param {Array} photoConfigs
   * @param {(progress: number, label: string) => void} onProgress
   * @returns {Promise<Map<string, { texture: THREE.Texture, width: number, height: number, aspect: number }>>}
   */
  async loadPhotos(photoConfigs, onProgress) {
    const uniquePaths = [...new Set(photoConfigs.map((p) => p.image))];
    const total = Math.max(uniquePaths.length, 1);
    let completed = 0;

    const tasks = uniquePaths.map(async (imagePath) => {
      const asset = await this.#loadSingleImage(imagePath);
      this.cache.set(imagePath, asset);
      completed += 1;
      onProgress?.(completed / total, `Framing photographs (${completed}/${total})…`);
    });

    await Promise.all(tasks);
    return this.cache;
  }

  #loadSingleImage(imagePath) {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';

      img.onload = () => {
        const width = img.naturalWidth || 1200;
        const height = img.naturalHeight || 800;
        const texture = new THREE.Texture(img);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = this.maxAnisotropy;
        texture.minFilter = THREE.LinearMipmapLinearFilter;
        texture.magFilter = THREE.LinearFilter;
        texture.generateMipmaps = true;
        texture.needsUpdate = true;

        resolve({
          texture,
          width,
          height,
          aspect: width / height,
          loaded: true,
        });
      };

      img.onerror = () => {
        const fallback = this.#createFallbackTexture(imagePath);
        resolve({
          texture: fallback,
          width: 1200,
          height: 900,
          aspect: 4 / 3,
          loaded: false,
        });
      };

      img.src = imagePath;
    });
  }

  #createFallbackTexture(imagePath) {
    const canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 600;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#25221e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = 'rgba(203, 181, 142, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(32, 32, canvas.width - 64, canvas.height - 64);

    ctx.fillStyle = '#e8e0d2';
    ctx.font = '500 24px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Image Not Found', canvas.width / 2, canvas.height / 2 - 14);

    ctx.fillStyle = '#9a9080';
    ctx.font = '15px sans-serif';
    ctx.fillText(imagePath, canvas.width / 2, canvas.height / 2 + 22);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    return texture;
  }
}
