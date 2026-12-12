import * as THREE from 'three';
import gsap from 'gsap';
import { setHover } from './kit.js';

// Pointer hover and click, and the camera that flies to whatever you picked.

export function createInteraction({ world, items, canvas, tipEl, reduced, lite, onPick }) {
  const { camera } = world;
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const targets = [];
  items.forEach((it) => it.obj.traverse((o) => { if (o.isMesh) targets.push(o); }));

  // Camera rig: a position and a look-at target we can tween.
  const rig = { pos: new THREE.Vector3(), target: new THREE.Vector3(), shift: 0 };
  let home = homeView();
  rig.pos.copy(home.pos); rig.target.copy(home.target);
  let focused = null;
  const mouse = { x: 0, y: 0 };

  function homeView() {
    const a = window.innerWidth / window.innerHeight;
    if (a < 0.8) return { pos: new THREE.Vector3(0.9, 2.5, 5.4), target: new THREE.Vector3(0.05, 1.0, -0.35) };
    if (a < 1.3) return { pos: new THREE.Vector3(1.9, 2.15, 3.9), target: new THREE.Vector3(0.1, 1.0, -0.35) };
    return { pos: new THREE.Vector3(2.45, 2.0, 3.0), target: new THREE.Vector3(0.12, 0.98, -0.32) };
  }

  function fly(pos, target, dur = 1.2) {
    const d = reduced ? 0 : dur;
    gsap.to(rig.pos, { x: pos.x, y: pos.y, z: pos.z, duration: d, ease: 'power3.inOut', overwrite: true });
    gsap.to(rig.target, { x: target.x, y: target.y, z: target.z, duration: d, ease: 'power3.inOut', overwrite: true });
  }

  // The panel's width on a wide screen, as the stylesheet sets it: min(600px, 48vw).
  const panelPx = () => (window.innerWidth > 760 ? Math.min(600, window.innerWidth * 0.48) : 0);

  // With a panel open on a wide screen, shift the picture left so the object sits in the middle of what's left.
  function setShift(on) {
    const wide = window.innerWidth > 760;
    gsap.to(rig, { shift: on && wide ? 1 : 0, duration: reduced ? 0 : 0.8, ease: 'power3.inOut' });
  }

  function focus(id) {
    const it = items.get(id);
    if (!it || !it.view) return;
    focused = id;
    const pos = new THREE.Vector3(...it.view.pos), target = new THREE.Vector3(...it.view.target);
    if (window.innerWidth / window.innerHeight < 0.8) {
      // Portrait: back off a little so the object fits the narrow frame.
      pos.sub(target).multiplyScalar(1.7).add(target);
    } else if (it.view.fit) {
      // Wide objects (the whiteboard): back off until `fit` metres fill at most 90% of the space beside the panel.
      const free = (window.innerWidth - panelPx()) / window.innerWidth;
      const halfW = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * (window.innerWidth / window.innerHeight);
      const need = it.view.fit / (0.9 * free * 2 * halfW);
      const dist = pos.distanceTo(target);
      if (need > dist) pos.sub(target).multiplyScalar(need / dist).add(target);
    }
    fly(pos, target);
    setShift(true);
    return reduced ? 0 : 1.2;
  }
  function unfocus() {
    focused = null;
    home = homeView();
    fly(home.pos, home.target, 1.1);
    setShift(false);
  }

  // Hover ---------------------------------------------------------------
  let hovered = null;
  function pick(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(targets, false)[0];
    return hit ? { id: hit.object.userData.id, object: hit.object } : null;
  }
  function setHovered(id, x, y) {
    if (hovered !== id) {
      if (hovered) setHover(items.get(hovered).obj, false, hovered);
      hovered = id;
      if (id) setHover(items.get(id).obj, true, id);
      document.body.classList.toggle('is-hover', !!id);
    }
    if (id && !lite) {
      const it = items.get(id);
      tipEl.innerHTML = '';
      const b = document.createElement('b'); b.textContent = it.label;
      const s = document.createElement('span'); s.textContent = it.hint;
      tipEl.append(b, s);
      tipEl.hidden = false;
      tipEl.style.left = `${Math.min(x, window.innerWidth - 280)}px`;
      tipEl.style.top = `${Math.min(y, window.innerHeight - 70)}px`;
    } else tipEl.hidden = true;
  }

  let pending = null;
  canvas.addEventListener('pointermove', (e) => {
    mouse.x = e.clientX / window.innerWidth - 0.5;
    mouse.y = e.clientY / window.innerHeight - 0.5;
    if (e.pointerType !== 'mouse') return;
    if (pending) return;
    pending = requestAnimationFrame(() => {
      pending = null;
      const h = pick(e.clientX, e.clientY);
      setHovered(h?.id || null, e.clientX, e.clientY);
    });
  });
  canvas.addEventListener('pointerleave', () => setHovered(null));

  // Click or tap: ignore drags.
  let down = null;
  canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  canvas.addEventListener('pointerup', (e) => {
    if (!down) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    down = null;
    if (moved > 8) return;
    const h = pick(e.clientX, e.clientY);
    if (h) onPick(h.id, h.object);
    else if (focused) onPick(null);
  });

  window.addEventListener('resize', () => { if (!focused) { home = homeView(); rig.pos.copy(home.pos); rig.target.copy(home.target); } });

  // Per frame: apply the rig, with a little drift toward the mouse at home.
  const look = new THREE.Vector3();
  function update(t) {
    const sway = focused || reduced ? 0 : 1;
    camera.position.set(
      rig.pos.x + mouse.x * 0.18 * sway + Math.sin(t * 0.21) * 0.02 * sway,
      rig.pos.y - mouse.y * 0.1 * sway + Math.sin(t * 0.17) * 0.012 * sway,
      rig.pos.z,
    );
    look.copy(rig.target);
    camera.lookAt(look);
    const w = window.innerWidth, h = window.innerHeight;
    if (rig.shift > 0.001) camera.setViewOffset(w, h, panelPx() * 0.5 * rig.shift, 0, w, h);
    else if (camera.view && camera.view.enabled) camera.clearViewOffset();
  }

  // True while the camera is still flying somewhere.
  const moving = () => gsap.isTweening(rig.pos) || gsap.isTweening(rig.target) || gsap.isTweening(rig);

  return { focus, unfocus, update, moving, get focused() { return focused; }, clearHover: () => setHovered(null) };
}
