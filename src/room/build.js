import * as THREE from 'three';
import { mat, glow, screenMat, box, cyl, plane, at, group, canvasTex, woodTex, noiseTex, rng } from './kit.js';
import { makeSky } from './sky.js';
import { mainScreen, timingScreen } from './screens.js';
import { whiteboardTex, stickyTex, photoTex, spineTex, clockTex, drawCalendar, matTex, trackPoints } from './drawings.js';
import { books, habits, jokes } from '../content.js';
import { raft } from '../sim/raft.js';

// Builds the whole room. Returns the interactive objects and a tick function.
// Units are metres. The back wall is at z = -0.75, the desk top at y = 0.78.

export function buildRoom(world, { lite, reduced = false }) {
  const { scene, lights } = world;
  const root = new THREE.Group();
  scene.add(root);
  const items = new Map();
  const tickers = [];
  const add = (o) => { root.add(o); return o; };
  const register = (id, obj, spec) => {
    obj.traverse((o) => { if (o.isMesh) o.userData.id = id; });
    items.set(id, { id, obj, ...spec });
  };

  // ---------------------------------------------------------------- shell
  const floorTex = woodTex('#2a1d15', 8, 1024, 1024, 8);
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(3, 3);
  const floor = add(at(plane(8, 7, mat(0xffffff, { rough: 0.62, extra: { map: floorTex } })), 0.2, 0, 0.8, 0, -Math.PI / 2));
  floor.receiveShadow = true;

  const wallMat = mat(0xffffff, { rough: 0.95, extra: { map: noiseTex('#1b2130', 9, 4) } });
  const WZ = -0.81, T = 0.12;
  // Back wall with a hole for the window: x from -1.91 to -0.99, y from 0.94 to 2.06.
  const wx0 = -1.91, wx1 = -0.99, wy0 = 0.94, wy1 = 2.06, top = 2.9, L = -2.1, R = 2.9;
  add(at(box(wx0 - L, top, T, wallMat), (L + wx0) / 2, top / 2, WZ));
  add(at(box(R - wx1, top, T, wallMat), (R + wx1) / 2, top / 2, WZ));
  add(at(box(wx1 - wx0, wy0, T, wallMat), (wx0 + wx1) / 2, wy0 / 2, WZ));
  add(at(box(wx1 - wx0, top - wy1, T, wallMat), (wx0 + wx1) / 2, (top + wy1) / 2, WZ));
  const leftWall = add(at(plane(7, top, mat(0xffffff, { rough: 0.95, extra: { map: noiseTex('#181d2a', 9, 6) } })), L, top / 2, 2.4, Math.PI / 2));
  leftWall.receiveShadow = true;
  const skirt = mat('#11141c', { rough: 0.6 });
  add(at(box(R - L, 0.09, 0.02, skirt), (R + L) / 2, 0.045, WZ + T / 2 + 0.01));
  add(at(box(0.02, 0.09, 5.6, skirt), L + 0.01, 0.045, 2.0));

  // Window: frame, sill, glass with rain, and San Francisco behind it.
  const sky = makeSky();
  const skyMesh = add(at(new THREE.Mesh(new THREE.PlaneGeometry(5.2, 3.2), new THREE.MeshBasicMaterial({ map: sky.tex, fog: false, toneMapped: false })), -2.9, 1.45, -2.7));
  skyMesh.material.color.setScalar(0.9);
  const fogMesh = add(at(new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.4), new THREE.MeshBasicMaterial({ map: sky.fogTex, transparent: true, depthWrite: false, fog: false })), -2.4, 1.2, -1.9));
  const frameMat = mat('#d9d6ce', { rough: 0.5 });
  const wcx = (wx0 + wx1) / 2, wcy = (wy0 + wy1) / 2, ww = wx1 - wx0, wh = wy1 - wy0;
  const windowGroup = group(
    at(box(ww + 0.06, 0.05, 0.08, frameMat), wcx, wy1, WZ),
    at(box(ww + 0.06, 0.05, 0.08, frameMat), wcx, wy0, WZ),
    at(box(0.05, wh, 0.08, frameMat), wx0, wcy, WZ),
    at(box(0.05, wh, 0.08, frameMat), wx1, wcy, WZ),
    at(box(0.03, wh, 0.05, frameMat), wcx, wcy, WZ),
    at(box(ww, 0.03, 0.05, frameMat), wcx, wcy + 0.12, WZ),
    at(box(ww + 0.2, 0.035, 0.2, frameMat), wcx, wy0 - 0.01, WZ + 0.09),
  );
  add(windowGroup);
  const glass = add(at(new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), new THREE.MeshBasicMaterial({ map: sky.rainTex, transparent: true, opacity: 0, depthWrite: false })), wcx, wcy, WZ + 0.01));
  sky.rainTex.repeat.set(1.4, 1.4);
  const windowHit = add(at(new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), new THREE.MeshBasicMaterial({ visible: false })), wcx, wcy, WZ + 0.02));
  register('window', windowHit, { label: 'San Francisco, live', hint: 'Real weather, right now.' });

  // Radiator under the window.
  const rad = new THREE.Group();
  const radMat = mat('#c9c6bf', { rough: 0.45, metal: 0.2 });
  for (let i = 0; i < 12; i++) rad.add(at(box(0.04, 0.5, 0.07, radMat, 0.012), wx0 + 0.12 + i * 0.058, 0.42, WZ + 0.12));
  add(rad);

  // Cactus on the sill.
  const cactus = group(
    at(cyl(0.045, 0.035, 0.07, mat('#b4583a', { rough: 0.8 })), 0, 0.035, 0),
    at(cyl(0.024, 0.026, 0.1, mat('#3f7a3f', { rough: 0.7 }), 10), 0, 0.12, 0),
    at(new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), mat('#3f7a3f')), 0, 0.17, 0),
    at(cyl(0.012, 0.013, 0.04, mat('#3f7a3f'), 8), 0.03, 0.12, 0, 0, 0, -0.9),
  );
  add(at(cactus, wx1 - 0.16, wy0 + 0.008, WZ + 0.1));
  register('cactus', cactus, { label: 'Cactus', hint: 'Low maintenance. Like a good cluster.' });

  // Rug.
  add(at(box(1.9, 0.012, 1.4, mat('#3a2e35', { rough: 1 })), -0.25, 0.006, 0.55)).castShadow = false;

  // ---------------------------------------------------------------- desk
  const deskWood = woodTex('#6b4a30', 5, 1024, 512);
  const deskMat = mat(0xffffff, { rough: 0.55, extra: { map: deskWood } });
  const DY = 0.78;
  add(at(box(1.72, 0.04, 0.72, deskMat, 0.01), 0, DY - 0.02, -0.4));
  const steel = mat('#22252c', { rough: 0.35, metal: 0.7 });
  add(at(box(0.04, DY - 0.04, 0.04, steel), 0.82, (DY - 0.04) / 2, -0.08));
  add(at(box(0.04, DY - 0.04, 0.04, steel), 0.82, (DY - 0.04) / 2, -0.7));
  add(at(box(0.04, 0.04, 0.62, steel), 0.82, 0.08, -0.39));

  // Drawer pedestal on the left. The top drawer opens.
  const pedMat = mat('#4a3322', { rough: 0.6, extra: { map: deskWood } });
  add(at(box(0.42, DY - 0.04, 0.62, pedMat, 0.006), -0.62, (DY - 0.04) / 2, -0.42));
  const knob = mat('#c9c6bf', { rough: 0.3, metal: 0.8 });
  for (let i = 1; i < 3; i++) {
    add(at(box(0.38, 0.2, 0.02, pedMat, 0.004), -0.62, 0.12 + (i - 1) * 0.23, -0.1));
    add(at(box(0.1, 0.014, 0.02, knob), -0.62, 0.19 + (i - 1) * 0.23, -0.085));
  }
  const drawer = group(
    at(box(0.38, 0.17, 0.02, pedMat, 0.004), 0, 0, 0),
    at(box(0.1, 0.014, 0.02, knob), 0, 0.03, 0.015),
    at(box(0.36, 0.13, 0.5, mat('#3a2818'), 0), 0, -0.005, -0.26),
    at(box(0.2, 0.004, 0.28, mat('#f4f1e8', { rough: 0.9 })), -0.05, 0.065, -0.24),
  );
  at(drawer, -0.62, 0.62, -0.1);
  add(drawer);
  register('drawer', drawer, { label: 'Top drawer', hint: 'Resume, links, and things you found.', view: { pos: [-0.25, 1.05, 0.65], target: [-0.62, 0.58, -0.15] } });

  // ---------------------------------------------------------------- monitors
  const bezel = mat('#0d0e12', { rough: 0.4, metal: 0.3 });
  const main = mainScreen();
  const mon = group(
    at(box(0.66, 0.39, 0.025, bezel, 0.008), 0, 0, 0),
    at(plane(0.62, 0.35, screenMat(main.tex)), 0, 0.005, 0.0135),
    at(box(0.06, 0.2, 0.03, bezel), 0, -0.25, -0.03),
    at(box(0.26, 0.014, 0.18, bezel, 0.005), 0, -0.34, -0.02),
  );
  at(mon, -0.12, DY + 0.33, -0.55);
  add(mon);
  register('monitor', mon, { label: 'Main monitor', hint: 'A working terminal. Type help.', view: { pos: [-0.12, 1.12, 0.28], target: [-0.12, 1.1, -0.55] } });

  const timing = timingScreen();
  const mon2 = group(
    at(box(0.49, 0.32, 0.025, bezel, 0.008), 0, 0, 0),
    at(plane(0.46, 0.286, screenMat(timing.tex)), 0, 0.004, 0.0135),
    at(box(0.05, 0.16, 0.03, bezel), 0, -0.22, -0.03),
    at(box(0.2, 0.014, 0.16, bezel, 0.005), 0, -0.3, -0.02),
  );
  at(mon2, 0.5, DY + 0.29, -0.5, -0.28);
  add(mon2);
  register('timing', mon2, { label: 'Timing screen', hint: 'Every number here has a receipt.', view: { pos: [0.3, 1.1, 0.22], target: [0.5, 1.07, -0.5] } });

  // Glow from the screens onto the desk and wall.
  if (lights.screen.isRectAreaLight) {
    lights.screen.position.set(-0.12, DY + 0.33, -0.52); lights.screen.lookAt(-0.12, DY + 0.2, 1);
    lights.screen2.position.set(0.5, DY + 0.29, -0.47); lights.screen2.lookAt(0.2, DY + 0.18, 1);
  } else {
    lights.screen.position.set(-0.12, DY + 0.3, -0.3);
    lights.screen2.position.set(0.48, DY + 0.26, -0.3);
  }

  // Sticky notes on the main monitor bezel.
  const stickyGroup = new THREE.Group();
  const stickyColors = ['#ffe66b', '#ff9fb6', '#9fe3a8', '#9fd0ff'];
  const stickySpots = [[-0.37, 0.1, 0.06], [-0.37, -0.03, -0.05], [0.37, -0.08, 0.04]];
  stickySpots.forEach(([x, y, rz], i) => {
    const s = at(plane(0.075, 0.075, new THREE.MeshStandardMaterial({ map: stickyTex(habits[[3, 0, 4][i]].note, stickyColors[i], i + 3), roughness: 0.9 })), x, y, 0.016, 0, 0, rz);
    stickyGroup.add(s);
  });
  mon.add(stickyGroup);
  register('stickies', stickyGroup, { label: 'Sticky notes', hint: 'How I work, in short.', view: { pos: [-0.2, 1.12, 0.05], target: [-0.3, 1.1, -0.55] } });
  // The note that shows up when someone has stayed too long.
  const sleepNote = at(plane(0.085, 0.085, new THREE.MeshStandardMaterial({ map: stickyTex(jokes.sleepNote, '#ffe66b', 99), roughness: 0.9 })), 0.3, 0.12, 0.016, 0, 0, -0.08);
  sleepNote.visible = false;
  mon.add(sleepNote);

  // ---------------------------------------------------------------- keyboard, mat, mouse
  const matMesh = add(at(plane(0.92, 0.4, mat(0xffffff, { rough: 0.95, extra: { map: matTex() } })), -0.06, DY + 0.002, -0.16, 0, -Math.PI / 2));
  matMesh.receiveShadow = true;
  const kb = group(at(box(0.44, 0.022, 0.15, mat('#1a1b21', { rough: 0.5 }), 0.006), 0, 0, 0));
  const keyGeo = new THREE.BoxGeometry(0.024, 0.012, 0.024);
  const keys = new THREE.InstancedMesh(keyGeo, mat('#2b2d35', { rough: 0.6 }), 15 * 5);
  const m4 = new THREE.Matrix4();
  let k = 0;
  for (let rI = 0; rI < 5; rI++) for (let c = 0; c < 15; c++) {
    m4.makeTranslation(-0.196 + c * 0.028, 0.015, -0.056 + rI * 0.028);
    keys.setMatrixAt(k++, m4);
  }
  keys.castShadow = true;
  kb.add(keys);
  const space = at(box(0.17, 0.012, 0.024, mat('#2b2d35', { rough: 0.6 })), -0.02, 0.015, 0.07);
  kb.add(space);
  const esc = at(box(0.024, 0.013, 0.024, mat('#e10600', { rough: 0.5 })), -0.196, 0.016, -0.056);
  kb.add(esc);
  at(kb, -0.12, DY + 0.013, -0.17);
  add(kb);
  register('keyboard', kb, { label: 'Keyboard', hint: 'Opens the terminal.', alias: 'monitor' });
  const mouse = add(at(box(0.06, 0.03, 0.1, mat('#1a1b21', { rough: 0.4 }), 0.02), 0.47, DY + 0.015, -0.14));

  // ---------------------------------------------------------------- the little car
  const car = makeCar();
  add(car);
  const track = new THREE.CatmullRomCurve3(trackPoints.map(([x, z]) => new THREE.Vector3(-0.06 + x, DY + 0.012, -0.16 + z)), true, 'centripetal');
  const carState = { u: 1 / trackPoints.length, running: false, lap: 0, best: Infinity, start: 0, speed: 0 };
  placeCar(car, track, carState.u);
  register('car', car, { label: 'Model car', hint: 'Click for a lap of the desk.' });

  // ---------------------------------------------------------------- ceiling bulb
  // A bare bulb on a cord. Off by default, because it is 2 a.m.
  const pend = new THREE.Group();
  const BY = 1.9;
  const cordMat = mat('#0d0d10', { rough: 0.7 });
  pend.add(at(cyl(0.004, 0.004, 2.9 - BY - 0.07, cordMat, 6), 0, (2.9 + BY + 0.07) / 2, 0));
  pend.add(at(cyl(0.018, 0.022, 0.05, mat('#2a2622', { rough: 0.4, metal: 0.6 }), 14), 0, BY + 0.055, 0));
  const ceilGlass = glow('#ffc98a', 0.04);
  ceilGlass.color.set('#4a443c'); ceilGlass.roughness = 0.15;
  ceilGlass.transparent = true; ceilGlass.opacity = 0.92;
  const ceilBulb = new THREE.Mesh(new THREE.SphereGeometry(0.042, 20, 16), ceilGlass);
  ceilBulb.scale.set(1, 1.2, 1);
  pend.add(at(ceilBulb, 0, BY, 0));
  const filament = new THREE.Mesh(new THREE.TorusGeometry(0.01, 0.0018, 6, 18, Math.PI), glow('#ff9a3c', 0.1));
  pend.add(at(filament, 0, BY + 0.004, 0, 0, 0, Math.PI));
  // Bigger invisible target, so the bulb is easy to click from across the room.
  pend.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), new THREE.MeshBasicMaterial({ visible: false })), 0, BY, 0));
  at(pend, 1.15, 0, 0.05);
  add(pend);
  // Low and warm (about 2200 K) with gentle falloff, so it fills the room instead of flooding the desk.
  const ceilLight = new THREE.PointLight(0xffa860, 0, 10, 1);
  ceilLight.position.set(1.15, BY - 0.02, 0.05);
  add(ceilLight);
  const bulbState = { on: false, hintUntil: 0 };
  let hemiBase = lights.hemi.intensity;
  const hemiCool = lights.hemi.color.clone(), hemiWarm = new THREE.Color('#9c7650');
  register('bulb', pend, { label: 'Ceiling light', hint: 'Click for the big light.' });

  // ---------------------------------------------------------------- lamp
  const lampMat = mat('#c8382c', { rough: 0.45, metal: 0.3 });
  const lamp = new THREE.Group();
  lamp.add(at(cyl(0.07, 0.08, 0.02, lampMat), 0, 0.01, 0));
  const arm1 = at(cyl(0.008, 0.008, 0.34, steel, 8), 0.04, 0.17, 0.02, 0, 0, -0.25);
  const arm2 = at(cyl(0.008, 0.008, 0.3, steel, 8), 0.14, 0.38, 0.06, 0, 0.4, -1.2);
  lamp.add(arm1, arm2);
  const head = new THREE.Group();
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.1, 24, 1, true), new THREE.MeshStandardMaterial({ color: '#c8382c', roughness: 0.45, metalness: 0.3, side: THREE.DoubleSide }));
  shade.castShadow = true;
  const bulbMat = glow('#ffd39a', 3);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.022, 16, 12), bulbMat);
  bulb.position.y = -0.03;
  head.add(shade, bulb);
  at(head, 0.27, 0.43, 0.1, 0, 0, 0.5);
  head.rotation.x = 0.35;
  lamp.add(head);
  at(lamp, -0.74, DY, -0.6, 0.25);
  add(lamp);
  lamp.updateMatrixWorld(true);
  const headWorld = new THREE.Vector3(); bulb.getWorldPosition(headWorld);
  lights.lamp.position.copy(headWorld);
  lights.lamp.target.position.set(-0.32, DY, -0.25);
  const lampState = { on: true };
  register('lamp', lamp, { label: 'Desk lamp', hint: 'Click to switch it.' });

  // ---------------------------------------------------------------- phone
  const phoneTex = canvasTex(256, 512, () => {});
  const phone = group(
    at(box(0.075, 0.009, 0.155, mat('#0e0f13', { rough: 0.3, metal: 0.4 }), 0.008), 0, 0, 0),
    at(plane(0.068, 0.145, screenMat(phoneTex)), 0, 0.0052, 0, 0, -Math.PI / 2),
  );
  at(phone, 0.64, DY + 0.005, -0.12, -0.35);
  add(phone);
  const phoneState = { ringing: false, rang: false, answered: false, t0: 0 };
  drawPhone(phoneTex, phoneState, 0);
  register('phone', phone, { label: 'Phone', hint: 'Parley picks up. Listen in.', view: { pos: [0.62, 1.3, 0.25], target: [0.64, 0.8, -0.14] } });

  // ---------------------------------------------------------------- photo frame
  const frame = group(
    at(box(0.19, 0.15, 0.014, mat('#e8e2d4', { rough: 0.7 }), 0.004), 0, 0, 0),
    at(plane(0.16, 0.12, new THREE.MeshStandardMaterial({ map: photoTex(), roughness: 0.35 })), 0, 0, 0.0075),
    at(box(0.012, 0.13, 0.012, mat('#e8e2d4')), 0, -0.02, -0.04, 0, -0.5),
  );
  at(frame, -0.47, DY + 0.075, -0.6, 0.35, -0.12);
  add(frame);
  register('frame', frame, { label: 'Photo frame', hint: 'About me. No family photos, sorry.', view: { pos: [-0.33, 1.0, -0.12], target: [-0.47, 0.86, -0.6] } });

  // ---------------------------------------------------------------- Lego Ferrari
  const lego = buildLegoCar();
  at(lego, 0.2, DY, -0.42, 0.3);
  add(lego);
  register('lego', lego, { label: 'Lego Ferrari', hint: 'Built in one night, obviously.' });

  // ---------------------------------------------------------------- mugs
  const mugSpots = [[0.76, -0.62], [0.3, -0.18], [0.76, -0.3], [-0.38, -0.22], [0.2, -0.62], [-0.3, -0.62]];
  const mugMats = ['#e9e6de', '#2f4d6b', '#e10600', '#e9e6de', '#1f5e4a', '#ffd200'].map((c) => mat(c, { rough: 0.35 }));
  const mugs = new THREE.Group();
  mugSpots.forEach(([x, z], i) => {
    const m = group(
      at(cyl(0.034, 0.031, 0.09, mugMats[i]), 0, 0.045, 0),
      at(new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.006, 8, 16, Math.PI), mugMats[i]), 0.034, 0.045, 0, 0, 0, -Math.PI / 2),
      at(cyl(0.03, 0.03, 0.002, mat('#3b2414', { rough: 0.2 })), 0, 0.08, 0),
    );
    at(m, x, DY, z, i * 1.3);
    m.visible = i === 0;
    m.scale.setScalar(i === 0 ? 1 : 0.001);
    mugs.add(m);
  });
  add(mugs);
  register('mugs', mugs, { label: 'Mugs', hint: 'They pile up the longer you stay.' });
  const steam = makeSteam();
  steam.position.set(0.76, DY + 0.1, -0.62);
  add(steam);

  // ---------------------------------------------------------------- PC tower
  const fans = [];
  const tower = new THREE.Group();
  tower.add(at(box(0.22, 0.46, 0.44, mat('#121318', { rough: 0.4, metal: 0.4 }), 0.01), 0, 0.23, 0));
  tower.add(at(plane(0.4, 0.4, new THREE.MeshStandardMaterial({ color: '#0a0b10', roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.55 })), 0.111, 0.25, 0, Math.PI / 2));
  for (let i = 0; i < 3; i++) {
    const fan = new THREE.Group();
    fan.add(new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.006, 8, 24), glow('#9fd0ff', 0.9)));
    for (let b = 0; b < 7; b++) { const blade = at(box(0.044, 0.004, 0.018, mat('#2a2d36')), 0.024 * Math.cos(b), 0.024 * Math.sin(b), 0, 0, 0.3, b * (Math.PI * 2 / 7)); blade.rotation.z = b * (Math.PI * 2 / 7); blade.position.set(Math.cos(b * (Math.PI * 2 / 7)) * 0.026, Math.sin(b * (Math.PI * 2 / 7)) * 0.026, 0); fan.add(blade); }
    at(fan, 0, 0.11 + i * 0.13, 0.222);
    tower.add(fan); fans.push(fan);
  }
  at(tower, -1.05, 0, -0.45, 0.25);
  add(tower);
  const towerState = { boost: 0 };
  register('tower', tower, { label: 'The PC', hint: 'Fans, mostly.' });

  // ---------------------------------------------------------------- server rack (Strata)
  const rack = new THREE.Group();
  const rackMat = mat('#16181e', { rough: 0.45, metal: 0.5 });
  const RW = 0.4, RH = 0.66, RD = 0.46;
  rack.add(at(box(RW, 0.02, RD, rackMat), 0, RH, 0), at(box(RW, 0.02, RD, rackMat), 0, 0.03, 0));
  for (const sx of [-1, 1]) rack.add(at(box(0.02, RH, RD, rackMat), sx * (RW / 2 - 0.01), RH / 2 + 0.02, 0));
  rack.add(at(box(RW, RH, 0.01, rackMat), 0, RH / 2 + 0.02, -RD / 2));
  const nodeMat = mat('#22252e', { rough: 0.4, metal: 0.5 });
  const leds = [];
  const ledColor = { off: new THREE.Color('#111'), power: new THREE.Color('#2bd46a'), leader: new THREE.Color('#40c4ff'), candidate: new THREE.Color('#ffb300'), dead: new THREE.Color('#ff2a1f'), act: new THREE.Color('#e6f2ff') };
  for (let i = 0; i < 5; i++) {
    const y = 0.09 + i * 0.1;
    rack.add(at(box(RW - 0.05, 0.085, RD - 0.04, nodeMat, 0.004), 0, y, 0));
    const set = [];
    for (let j = 0; j < 3; j++) {
      const led = at(box(0.014, 0.01, 0.006, new THREE.MeshStandardMaterial({ color: 0x000000, emissive: '#2bd46a', emissiveIntensity: 2.5 })), -0.13 + j * 0.028, y, RD / 2 - 0.018);
      led.userData.noHover = true;
      rack.add(led); set.push(led);
    }
    // Faceplate label strip.
    rack.add(at(box(0.12, 0.012, 0.004, mat('#d9d6ce', { rough: 0.9 })), 0.08, y, RD / 2 - 0.018));
    leds.push(set);
  }
  // Switch on top and the five cables you can pull.
  const switchY = 0.59;
  rack.add(at(box(RW - 0.05, 0.05, RD - 0.04, mat('#2a2d36', { rough: 0.4, metal: 0.5 }), 0.004), 0, switchY, 0));
  const cableColors = ['#ffd200', '#40c4ff', '#2bd46a', '#ff8a1f', '#b05cff'];
  const cables = [];
  for (let i = 0; i < 5; i++) {
    const y = 0.09 + i * 0.1;
    const a = new THREE.Vector3(0.12, y, RD / 2 - 0.01);
    const b = new THREE.Vector3(-0.15 + i * 0.06, switchY, RD / 2 - 0.01);
    const mid = new THREE.Vector3((a.x + b.x) / 2 + 0.06, (a.y + b.y) / 2, RD / 2 + 0.05);
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.0045, 6, false), mat(cableColors[i], { rough: 0.5 }));
    tube.castShadow = true;
    rack.add(tube);
    const unplugged = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, new THREE.Vector3(a.x + 0.05, a.y - 0.06, RD / 2 + 0.08), new THREE.Vector3(a.x + 0.02, 0.04, RD / 2 + 0.12)), 16, 0.0045, 6, false), mat(cableColors[i], { rough: 0.5 }));
    unplugged.visible = false;
    rack.add(unplugged);
    cables.push({ tube, unplugged });
  }
  at(rack, 0.5, 0, -0.42);
  add(rack);
  register('rack', rack, { label: 'Server rack', hint: 'A live 5-node Raft cluster. Pull a cable.', view: { pos: [0.82, 0.62, 0.72], target: [0.5, 0.36, -0.3] } });

  // ---------------------------------------------------------------- back wall: whiteboard, clock, calendar
  const wb = group(
    at(box(1.12, 0.71, 0.02, mat('#b9bcc2', { rough: 0.3, metal: 0.6 }), 0.006), 0, 0, 0),
    at(plane(1.08, 0.675, boardMat()), 0, 0, 0.011),
    at(box(0.9, 0.018, 0.05, mat('#b9bcc2', { rough: 0.3, metal: 0.6 })), 0, -0.36, 0.025),
    at(cyl(0.008, 0.008, 0.12, mat('#1f4fa8'), 8), -0.2, -0.345, 0.03, 0, 0, Math.PI / 2),
    at(cyl(0.008, 0.008, 0.12, mat('#c22d1f'), 8), -0.05, -0.345, 0.03, 0, 0, Math.PI / 2),
  );
  at(wb, 0.2, 1.8, WZ + T / 2 + 0.012);
  add(wb);
  register('whiteboard', wb, { label: 'Whiteboard', hint: 'The whole stack, and what I know.', view: { pos: [0.2, 1.76, 0.75], target: [0.2, 1.79, -0.75], fit: 1.2 } });

  const clock = new THREE.Group();
  clock.add(at(cyl(0.15, 0.15, 0.03, mat('#15151e', { rough: 0.4 }), 40), 0, 0, 0, 0, Math.PI / 2));
  clock.add(at(new THREE.Mesh(new THREE.CircleGeometry(0.135, 40), new THREE.MeshStandardMaterial({ map: clockTex(), roughness: 0.6 })), 0, 0, 0.016));
  const secondHand = at(box(0.003, 0.12, 0.002, mat('#e10600')), 0, 0.05, 0.02);
  const secondPivot = new THREE.Group(); secondPivot.position.z = 0.0; secondPivot.add(secondHand);
  clock.add(secondPivot);
  at(clock, 0.95, 2.28, WZ + T / 2 + 0.016);
  add(clock);
  register('clock', clock, { label: 'Clock', hint: 'Fixed at 2 a.m. On purpose.' });

  const calTex = canvasTex(512, 700, () => {});
  drawCalendar(calTex, null);
  const calendar = group(
    at(plane(0.3, 0.41, new THREE.MeshStandardMaterial({ map: calTex, roughness: 0.9 })), 0, 0, 0),
    at(cyl(0.006, 0.006, 0.01, mat('#c9c6bf', { metal: 0.8 }), 8), 0, 0.21, 0.004, 0, 0, 0),
  );
  at(calendar, 1.02, 1.62, WZ + T / 2 + 0.004, 0, 0, 0.02);
  add(calendar);
  register('calendar', calendar, { label: 'Race calendar', hint: 'The next Grand Prix, live.', view: { pos: [0.92, 1.58, 0.35], target: [1.02, 1.6, -0.75] } });

  // IU poster under the race calendar, to the right of the timing screen.
  const iuT = iuPosterTex();
  const iu = group(
    at(box(0.3, 0.4, 0.016, mat('#111216', { rough: 0.45, metal: 0.2 })), 0, 0, 0),
    at(plane(0.27, 0.36, new THREE.MeshStandardMaterial({ map: iuT, emissive: 0xffffff, emissiveMap: iuT, emissiveIntensity: 0.16, roughness: 0.7 })), 0, 0, 0.0085),
  );
  at(iu, 1.0, 1.165, WZ + T / 2 + 0.01);
  add(iu);
  register('iu', iu, { label: 'Indiana University', hint: 'Where the hoodie came from.' });

  // F1 blueprint poster on the left wall.
  const posterTex = blueprintTex();
  const poster = at(plane(0.62, 0.86, new THREE.MeshStandardMaterial({ map: posterTex, roughness: 0.8 })), L + 0.012, 1.55, 0.55, Math.PI / 2);
  add(poster);
  register('poster', poster, { label: 'Blueprint', hint: 'Off the clock: Formula 1.' });

  // Ferrari, Hamilton 44, on the back wall between the window and the whiteboard.
  // A faint glow from the print itself keeps it readable at 2 a.m.
  const sfTex = ferrariTex();
  const sf = group(
    at(box(0.52, 0.72, 0.02, mat('#0e0e0e', { rough: 0.45, metal: 0.25 })), 0, 0, 0),
    at(plane(0.48, 0.686, new THREE.MeshStandardMaterial({ map: sfTex, emissive: 0xffffff, emissiveMap: sfTex, emissiveIntensity: 0.42, roughness: 0.5 })), 0, 0, 0.0105),
  );
  at(sf, -0.665, 1.69, WZ + T / 2 + 0.012);
  add(sf);
  register('ferrari', sf, { label: 'Hamilton, Ferrari', hint: 'Forza.' });

  // ---------------------------------------------------------------- bookshelf
  const shelf = new THREE.Group();
  const shelfMat = mat('#2a2f3a', { rough: 0.6 });
  const SW = 0.82, SH = 1.9, SD = 0.3;
  shelf.add(at(box(0.025, SH, SD, shelfMat), -SW / 2, SH / 2, 0), at(box(0.025, SH, SD, shelfMat), SW / 2, SH / 2, 0), at(box(SW, SH, 0.01, shelfMat), 0, SH / 2, -SD / 2));
  const levels = [0.04, 0.44, 0.84, 1.24, 1.64, 1.89];
  levels.forEach((y) => shelf.add(at(box(SW, 0.022, SD, shelfMat), 0, y, 0)));
  const bookMeshes = [];
  let bx = -SW / 2 + 0.03, level = 2;
  books.forEach((b, i) => {
    const th = b.kind === 'paper' ? 0.022 + (i % 3) * 0.004 : 0.042 + (i % 2) * 0.01;
    if (bx + th > SW / 2 - 0.03) { bx = -SW / 2 + 0.03; level = 1; }
    const m = [mat(b.color, { rough: 0.8 }), mat(b.color, { rough: 0.8 }), mat('#efe9dc', { rough: 1 }), mat('#efe9dc', { rough: 1 }), new THREE.MeshStandardMaterial({ map: spineTex(b), roughness: 0.75 }), mat(b.color, { rough: 0.8 })];
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(th, b.h, 0.19), m);
    mesh.castShadow = true; mesh.receiveShadow = true;
    const lean = b.f1 ? -0.12 : 0;
    at(mesh, bx + th / 2, levels[level] + 0.011 + b.h / 2, 0.03, 0, 0, lean);
    mesh.userData.book = i;
    shelf.add(mesh); bookMeshes.push(mesh);
    bx += th + 0.002 + (b.f1 ? 0.02 : 0);
  });
  // A mini helmet, a stack of printouts, a plant.
  const helmet = group(
    at(new THREE.Mesh(new THREE.SphereGeometry(0.07, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.62), mat('#f2f2f2', { rough: 0.25 })), 0, 0.06, 0),
    at(new THREE.Mesh(new THREE.SphereGeometry(0.071, 24, 8, -0.9, 1.8, 1.0, 0.45), mat('#101014', { rough: 0.05, metal: 0.6 })), 0, 0.06, 0, Math.PI / 2),
    at(new THREE.Mesh(new THREE.TorusGeometry(0.069, 0.006, 8, 32), mat('#e10600', { rough: 0.3 })), 0, 0.075, 0, 0, Math.PI / 2, 0),
    at(cyl(0.05, 0.06, 0.03, mat('#15151e')), 0, 0.015, 0),
  );
  at(helmet, 0.22, levels[3] + 0.012, 0.0, -0.6);
  shelf.add(helmet);
  for (let i = 0; i < 6; i++) shelf.add(at(box(0.22, 0.006, 0.28, mat(i % 2 ? '#f4f1e8' : '#ebe6d8', { rough: 1 })), -0.2 + (i % 2) * 0.004, levels[3] + 0.014 + i * 0.007, 0, (i - 3) * 0.03));
  shelf.add(at(cyl(0.05, 0.04, 0.09, mat('#d9d6ce')), 0.25, levels[4] + 0.055, 0));
  const leaves = new THREE.Mesh(new THREE.IcosahedronGeometry(0.09, 0), mat('#3f7a3f', { rough: 0.8 }));
  shelf.add(at(leaves, 0.25, levels[4] + 0.16, 0));
  const pot = shelf.children[shelf.children.length - 2];
  shelf.add(at(box(0.16, 0.1, 0.12, mat('#15151e', { rough: 0.4 }), 0.01), -0.22, levels[4] + 0.062, 0));
  at(shelf, 1.58, 0, -0.6);
  add(shelf);
  register('shelf', shelf, { label: 'Bookshelf', hint: 'Papers and books, with notes.', view: { pos: [1.35, 1.15, 0.85], target: [1.58, 0.95, -0.6] } });
  // The helmet and the plant sit on the shelf but answer for themselves.
  register('helmet', helmet, { label: 'Mini helmet', hint: 'Click to inspect. Gently.' });
  const plant = new THREE.Group();
  shelf.add(plant); plant.add(pot, leaves);
  register('plant', plant, { label: 'Plant', hint: 'Thriving, somehow.' });

  // ---------------------------------------------------------------- chair
  const chairMat = mat('#1c1d22', { rough: 0.8 });
  const chair = group(
    at(box(0.5, 0.08, 0.48, chairMat, 0.03), 0, 0.48, 0),
    at(box(0.46, 0.62, 0.07, chairMat, 0.03), 0, 0.84, 0.24, 0, 0.12),
    at(cyl(0.025, 0.025, 0.36, steel, 10), 0, 0.27, 0),
    ...[0, 1, 2, 3, 4].map((i) => at(box(0.3, 0.025, 0.04, steel), Math.cos(i * 1.2566) * 0.14, 0.06, Math.sin(i * 1.2566) * 0.14, -i * 1.2566)),
    ...[0, 1, 2, 3, 4].map((i) => at(new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), steel), Math.cos(i * 1.2566) * 0.28, 0.025, Math.sin(i * 1.2566) * 0.28)),
  );
  // Me at the desk, facing the main monitor: crimson IU hoodie, hood up, white socks.
  // Sits left of the monitor's line of sight from the default camera; fades out when the camera zooms in.
  const me = buildMe();
  chair.add(me);
  at(chair, -0.33, 0, 0.3, -0.27);
  add(chair);
  register('me', me, { label: 'Vijay', hint: 'Hood up. Do not disturb.' });

  if (lite) root.traverse((o) => { if (o.isMesh) o.castShadow = false; });

  // ---------------------------------------------------------------- per-frame updates
  const state = { activity: 0, mugsShown: 1, sleepShown: false };
  const tmp = new THREE.Vector3();
  let raftAcc = 0;

  function tick(t, dt) {
    main.update(t);
    timing.update(t, state.activity);
    state.activity = Math.max(0, state.activity - dt * 0.35);

    if (!reduced) me.userData.tick?.(t, dt);

    // A soft pulse on the ceiling bulb, once, so people find the big light.
    if (!bulbState.on && bulbState.hintUntil) {
      if (t < bulbState.hintUntil) {
        const k = 0.5 - 0.5 * Math.cos((t - bulbState.hintStart) * 3.2);
        ceilGlass.emissiveIntensity = 0.04 + k * 0.7;
        filament.material.emissiveIntensity = 0.1 + k * 1.6;
      } else {
        bulbState.hintUntil = 0;
        ceilGlass.emissiveIntensity = 0.04;
        filament.material.emissiveIntensity = 0.1;
      }
    }

    // Clock: the second hand moves, the hour never does.
    secondPivot.rotation.z = -Math.floor(t % 60) * (Math.PI * 2 / 60);

    // Weather.
    if (!reduced) sky.fogTex.offset.x = (t * 0.006) % 1;
    if (sky.raining()) { if (!reduced) sky.rainTex.offset.y = (t * 0.22) % 1; glass.material.opacity = 0.75; }
    else glass.material.opacity = 0;

    // Fans.
    towerState.boost = Math.max(0, towerState.boost - dt * 0.25);
    const fanSpeed = 6 + state.activity * 16 + towerState.boost * 40;
    if (!reduced) fans.forEach((f) => { f.rotation.z += dt * fanSpeed; });

    // Steam on the newest mug.
    if (!reduced) steam.update(t);

    // Raft runs all the time; the LEDs show it.
    raftAcc += Math.min(dt, 0.1) * 1000;
    while (raftAcc > 25) { raft.step(25); raftAcc -= 25; }
    raft.nodes.forEach((n, i) => {
      const [p, role, act] = leds[i];
      const flashing = raft.now - n.flash < 110;
      p.material.emissive.copy(n.alive ? ledColor.power : ledColor.dead);
      p.material.emissiveIntensity = n.alive ? 2.2 : (Math.floor(t * 2) % 2 ? 3 : 0.3);
      const blink = Math.floor(t * 4) % 2;
      if (!n.alive) role.material.emissive.copy(ledColor.off);
      else if (n.state === 'leader') role.material.emissive.copy(ledColor.leader);
      else if (n.state === 'candidate') role.material.emissive.copy(blink ? ledColor.candidate : ledColor.off);
      else role.material.emissive.copy(ledColor.off);
      role.material.emissiveIntensity = 3;
      act.material.emissive.copy(flashing && n.alive && !n.cut ? ledColor.act : ledColor.off);
      act.material.emissiveIntensity = 3;
      cables[i].tube.visible = !n.cut;
      cables[i].unplugged.visible = n.cut;
    });

    // Phone.
    if (phoneState.ringing) {
      if (!reduced) phone.position.x = 0.64 + Math.sin(t * 90) * 0.0012 * (Math.floor(t * 1.5) % 2);
      drawPhone(phoneTex, phoneState, t);
    }

    // Car.
    if (carState.running) {
      const target = 0.16 + Math.min(carState.lap, 4) * 0.025;
      carState.speed += (target - carState.speed) * Math.min(1, dt * 1.5);
      carState.u = (carState.u + dt * carState.speed) % 1;
      placeCar(car, track, carState.u);
      car.userData.wheels.forEach((w) => { w.rotation.x -= dt * carState.speed * 60; });
      car.userData.onLap?.(carState, t);
    }
  }

  // ---------------------------------------------------------------- actions used by main.js
  const actions = {
    sky, timing, raft, carState, phoneState, towerState, state, bookMeshes, drawer, items,
    setWeather(w) {
      sky.paint(w);
      const day = w.day;
      const kind = w.kind;
      lights.window.color.set(day ? '#dfe8ff' : '#7f96c8');
      lights.window.intensity = day ? (kind === 'clear' ? 1.4 : 0.9) : (kind === 'clear' ? 0.55 : 0.35);
      hemiBase = day ? 0.5 : 0.32;
      lights.hemi.intensity = hemiBase + (bulbState.on ? 0.12 : 0);
    },
    setRace(race) { drawCalendar(calTex, race); },
    toggleLamp() {
      lampState.on = !lampState.on;
      lights.lamp.intensity = lampState.on ? 14 : 0;
      bulbMat.emissiveIntensity = lampState.on ? 3 : 0.05;
      return lampState.on;
    },
    hintBulb(t, seconds = 6) {
      if (bulbState.on || reduced) return;
      bulbState.hintStart = t; bulbState.hintUntil = t + seconds;
    },
    toggleBulb() {
      bulbState.on = !bulbState.on;
      bulbState.hintUntil = 0;
      const on = bulbState.on;
      ceilLight.intensity = on ? 3.4 : 0;
      ceilGlass.emissiveIntensity = on ? 1.3 : 0.04;
      filament.material.emissiveIntensity = on ? 2.4 : 0.1;
      lights.hemi.color.copy(on ? hemiWarm : hemiCool);
      lights.hemi.intensity = hemiBase + (on ? 0.12 : 0);
      return on;
    },
    addMug() {
      if (state.mugsShown >= mugSpots.length) return state.mugsShown;
      const m = mugs.children[state.mugsShown];
      m.visible = true;
      state.mugsShown += 1;
      const [x, z] = mugSpots[state.mugsShown - 1];
      steam.position.set(x, DY + 0.1, z);
      return state.mugsShown;
    },
    growMug(i, s) { mugs.children[i].scale.setScalar(s); },
    showSleepNote() { sleepNote.visible = true; state.sleepShown = true; },
    ring(on, t) { phoneState.ringing = on; if (on) phoneState.t0 = t; drawPhone(phoneTex, phoneState, t); phone.position.x = 0.64; },
    answer() { phoneState.answered = true; phoneState.ringing = false; drawPhone(phoneTex, phoneState, 0); phone.position.x = 0.64; },
    bump(a = 0.25) { state.activity = Math.min(1, state.activity + a); },
    startLap(onLap) { car.userData.onLap = onLap; if (!carState.running) { carState.running = true; carState.speed = 0.02; carState.start = performance.now(); carState.lapStartU = carState.u; } },
    stopCar() { carState.running = false; },
    drawerOpen: (open) => drawer,
  };
  actions.me = me;
  return { root, items, tick, actions, lampState, bulbState };
}

