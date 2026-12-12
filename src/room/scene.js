import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';

// Renderer, camera, lights and the quality switch. `lite` is the phone and low-power path.
export function createWorld(canvas, { lite }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, powerPreference: 'high-performance' });
  // Capped: past 1.5 the bloom and shadow passes cost far more than the extra sharpness is worth.
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lite ? 1.25 : 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = !lite;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07080c);
  scene.fog = new THREE.Fog(0x07080c, 6, 13);

  const camera = new THREE.PerspectiveCamera(lite ? 46 : 34, 1, 0.05, 40);

  // Lights --------------------------------------------------------------
  const lights = {};
  lights.hemi = new THREE.HemisphereLight(0x5b6b9a, 0x120d0a, 0.32);
  scene.add(lights.hemi);

  // Desk lamp: warm tungsten, the only light with a hard shadow.
  lights.lamp = new THREE.SpotLight(0xffc27a, 14, 4.5, Math.PI / 4.2, 0.55, 1.6);
  lights.lamp.castShadow = !lite;
  lights.lamp.shadow.mapSize.set(1024, 1024);
  lights.lamp.shadow.bias = -0.0004;
  lights.lamp.shadow.radius = 4;
  scene.add(lights.lamp, lights.lamp.target);

  // Moonlight or daylight through the window, set by the weather.
  lights.window = new THREE.DirectionalLight(0x8fa8d8, 0.55);
  lights.window.position.set(-3.2, 2.6, -2.6);
  lights.window.target.position.set(0.4, 0.4, 0.6);
  lights.window.castShadow = !lite;
  lights.window.shadow.mapSize.set(1024, 1024);
  lights.window.shadow.camera.left = -3; lights.window.shadow.camera.right = 3;
  lights.window.shadow.camera.top = 3; lights.window.shadow.camera.bottom = -3;
  lights.window.shadow.bias = -0.0006;
  scene.add(lights.window, lights.window.target);

  // Monitor glow. Area lights look right on the desk and wall; phones get cheap point lights.
  if (!lite) {
    RectAreaLightUniformsLib.init();
    lights.screen = new THREE.RectAreaLight(0xbfd4ff, 5.5, 0.6, 0.34);
    lights.screen2 = new THREE.RectAreaLight(0xd9b8ff, 3.2, 0.44, 0.27);
  } else {
    lights.screen = new THREE.PointLight(0xbfd4ff, 0.9, 2.2, 1.6);
    lights.screen2 = new THREE.PointLight(0xd9b8ff, 0.5, 1.8, 1.6);
  }
  scene.add(lights.screen, lights.screen2);

  // Bloom for screens, LEDs and the lamp bulb.
  let composer = null;
  let bloom = null;
  const size = new THREE.Vector2();
  if (!lite) {
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    composer = new EffectComposer(renderer, rt);
    composer.addPass(new RenderPass(scene, camera));
    bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.55, 0.55, 0.82);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
  }

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (composer) {
      composer.setPixelRatio(renderer.getPixelRatio());
      composer.setSize(w, h);
    }
    renderer.getSize(size);
  }

  let useComposer = !!composer;
  function render() {
    if (useComposer) composer.render();
    else renderer.render(scene, camera);
  }

  // Drop to the cheap path if the frame rate can't keep up.
  function degrade() {
    useComposer = false;
    renderer.shadowMap.enabled = false;
    renderer.setPixelRatio(1);
    scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
    resize();
  }

  return { renderer, scene, camera, lights, render, resize, degrade, bloom };
}
