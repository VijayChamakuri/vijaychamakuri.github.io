import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// Small helpers so every object in the room can be written as a few readable lines.

export function mat(color, o = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.7, metalness: o.metal ?? 0, ...o.extra });
}
export function glow(color, intensity = 1) {
  return new THREE.MeshStandardMaterial({ color: 0x000000, emissive: color, emissiveIntensity: intensity, roughness: 1 });
}
export function screenMat(texture) {
  return new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
}

export function box(w, h, d, material, r = 0) {
  const g = r > 0 ? new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2)) : new THREE.BoxGeometry(w, h, d);
  const m = new THREE.Mesh(g, material);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
export function cyl(rt, rb, h, material, seg = 24) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), material);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
export function plane(w, h, material) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  m.receiveShadow = true;
  return m;
}
export function at(obj, x, y, z, ry = 0, rx = 0, rz = 0) {
  obj.position.set(x, y, z);
  obj.rotation.set(rx, ry, rz);
  return obj;
}
export function group(...children) {
  const g = new THREE.Group();
  children.forEach((c) => c && g.add(c));
  return g;
}

// Canvas textures ------------------------------------------------------------
export function canvasTex(w, h, draw, opts = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (opts.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...opts.repeat); }
  t.userData.canvas = c; t.userData.ctx = ctx;
  return t;
}

// Deterministic noise so the room looks the same on every visit.
export function rng(seed = 7) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export function woodTex(base = '#5a3d27', seed = 3, w = 512, h = 512, planks = 0) {
  return canvasTex(w, h, (ctx) => {
    const r = rng(seed);
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    const rows = planks || 1;
    const ph = h / rows;
    for (let p = 0; p < rows; p++) {
      const shade = (r() - 0.5) * 30;
      ctx.fillStyle = `rgba(${shade > 0 ? '255,230,200' : '0,0,0'},${Math.abs(shade) / 255})`;
      ctx.fillRect(0, p * ph, w, ph);
      for (let i = 0; i < 70; i++) {
        const y = p * ph + r() * ph;
        ctx.strokeStyle = `rgba(20,10,4,${0.05 + r() * 0.12})`;
        ctx.lineWidth = 0.6 + r() * 1.6;
        ctx.beginPath();
        ctx.moveTo(0, y);
        for (let x = 0; x <= w; x += 32) ctx.lineTo(x, y + Math.sin(x * 0.01 + i) * (2 + r() * 3));
        ctx.stroke();
      }
      if (planks) {
        ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, p * ph, w, 2);
        const cut = r() * w;
        ctx.fillRect(cut, p * ph, 2, ph);
      }
    }
  });
}

export function noiseTex(base = '#1d2230', amount = 10, seed = 11, size = 256) {
  return canvasTex(size, size, (ctx, w, h) => {
    const r = rng(seed);
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    const img = ctx.getImageData(0, 0, w, h);
    for (let i = 0; i < img.data.length; i += 4) {
      const n = (r() - 0.5) * amount;
      img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
    }
    ctx.putImageData(img, 0, 0);
  }, { repeat: [4, 3] });
}

// Highlight on hover: lift emissive on every standard material under a root.
export function setHover(root, on, id) {
  root.traverse((o) => {
    const m = o.material;
    if (!m || !m.isMeshStandardMaterial || o.userData.noHover) return;
    if (id && o.userData.id && o.userData.id !== id) return; // a child that answers for itself
    if (m.userData.baseEmissive === undefined) {
      m.userData.baseEmissive = m.emissive.clone();
      m.userData.baseEI = m.emissiveIntensity;
    }
    if (on) { m.emissive.setRGB(0.16, 0.12, 0.07); m.emissiveIntensity = 1; }
    else { m.emissive.copy(m.userData.baseEmissive); m.emissiveIntensity = m.userData.baseEI; }
  });
}

export function shadowsOff(root) {
  root.traverse((o) => { if (o.isMesh) { o.castShadow = false; } });
}