// ---------------------------------------------------------------------- helpers

function makeCar() {
  const red = mat('#e10600', { rough: 0.35, metal: 0.2 });
  const dark = mat('#15151e', { rough: 0.4, metal: 0.3 });
  const tyre = mat('#0c0c0e', { rough: 0.85 });
  const S = 0.11; // overall length
  const car = group(
    at(box(S * 0.62, S * 0.07, S * 0.16, red, 0.002), 0, S * 0.08, 0),
    at(box(S * 0.34, S * 0.05, S * 0.08, red, 0.002), S * 0.42, S * 0.065, 0),
    at(box(S * 0.1, S * 0.012, S * 0.34, dark), S * 0.58, S * 0.035, 0),
    at(box(S * 0.08, S * 0.09, S * 0.3, dark), -S * 0.42, S * 0.17, 0),
    at(box(S * 0.28, S * 0.06, S * 0.3, red, 0.002), -S * 0.02, S * 0.08, 0),
    at(box(S * 0.12, S * 0.05, S * 0.08, dark, 0.003), S * 0.08, S * 0.135, 0),
  );
  const halo = new THREE.Mesh(new THREE.TorusGeometry(S * 0.07, S * 0.008, 6, 16, Math.PI), dark);
  halo.position.set(S * 0.05, S * 0.15, 0); halo.rotation.set(0, Math.PI / 2, 0);
  car.add(halo);
  const wheels = [];
  for (const [x, z] of [[S * 0.33, S * 0.17], [S * 0.33, -S * 0.17], [-S * 0.3, S * 0.18], [-S * 0.3, -S * 0.18]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(S * 0.07, S * 0.07, S * (x < 0 ? 0.11 : 0.09), 18), tyre);
    w.geometry.rotateX(Math.PI / 2);
    w.position.set(x, S * 0.07, z); w.castShadow = true;
    const band = new THREE.Mesh(new THREE.TorusGeometry(S * 0.05, S * 0.006, 6, 18), mat('#ff2a1f', { rough: 0.5 }));
    band.position.z = (z > 0 ? 1 : -1) * S * 0.05;
    w.add(band);
    car.add(w); wheels.push(w);
  }
  car.userData.wheels = wheels;
  car.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return car;
}

