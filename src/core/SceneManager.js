import * as THREE from 'three';

/**
 * Manages the Three.js WebGLRenderer, PerspectiveCamera, Scene,
 * custom warm gallery PMREM environment map, and resize handling.
 */
export class SceneManager {
  constructor(container) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x161412);
    this.scene.fog = new THREE.FogExp2(0x1e1b18, 0.0085);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(58, width / height, 0.08, 95);
    this.camera.rotation.order = 'YXZ';

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.container.appendChild(this.renderer.domElement);

    this.envTarget = this.#createMuseumEnvironment();
    this.scene.environment = this.envTarget.texture;
    this.scene.environmentIntensity = 0.42;

    this.#onResize = this.#handleResize.bind(this);
    window.addEventListener('resize', this.#onResize);
  }

  #onResize;

  /**
   * Builds a lightweight warm architectural environment map for realistic
   * reflections on brushed bronze frames, museum glazing, and satin oak floors.
   */
  #createMuseumEnvironment() {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();

    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x2a2520);

    // Warm gallery plaster enclosure
    const roomMesh = new THREE.Mesh(
      new THREE.BoxGeometry(20, 12, 20),
      new THREE.MeshBasicMaterial({ color: 0x3b352e, side: THREE.BackSide })
    );
    envScene.add(roomMesh);

    // Soft overhead skylight panel
    const skylight = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 10),
      new THREE.MeshBasicMaterial({ color: 0xfff5e4, side: THREE.DoubleSide })
    );
    skylight.position.set(0, 5.8, 0);
    skylight.rotation.x = Math.PI / 2;
    envScene.add(skylight);

    // Warm gallery track accent strips
    const stripGeo = new THREE.PlaneGeometry(14, 1.2);
    const stripMat = new THREE.MeshBasicMaterial({ color: 0xffdfb8, side: THREE.DoubleSide });
    for (const zPos of [-6, 6]) {
      const strip = new THREE.Mesh(stripGeo, stripMat);
      strip.position.set(0, 4.5, zPos);
      strip.rotation.x = Math.PI / 2;
      envScene.add(strip);
    }

    // Warm oak floor bounce
    const floorBounce = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 18),
      new THREE.MeshBasicMaterial({ color: 0x6b563e, side: THREE.DoubleSide })
    );
    floorBounce.position.set(0, -5.8, 0);
    floorBounce.rotation.x = -Math.PI / 2;
    envScene.add(floorBounce);

    const renderTarget = pmrem.fromScene(envScene, 0.04);
    pmrem.dispose();
    return renderTarget;
  }

  #handleResize() {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height);
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    window.removeEventListener('resize', this.#onResize);
    this.envTarget?.dispose();
    this.renderer.dispose();
  }
}