const up = new THREE.Vector3(0, 1, 0);
function placeCar(car, track, u) {
  const p = track.getPointAt(u);
  const tan = track.getTangentAt(u);
  car.position.copy(p);
  car.rotation.set(0, Math.atan2(-tan.z, tan.x), 0);
}

function makeSteam() {
  const g = new THREE.Group();
  const puffs = [];
  const m = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.08, depthWrite: false });
  for (let i = 0; i < 5; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), m.clone());
    g.add(p); puffs.push(p);
  }
  g.update = (t) => {
    puffs.forEach((p, i) => {
      const k = (t * 0.35 + i / puffs.length) % 1;
      p.position.set(Math.sin(t + i) * 0.008, k * 0.12, Math.cos(t * 0.7 + i) * 0.006);
      p.scale.setScalar(0.6 + k * 1.8);
      p.material.opacity = 0.09 * (1 - k);
    });
  };
  return g;
}

function drawPhone(tex, s, t) {
  const ctx = tex.userData.ctx; const W = 256, H = 512;
  ctx.fillStyle = '#05060a'; ctx.fillRect(0, 0, W, H);
  if (s.ringing) {
    const pulse = 0.5 + Math.sin(t * 8) * 0.5;
    const g = ctx.createRadialGradient(W / 2, 200, 10, W / 2, 200, 120);
    g.addColorStop(0, `rgba(43,212,106,${0.25 + pulse * 0.25})`); g.addColorStop(1, 'rgba(43,212,106,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff'; ctx.font = '700 30px "Titillium Web"'; ctx.textAlign = 'center';
    ctx.fillText('Incoming call', W / 2, 120);
    ctx.font = '600 22px "Titillium Web"'; ctx.fillStyle = '#9aa1b0'; ctx.fillText('Ridgeline Plumbing', W / 2, 156);
    ctx.fillStyle = '#2bd46a'; ctx.beginPath(); ctx.arc(W / 2, 400, 36, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#05060a'; ctx.font = '700 18px "Titillium Web"'; ctx.fillText('answer', W / 2, 406);
  } else if (s.answered) {
    ctx.fillStyle = '#2bd46a'; ctx.font = '700 26px "Titillium Web"'; ctx.textAlign = 'center';
    ctx.fillText('On a call', W / 2, 140);
  } else {
    ctx.fillStyle = '#eef'; ctx.font = '300 88px "Titillium Web"'; ctx.textAlign = 'center';
    ctx.fillText('2:00', W / 2, 190);
    ctx.font = '600 20px "Titillium Web"'; ctx.fillStyle = '#9aa1b0'; ctx.fillText('do not disturb', W / 2, 226);
  }
  ctx.textAlign = 'left';
  tex.needsUpdate = true;
}

function blueprintTex() {
  return canvasTex(620, 860, (ctx, W, H) => {
    ctx.fillStyle = '#123a6b'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 20) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 20) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2.5;
    // Top view of a car.
    const cx = W / 2;
    ctx.beginPath();
    ctx.moveTo(cx - 8, 120); ctx.lineTo(cx + 8, 120); ctx.lineTo(cx + 22, 300); ctx.lineTo(cx + 60, 360); ctx.lineTo(cx + 62, 520); ctx.lineTo(cx + 40, 640); ctx.lineTo(cx - 40, 640); ctx.lineTo(cx - 62, 520); ctx.lineTo(cx - 60, 360); ctx.lineTo(cx - 22, 300); ctx.closePath(); ctx.stroke();
    ctx.strokeRect(cx - 150, 100, 300, 26);
    ctx.strokeRect(cx - 120, 660, 240, 40);
    for (const [x, y, w, h] of [[cx - 140, 220, 46, 100], [cx + 94, 220, 46, 100], [cx - 150, 560, 58, 120], [cx + 92, 560, 58, 120]]) ctx.strokeRect(x, y, w, h);
    ctx.beginPath(); ctx.ellipse(cx, 430, 30, 46, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(cx, 80); ctx.lineTo(cx, 740); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = '600 22px "Titillium Web"';
    ctx.fillText('GENERAL ARRANGEMENT · TOP', 30, 50);
    ctx.font = '500 16px "JetBrains Mono"'; ctx.fillText('scale 1:20 · drawn at 2 a.m.', 30, 800);
    ctx.fillText('drag: yes  ·  sleep: no', 30, 826);
  });
}

// Poster: a modern Ferrari F1 car in profile, red and carbon, number 44. Drawn, no logos.
function drawSF(ctx, ox, oy, k) {
  // Side view, nose to the right. Units are centimetres of a real car; 1 unit = k px.
  ctx.save(); ctx.translate(ox, oy); ctx.scale(k, k);
  const G = 0; // ground line
  const P = (pts) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); };
  const RED = ctx.createLinearGradient(0, G - 100, 0, G - 10);
  RED.addColorStop(0, '#ff3b2a'); RED.addColorStop(0.45, '#dc0a0a'); RED.addColorStop(1, '#8e0405');
  const CARBON = '#121212';

  // Shadow on the ground.
  ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); ctx.ellipse(300, G + 2, 300, 7, 0, 0, Math.PI * 2); ctx.fill();

  // Rear wing: endplate, beam wing, main plane and flap.
  ctx.fillStyle = CARBON; P([[20, G - 110], [70, G - 110], [70, G - 100], [60, G - 62], [30, G - 58], [20, G - 70]]); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = CARBON; ctx.fillRect(30, G - 54, 40, 4);
  ctx.fillStyle = RED; ctx.fillRect(16, G - 114, 62, 6);
  ctx.fillStyle = RED; ctx.fillRect(18, G - 104, 56, 4);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(16, G - 108, 62, 1.4);
  ctx.fillStyle = CARBON; ctx.fillRect(64, G - 100, 5, 48);

  // Floor and plank.
  ctx.fillStyle = CARBON; P([[64, G - 22], [530, G - 18], [530, G - 11], [70, G - 13]]); ctx.fill();

  // Main body: gearbox, engine cover, airbox, cockpit, nose.
  ctx.fillStyle = RED;
  P([[66, G - 26], [70, G - 50], [128, G - 58], [196, G - 70], [228, G - 88], [250, G - 98], [268, G - 98],
     [276, G - 84], [288, G - 68], [338, G - 66], [392, G - 58], [446, G - 46], [500, G - 35], [548, G - 26],
     [560, G - 21], [548, G - 16], [480, G - 21], [372, G - 24], [204, G - 20], [120, G - 20]]);
  ctx.fill();
  // Airbox intake, dark.
  ctx.fillStyle = CARBON; P([[262, G - 96], [270, G - 96], [276, G - 86], [268, G - 86]]); ctx.fill();
  // Shark fin, a touch lighter.
  ctx.fillStyle = 'rgba(255,90,70,.35)'; P([[250, G - 97], [92, G - 64], [92, G - 57], [214, G - 77]]); ctx.fill();
  // Sidepod with its undercut in shadow.
  ctx.fillStyle = 'rgba(0,0,0,.42)'; P([[206, G - 22], [352, G - 26], [358, G - 34], [214, G - 34]]); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(206, G - 36); ctx.quadraticCurveTo(280, G - 54, 356, G - 40); ctx.stroke();
  // Gloss along the top.
  ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(132, G - 57); ctx.lineTo(196, G - 69); ctx.lineTo(228, G - 87); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(342, G - 65); ctx.lineTo(446, G - 45); ctx.lineTo(540, G - 27); ctx.stroke();
  // White livery flash on the engine cover, and the carbon lower nose.
  ctx.fillStyle = '#f4f4f4'; P([[140, G - 50], [214, G - 62], [218, G - 57], [146, G - 46]]); ctx.fill();
  ctx.fillStyle = CARBON; P([[372, G - 24], [480, G - 21], [548, G - 16], [520, G - 15], [470, G - 17], [372, G - 19]]); ctx.fill();
  // Numbers.
  ctx.fillStyle = '#ffffff'; ctx.font = 'italic 700 22px "Titillium Web"'; ctx.textAlign = 'center';
  ctx.fillText('44', 392, G - 31);
  ctx.font = 'italic 700 15px "Titillium Web"'; ctx.fillText('44', 176, G - 33);

  // Driver: white helmet, dark visor, then the halo over it.
  ctx.fillStyle = '#f2f2f2'; ctx.beginPath(); ctx.arc(306, G - 74, 11, Math.PI, 0); ctx.lineTo(317, G - 68); ctx.lineTo(295, G - 68); ctx.fill();
  ctx.fillStyle = '#1b1b1b'; ctx.fillRect(304, G - 78, 13, 4.5);
  ctx.strokeStyle = CARBON; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(278, G - 84); ctx.quadraticCurveTo(306, G - 100, 344, G - 66); ctx.stroke();
  // Mirror.
  ctx.fillStyle = CARBON; ctx.fillRect(334, G - 76, 12, 4); ctx.fillRect(338, G - 72, 2, 6);

  // Front wing: two elements and an endplate.
  ctx.fillStyle = CARBON; P([[468, G - 12], [592, G - 9], [592, G - 5], [470, G - 8]]); ctx.fill();
  ctx.fillStyle = RED; P([[488, G - 20], [588, G - 17], [588, G - 13], [490, G - 16]]); ctx.fill();
  ctx.fillStyle = CARBON; P([[566, G - 30], [594, G - 28], [594, G - 4], [566, G - 5]]); ctx.fill();

  // Suspension arms.
  ctx.strokeStyle = CARBON; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(462, G - 36); ctx.lineTo(392, G - 50); ctx.moveTo(462, G - 36); ctx.lineTo(400, G - 30);
  ctx.moveTo(104, G - 36); ctx.lineTo(160, G - 44); ctx.moveTo(104, G - 36); ctx.lineTo(156, G - 28); ctx.stroke();

  // Wheels: low-profile tyres, a coloured sidewall band, black wheel covers.
  for (const x of [104, 462]) {
    ctx.fillStyle = '#0c0c0c'; ctx.beginPath(); ctx.arc(x, G - 36, 36, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2a2a2a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, G - 36, 33, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#f2c230'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(x, G - 36, 28.5, -2.6, -0.5); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, G - 36, 28.5, 0.55, 2.6); ctx.stroke();
    const rim = ctx.createRadialGradient(x - 6, G - 42, 2, x, G - 36, 25);
    rim.addColorStop(0, '#3a3a3a'); rim.addColorStop(1, '#141414');
    ctx.fillStyle = rim; ctx.beginPath(); ctx.arc(x, G - 36, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d10a0a'; ctx.beginPath(); ctx.arc(x, G - 36, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function ferrariTex() {
  return canvasTex(600, 857, (ctx, W, H) => {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0c0707'); bg.addColorStop(0.55, '#1f0808'); bg.addColorStop(1, '#070404');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(W / 2, 560, 20, W / 2, 560, 360);
    glow.addColorStop(0, 'rgba(230,40,30,.30)'); glow.addColorStop(1, 'rgba(230,40,30,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    // Giant 44 behind the car.
    ctx.fillStyle = 'rgba(225,20,20,.22)'; ctx.font = 'italic 700 420px "Titillium Web"'; ctx.textAlign = 'center';
    ctx.fillText('44', W / 2 + 14, 545);
    // Speed lines behind the car.
    ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.lineWidth = 2;
    for (let i = 0; i < 14; i++) { const y = 500 + i * 7; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(40 + (i % 4) * 26, y); ctx.stroke(); }
    // The car, almost edge to edge.
    drawSF(ctx, 2, 600, 0.99);
    // Type.
    ctx.textAlign = 'left'; ctx.fillStyle = '#ffffff';
    ctx.font = '700 92px "Titillium Web"'; ctx.fillText('HAMILTON', 34, 150);
    ctx.fillStyle = '#ffd200'; ctx.fillRect(38, 172, 54, 4);
    ctx.font = '600 24px "Titillium Web"'; ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillText('SCUDERIA FERRARI', 104, 182);
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.font = '500 17px "JetBrains Mono"';
    ctx.fillText('No. 44 · now in red', 38, 772);
    ctx.fillText('7x world champion', 38, 800);
  });
}

function legoSticker(text) {
  return canvasTex(128, 64, (ctx, W, H) => {
    ctx.fillStyle = '#c4120c'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffffff'; ctx.font = 'italic 700 46px "Titillium Web"'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, W / 2, H / 2 + 2);
  });
}

// A brick-built Ferrari on the desk. Every part is a brick or plate with studs.
function buildLegoCar() {
  const P = 0.0085;                  // stud pitch
  const PLATE = P * 0.4, BRICK = P * 1.2;
  const plastic = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.28, metalness: 0 });
  const RED = plastic('#c4120c'), BLACK = plastic('#1b1b1d'), WHITE = plastic('#f2f2ee'), GREY = plastic('#8d9196'), YEL = plastic('#f2c230');
  const car = new THREE.Group();
  const studGeo = new THREE.CylinderGeometry(P * 0.3, P * 0.3, P * 0.2, 12);
  // brick(x0, z0, lenStuds, widthStuds, y0, height, mat, studs)
  const brick = (sx, sz, l, w, y0, hgt, m, studs = true) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(l * P - 0.0002, hgt, w * P - 0.0002), m);
    b.position.set((sx + l / 2) * P, y0 + hgt / 2, (sz + w / 2) * P);
    b.castShadow = true; car.add(b);
    if (studs) for (let i = 0; i < l; i++) for (let j = 0; j < w; j++) {
      const st = new THREE.Mesh(studGeo, m);
      st.position.set((sx + i + 0.5) * P, y0 + hgt + P * 0.1, (sz + j + 0.5) * P);
      car.add(st);
    }
    return b;
  };
  const y1 = 0.0225;                                   // chassis sits at axle height
  brick(-12, -2, 25, 4, y1, PLATE, BLACK, false);      // floor
  brick(-11, -4, 14, 8, y1 - PLATE, PLATE, BLACK, false); // wide floor under sidepods
  brick(-4, -4, 9, 2, y1 + PLATE, BRICK, RED);         // left sidepod
  brick(-4, 2, 9, 2, y1 + PLATE, BRICK, RED);          // right sidepod
  brick(-10, -2, 14, 4, y1 + PLATE, BRICK, RED, false); // tub
  brick(-10, -1, 9, 2, y1 + PLATE + BRICK, BRICK, RED); // engine cover
  brick(-3, -1, 2, 2, y1 + PLATE + BRICK * 2, PLATE * 2, RED); // airbox
  brick(4, -1, 6, 2, y1 + PLATE, BRICK, RED);          // front of the tub
  brick(10, -1, 4, 2, y1 + PLATE, PLATE * 2, RED);     // nose
  brick(14, -1, 2, 2, y1 + PLATE, PLATE, RED, false);  // nose tip
  brick(13, -6, 3, 12, y1 - PLATE * 2, PLATE, BLACK);  // front wing
  brick(13, -6, 3, 1, y1 - PLATE, PLATE * 2, RED, false); brick(13, 5, 3, 1, y1 - PLATE, PLATE * 2, RED, false);
  brick(-14, -1, 2, 2, y1 + PLATE, BRICK * 2, BLACK, false); // rear wing pillar
  brick(-15, -5, 3, 10, y1 + PLATE + BRICK * 2.4, PLATE, RED); // rear wing
  brick(-15, -5, 3, 1, y1 + PLATE + BRICK * 0.6, BRICK * 1.8, BLACK, false); brick(-15, 4, 3, 1, y1 + PLATE + BRICK * 0.6, BRICK * 1.8, BLACK, false);
  brick(-11, -2, 1, 4, y1 + PLATE + BRICK, PLATE, WHITE, false); // white livery stripe
  // Driver: white helmet, dark visor, sitting in the cockpit.
  const head = new THREE.Mesh(new THREE.CylinderGeometry(P * 0.9, P * 0.9, P * 1.1, 16), WHITE);
  head.position.set(1.0 * P, y1 + PLATE + BRICK + P * 0.45, 0); car.add(head);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(P * 0.4, P * 0.35, P * 1.4), BLACK);
  visor.position.set(1.8 * P, y1 + PLATE + BRICK + P * 0.6, 0); car.add(visor);
  // Halo.
  const halo = new THREE.Mesh(new THREE.TorusGeometry(P * 1.6, P * 0.18, 6, 16, Math.PI), BLACK);
  halo.position.set(1.2 * P, y1 + PLATE + BRICK, 0); car.add(halo);
  // Wheels: black tyres, yellow sidewall dot, grey hubs.
  const tyreGeo = new THREE.CylinderGeometry(0.0225, 0.0225, 0.017, 24);
  const hubGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.0185, 16);
  for (const [x, z] of [[-9.5, -6.2], [-9.5, 6.2], [9.5, -5.8], [9.5, 5.8]]) {
    const t = new THREE.Mesh(tyreGeo, BLACK); t.rotation.x = Math.PI / 2; t.position.set(x * P, 0.0225, z * P); t.castShadow = true; car.add(t);
    const hb = new THREE.Mesh(hubGeo, GREY); hb.rotation.x = Math.PI / 2; hb.position.copy(t.position); car.add(hb);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.017, 0.0012, 6, 24), YEL); band.position.copy(t.position); band.position.z += Math.sign(z) * 0.0087; car.add(band);
  }
  // 44 stickers on the sidepods.
  const st = legoSticker('44');
  const stMat = new THREE.MeshStandardMaterial({ map: st, roughness: 0.35 });
  for (const side of [-1, 1]) {
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(P * 4, P * 2 * 0.5 + P * 0.2), stMat);
    pl.position.set(0.5 * P, y1 + PLATE + BRICK / 2, side * (4 * P + 0.0003));
    if (side < 0) pl.rotation.y = Math.PI;
    car.add(pl);
  }
  return car;
}

// ---------------------------------------------------------------- me
// A seated figure in the chair's frame: seat top at y = 0.52, facing -z.
function limb(a, b, r, m) {
  const v = new THREE.Vector3().subVectors(b, a);
  const len = v.length();
  const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 14), m);
  mesh.position.copy(a).addScaledVector(v, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize());
  mesh.castShadow = true; mesh.receiveShadow = true;
  return mesh;
}

function iuTex() {
  return canvasTex(160, 200, (ctx) => drawIU(ctx, '#ffffff', 6, 5, 190));
}

// The IU trident, from the official mark: all straight edges on a 74 x 94 grid.
// Drawn with its top-left at (x, y) and height h.
function drawIU(ctx, C, x, y, h) {
  const k = h / 94;
  ctx.save();
  ctx.translate(x, y); ctx.scale(k, k);
  ctx.fillStyle = C;
  // One path, one fill, so the parts join without seams.
  ctx.beginPath();
  const r = (x0, y0, x1, y1) => ctx.rect(x0, y0, x1 - x0, y1 - y0);
  r(25, 0, 50, 7);   // cap of the I
  r(30, 6.5, 44, 85.5);  // stem of the I
  r(25, 85, 50, 94); // base of the I
  r(0, 13, 24, 19); r(50, 13, 74, 19);  // serifs on the prongs
  r(6, 18.5, 19, 59.5); r(55, 18.5, 68, 59.5);  // prongs
  r(6, 59, 68, 66);                     // bottom of the U
  ctx.moveTo(6, 65.5); ctx.lineTo(68, 65.5); ctx.lineTo(60, 74); ctx.lineTo(14, 74); ctx.closePath();
  ctx.fill('nonzero');
  ctx.restore();
}

function iuPosterTex() {
  return canvasTex(480, 640, (ctx, W, H) => {
    const WH = '#ffffff';
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#a30d0d'); bg.addColorStop(1, '#8a0000');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 3;
    ctx.strokeRect(22, 22, W - 44, H - 44);
    drawIU(ctx, WH, (W - 236) / 2, 62, 300);
    ctx.fillStyle = WH; ctx.textAlign = 'center';
    ctx.font = '700 40px "Titillium Web", sans-serif';
    if ('letterSpacing' in ctx) ctx.letterSpacing = '10px';
    ctx.fillText('INDIANA', W / 2 + 5, 452);
    ctx.font = '600 24px "Titillium Web", sans-serif';
    if ('letterSpacing' in ctx) ctx.letterSpacing = '8px';
    ctx.fillText('UNIVERSITY', W / 2 + 4, 490);
    ctx.fillRect(W / 2 - 30, 522, 60, 3);
    ctx.font = '400 20px "JetBrains Mono", monospace';
    if ('letterSpacing' in ctx) ctx.letterSpacing = '4px';
    ctx.fillText('HOOSIERS', W / 2 + 2, 566);
  });
}

// The board's own white keeps it readable at 2 a.m. without a light pointed at it.
function boardMat() {
  const map = whiteboardTex();
  return new THREE.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.3, roughness: 0.35 });
}

function buildMe() {
  const g = new THREE.Group();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const crimson = mat('#b0242a', { rough: 0.9, extra: { emissive: new THREE.Color('#3d0809'), emissiveIntensity: 0.3 } });
  const crimsonDk = mat('#8a1a1f', { rough: 0.92, extra: { emissive: new THREE.Color('#2a0506'), emissiveIntensity: 0.25 } });
  const hoodMat = mat('#b0242a', { rough: 0.9, extra: { emissive: new THREE.Color('#3d0809'), emissiveIntensity: 0.3, side: THREE.DoubleSide } });
  const pants = mat('#2a3142', { rough: 0.85 });
  const shoe = mat('#6e4a30', { rough: 0.8, extra: { emissive: new THREE.Color('#1e130b'), emissiveIntensity: 0.2 } });
  const sole = mat('#e8e2d4', { rough: 0.9 });
  const skin = mat('#8a5a3c', { rough: 0.6, extra: { emissive: new THREE.Color('#2a160c'), emissiveIntensity: 0.15 } });
  const hair = mat('#0d0b0a', { rough: 0.7 });
  const cream = mat('#efe9dc', { rough: 0.6 });
  // Put a mesh built in g's coordinates into a pivot group whose origin sits at `o` (also in g's coordinates).
  const into = (grp, o, mesh) => { mesh.position.sub(o); grp.add(mesh); return mesh; };
  const pivot = (parent, at3, parentOrigin) => { const p = new THREE.Group(); p.position.copy(at3).sub(parentOrigin); parent.add(p); return p; };
  const blob = (r, m, sx = 1, sy = 1, sz = 1) => { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), m); b.scale.set(sx, sy, sz); b.castShadow = true; return b; };

  // Legs: a little apart and not quite matching, feet tucked unevenly.
  const knees = [V(-0.13, 0.585, -0.29), V(0.1, 0.59, -0.31)];
  const ankles = [V(-0.16, 0.11, -0.3), V(0.11, 0.11, -0.4)];
  [-1, 1].forEach((s, k) => {
    const hip = V(0.1 * s, 0.6, 0.06);
    g.add(limb(hip, knees[k], 0.072, pants));
    g.add(at(blob(0.07, pants, 1, 0.95, 1.05), knees[k].x, knees[k].y, knees[k].z));
    g.add(limb(knees[k], ankles[k], 0.056, pants));
    const f = ankles[k];
    // Brown sneakers: a rounded upper on a pale sole.
    g.add(at(blob(0.056, shoe, 1, 0.9, 1.1), f.x, 0.075, f.z + 0.005));
    g.add(at(blob(0.056, shoe, 1, 0.7, 2.05), f.x + s * 0.01, 0.05, f.z - 0.06, s * 0.12));
    g.add(at(blob(0.058, sole, 1.02, 0.28, 2.1), f.x + s * 0.01, 0.018, f.z - 0.06, s * 0.12));
  });
  g.add(at(blob(0.17, pants, 1.05, 0.55, 0.95), 0, 0.6, 0.05));

  // Upper body pivots at the hips so it can breathe and lean.
  const P0 = V(0, 0.6, 0.06);
  const upper = pivot(g, P0, V(0, 0, 0));
  // Hoodie body: soft, rounded, hunched a little toward the screen.
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.2, 8, 20), crimson);
  body.scale.set(1.38, 1, 0.86); body.castShadow = true;
  into(upper, P0, at(body, 0, 0.87, 0.07, 0, -0.14));
  // A broad, soft upper back, rounded over like someone leaning into the screen.
  into(upper, P0, at(blob(0.17, crimson, 1.28, 0.95, 0.72), 0, 0.95, 0.11, 0, -0.2));
  // Waistband, kangaroo pocket and drawstrings.
  into(upper, P0, at(blob(0.15, crimsonDk, 1.22, 0.3, 0.8), 0, 0.64, 0.085));
  into(upper, P0, at(box(0.22, 0.1, 0.02, crimsonDk, 0.01), 0, 0.72, -0.035, 0, -0.1));
  for (const s of [-1, 1]) into(upper, P0, at(cyl(0.006, 0.005, 0.14, cream, 6), 0.035 * s, 0.97, -0.065, 0, -0.25, s * 0.08));
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(0.084, 0.105), new THREE.MeshStandardMaterial({
    map: iuTex(), transparent: true, roughness: 0.8, emissive: new THREE.Color('#efe9dc'), emissiveIntensity: 0.12,
  }));
  into(upper, P0, at(logo, 0, 0.9, -0.062, Math.PI, 0.14));
  // Rounded shoulders so the arms grow out of the body, not off a box.
  const shoulders = [V(-0.17, 0.99, 0.05), V(0.17, 1.0, 0.05)];
  shoulders.forEach((sh) => into(upper, P0, at(blob(0.082, crimson, 1.1, 0.85, 1.05), sh.x * 1.02, sh.y, sh.z + 0.01)));

  // Arms: each pivots at the shoulder so the hands can move while typing.
  // Left hand rests at the edge of the keyboard; right hand is further out, on the keys.
  const elbows = [V(-0.23, 0.82, -0.1), V(0.22, 0.84, -0.13)];
  const wrists = [V(-0.13, 0.805, -0.33), V(0.17, 0.81, -0.35)];
  const arms = shoulders.map((sh, k) => {
    const arm = pivot(upper, sh, P0);
    const el = elbows[k], wr = wrists[k];
    into(arm, sh, limb(sh, el, 0.062, crimson));
    into(arm, sh, at(blob(0.058, crimson), el.x, el.y, el.z));
    into(arm, sh, limb(el, wr, 0.053, crimson));
    into(arm, sh, limb(el.clone().lerp(wr, 0.74), wr, 0.051, crimsonDk));
    const hand = blob(0.043, skin, 0.95, 0.55, 1.3);
    into(arm, sh, at(hand, wr.x * 0.97, 0.795, wr.z - 0.06, k ? -0.15 : 0.2));
    return arm;
  });

  // Head pivots at the neck. Hood up, a little forward, looking at the screen.
  const NK = V(0, 1.08, 0.03);
  const headPivot = pivot(upper, NK, P0);
  into(headPivot, NK, limb(V(0, 1.06, 0.035), V(0, 1.15, 0.015), 0.048, skin));
  const headC = V(0, 1.24, 0.0);
  const head = blob(0.108, skin, 0.93, 1.1, 1.04);
  into(headPivot, NK, at(head, headC.x, headC.y, headC.z));
  const hairShell = new THREE.Mesh(new THREE.SphereGeometry(0.114, 24, 16, 0, Math.PI * 2, 0, 1.75), hair);
  hairShell.scale.set(0.97, 1.1, 1.06);
  into(headPivot, NK, at(hairShell, headC.x, headC.y, headC.z, 0, 0.45));
  // Hood: one smooth shell, taller than the head, coming to a soft point at the top and
  // flaring out onto the shoulders. Open only where the face is.
  const prof = [[0.001, 0.205], [0.028, 0.2], [0.07, 0.18], [0.106, 0.14], [0.132, 0.082], [0.144, 0.012],
    [0.14, -0.06], [0.128, -0.11], [0.132, -0.145], [0.15, -0.17], [0.158, -0.19], [0.14, -0.205]].map(([r, y]) => new THREE.Vector2(r, y));
  const gap = 1.5;
  const hood = new THREE.Mesh(new THREE.LatheGeometry(prof, 40, Math.PI + gap / 2, Math.PI * 2 - gap), hoodMat);
  hood.scale.set(1, 1, 1.12); hood.castShadow = true;
  into(headPivot, NK, at(hood, 0, headC.y, headC.z + 0.03, 0.08));
  // The back of the hood lies on the shoulders in a soft fold.
  into(upper, P0, at(blob(0.14, hoodMat, 1.25, 0.5, 0.8), 0, 1.06, 0.11));
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.042, 12, 28), crimsonDk);
  into(upper, P0, at(collar, 0, 1.085, 0.045, 0, Math.PI / 2 - 0.2));
  headPivot.rotation.set(-0.16, 0.12, 0.04);

  // Small, uneven movement so he isn't a statue: breathing, a head that drifts, hands that type in bursts.
  const rnd = rng(44);
  let burstEnd = 0, nextBurst = 1.5;
  g.userData.tick = (t, dt = 0.016) => {
    const br = Math.sin(t * 1.35) * 0.5 + 0.5;
    upper.rotation.x = -0.02 + br * 0.018;
    upper.position.y = P0.y + br * 0.004;
    headPivot.rotation.x = -0.16 + Math.sin(t * 0.37) * 0.035;
    headPivot.rotation.y = 0.12 + Math.sin(t * 0.21 + 1) * 0.08;
    headPivot.rotation.z = 0.04 + Math.sin(t * 0.29) * 0.02;
    if (t > nextBurst) { burstEnd = t + 0.8 + rnd() * 2.2; nextBurst = burstEnd + 1 + rnd() * 4; }
    const typing = t < burstEnd;
    arms.forEach((a, k) => {
      const tap = typing ? Math.max(0, Math.sin(t * (17 + k * 4) + k * 2)) * 0.035 : 0;
      a.rotation.x = -tap;
      a.rotation.z = Math.sin(t * 0.5 + k) * 0.01;
    });
  };
  return g;
}
