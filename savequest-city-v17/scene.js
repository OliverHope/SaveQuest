function buildSaveQuestCity(THREE, host, onSelect) {
  'use strict';

  const defs = [
    { id: 'money', name: 'My Money', color: '#cf765d', x: -19, z: -16, lessons: 3, height: 11.1 },
    { id: 'bank', name: 'Bank & Savings', color: '#498675', x: -9, z: -6, lessons: 3, height: 13.8 },
    { id: 'debt', name: 'Borrow & Lend', color: '#7776b5', x: 1, z: -16, lessons: 3, height: 12.2 },
    { id: 'business', name: 'Own a Business', color: '#cda44d', x: 11, z: -6, lessons: 3, height: 15.9 },
    { id: 'portfolio', name: 'Build a Portfolio', color: '#5d9d96', x: 21, z: 4, lessons: 3, height: 12.5 },
    { id: 'flags', name: 'Red Flags', color: '#d88778', x: 1, z: 14, lessons: 1, height: 12.4 },
    { id: 'pause', name: 'Pause & Check', color: '#a294bc', x: -9, z: 14, lessons: 1, height: 13.3 },
    { id: 'security', name: 'Protect Your Data', color: '#6f8da8', x: -19, z: 4, lessons: 1, height: 13.0 }
  ];
  const sideModules = new Set(['flags', 'pause', 'security']);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#e9eee9');
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const canvas = renderer.domElement;
  canvas.className = 'sqb-city-canvas';
  canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:pan-y;';
  canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);
  if (getComputedStyle(host).position === 'static') host.style.position = 'relative';

  const camera = new THREE.OrthographicCamera(-35, 35, 35, -35, 0.1, 300);
  camera.position.set(47, 111, 66);
  camera.lookAt(1, 2.5, -1);
  camera.updateMatrixWorld();
  const sky = new THREE.HemisphereLight('#fff8eb', '#9caca7', 2.35);
  scene.add(sky);
  const sun = new THREE.DirectionalLight('#fff0d6', 3.1);
  sun.position.set(-30, 55, 24);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -39, right: 39, top: 36, bottom: -36, near: 1, far: 110 });
  sun.shadow.normalBias = 0.06;
  sun.shadow.bias = -0.00015;
  sun.shadow.radius = 3;
  sun.target.position.set(1, 0, -1);
  scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight('#d8e9ff', 1.0);
  fill.position.set(28, 20, -35);
  scene.add(fill);

  const geometries = new Set(), materials = new Set();
  const geometryCache = new Map(), materialCache = new Map(), batches = new Map();
  const buildings = new Map(), cityUtilities = new Map(), pickables = [], traffic = [], walkers = [];
  const v3 = new THREE.Vector3(), dummy = new THREE.Object3D();
  const raycaster = new THREE.Raycaster(), pointer = new THREE.Vector2();
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reducedMotion = motionQuery.matches;
  let visible = true, disposed = false, contextLost = false, frame = 0, lastTime = 0, elapsed = 0;
  let width = 1, height = 1, labelsDirty = true;
  let state = { selectedModule: null, currentModule: 'money', currentLessonIndex: 0, completedModules: [], lessonStates: {} };

  function geometry(key, make) {
    if (!geometryCache.has(key)) {
      const item = make();
      geometryCache.set(key, item); geometries.add(item);
    }
    return geometryCache.get(key);
  }
  function material(color, extra) {
    const key = color + JSON.stringify(extra || {});
    if (!materialCache.has(key)) {
      const item = new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.77, metalness: 0, flatShading: true }, extra));
      materialCache.set(key, item); materials.add(item);
    }
    return materialCache.get(key);
  }
  function ownMaterial(color, extra) {
    const item = new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.5, flatShading: true }, extra));
    materials.add(item); return item;
  }
  const unitBox = geometry('box', () => new THREE.BoxGeometry(1, 1, 1));
  const unitSphere = geometry('tree-crown', () => new THREE.IcosahedronGeometry(1, 1));
  function mesh(geo, mat, parent, x, y, z, shadow) {
    const item = new THREE.Mesh(geo, mat);
    item.position.set(x || 0, y || 0, z || 0);
    item.castShadow = !!shadow; item.receiveShadow = true;
    (parent || scene).add(item); return item;
  }
  function box(w, h, d, color, x, y, z, parent, shadow, extra) {
    const item = mesh(unitBox, typeof color === 'string' ? material(color, extra) : color, parent, x, y, z, shadow);
    item.scale.set(w, h, d); return item;
  }
  function cylinder(r, h, color, x, y, z, parent, sides, shadow) {
    const n = sides || 16;
    const geo = geometry('cylinder' + n, () => new THREE.CylinderGeometry(1, 1, 1, n));
    const item = mesh(geo, typeof color === 'string' ? material(color) : color, parent, x, y, z, shadow);
    item.scale.set(r, h, r); return item;
  }
  function group(parent, x, y, z) {
    const item = new THREE.Group(); item.position.set(x || 0, y || 0, z || 0);
    (parent || scene).add(item); return item;
  }
  // Repeated city fabric is drawn in a few shared instanced batches. Only the
  // eight landmarks and moving residents need individual scene objects.
  function instance(key, geo, mat, x, y, z, sx, sy, sz, rotation, shadow) {
    if (!batches.has(key)) batches.set(key, { geo, mat, matrices: [], shadow: !!shadow });
    dummy.position.set(x, y, z); dummy.rotation.set(0, rotation || 0, 0); dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix(); batches.get(key).matrices.push(dummy.matrix.clone());
  }
  function ibox(color, x, y, z, w, h, d, rotation, shadow, extra) {
    const mat = material(color, extra);
    instance('b' + mat.uuid + (shadow ? 's' : ''), unitBox, mat, x, y, z, w, h, d, rotation, shadow);
  }
  function crown(color, x, y, z, r) {
    const mat = material(color);
    instance('c' + mat.uuid, unitSphere, mat, x, y, z, r, r * 1.1, r, 0, false);
  }
  function flushInstances() {
    batches.forEach(batch => {
      const item = new THREE.InstancedMesh(batch.geo, batch.mat, batch.matrices.length);
      batch.matrices.forEach((matrix, index) => item.setMatrixAt(index, matrix));
      item.castShadow = batch.shadow; item.receiveShadow = true;
      item.instanceMatrix.needsUpdate = true; item.computeBoundingSphere(); scene.add(item);
    });
    batches.clear();
  }
  function tree(x, z, size, color, bottom) {
    const s = size || 1, y = bottom || 0.12;
    ibox('#927a61', x, y + s * 0.46, z, s * 0.12, s * 0.92, s * 0.12);
    crown(color || '#7ca38a', x, y + s * 1.17, z, s * 0.56);
  }
  function bench(x, z, rotation) {
    const r = rotation || 0;
    ibox('#bf9c71', x, 0.43, z, 1.12, 0.12, 0.38, r);
    ibox('#bf9c71', x - Math.sin(r) * 0.15, 0.67, z - Math.cos(r) * 0.15, 1.12, 0.32, 0.08, r);
    [-0.38, 0.38].forEach(t => ibox('#647b76', x + Math.cos(r) * t, 0.25, z - Math.sin(r) * t, 0.08, 0.34, 0.35, r));
  }
  const glass = '#739a9d', glassLit = '#d7d9bb', districtWindows = new Map();
  function facade(def, x, bottom, z, w, h, d, color, spacing) {
    if (!districtWindows.has(def.id)) districtWindows.set(def.id, new Set());
    districtWindows.get(def.id).add(material(color || glass));
    const step = spacing || 0.66;
    const columns = Math.max(2, Math.floor(w / 0.55)), rows = Math.max(1, Math.floor((h - 0.45) / step));
    for (let row = 0; row < rows; row++) {
      const y = bottom + 0.44 + row * (h - 0.65) / Math.max(1, rows - 1);
      for (let col = 0; col < columns; col++) {
        const offset = -w / 2 + 0.28 + col * (w - 0.56) / Math.max(1, columns - 1);
        const pane = (row * 7 + col * 3 + Math.round(def.x)) % 11 === 0 ? glassLit : (color || glass);
        ibox(pane, def.x + x + offset, 0.15 + y, def.z + z + d / 2 + 0.017, 0.29, 0.36, 0.035);
      }
      const sideColumns = Math.max(2, Math.floor(d / 0.57));
      for (let col = 0; col < sideColumns; col++) {
        const offset = -d / 2 + 0.28 + col * (d - 0.56) / Math.max(1, sideColumns - 1);
        ibox(color || glass, def.x + x + w / 2 + 0.017, 0.15 + y, def.z + z + offset, 0.035, 0.36, 0.29);
      }
    }
  }
  function lessonWindow(record, x, bottom, z, w, h) {
    if(record.windows.length>=record.def.lessons){box(w,h,0.08,'#7caaa8',x,bottom+h/2,z+0.09,record.root);return;}
    const pane = ownMaterial('#7caaa8', { emissive: '#ffcb73', emissiveIntensity: 0.12, roughness: 0.25, metalness: 0.18 });
    box(w + 0.25, h + 0.25, 0.12, '#f3db9b', x, bottom + h / 2, z, record.root);
    box(w, h, 0.08, pane, x, bottom + h / 2, z + 0.09, record.root);
    box(w + 0.37, 0.09, 0.26, '#fff0bd', x, bottom - 0.12, z + 0.06, record.root);
    // Only the explicit lesson panes receive a lock; facade windows stay decorative.
    const lock = group(record.root, x, bottom + h / 2, z + 0.19);
    const shackle = geometry('lesson-lock-shackle', () => new THREE.TorusGeometry(0.13, 0.036, 6, 12, Math.PI));
    mesh(shackle, material('#fff0bd', { metalness: 0.3, roughness: 0.45 }), lock, 0, 0.13, 0.02);
    [-0.13, 0.13].forEach(side => box(0.072, 0.13, 0.072, '#fff0bd', side, 0.065, 0.02, lock));
    box(0.43, 0.31, 0.13, '#f3db9b', 0, -0.07, 0.04, lock, true, { metalness: 0.2, roughness: 0.5 });
    const keyhole = mesh(unitSphere, material('#486b69'), lock, 0, -0.035, 0.112);
    keyhole.scale.set(0.035, 0.035, 0.014);
    box(0.028, 0.067, 0.015, '#486b69', 0, -0.075, 0.112, lock);
    lock.visible = false;
    lock.traverse(object => { object.userData.lessonLock = true; });
    record.windows.push({ material: pane, lock });
  }
  function site(def) {
    const root = group(scene, def.x, 0.15, def.z);
    root.userData.module = def.id;
    const accent = ownMaterial(def.color, { emissive: def.color, emissiveIntensity: 0.06, metalness: 0.1 });
    const record = { def, root, accent, windows: [], marker: null, anchor: new THREE.Vector3(def.x, def.height + 1.0, def.z) };
    buildings.set(def.id, record); return record;
  }
  function entrance(r, front, width) {
    box(width || 1.08, 1.65, 0.12, '#294f59', 0, 0.9, front, r.root);
    box(0.055, 1.52, 0.055, '#d6e8df', 0, 0.9, front + 0.08, r.root);
    box((width || 1.08) + 0.48, 0.11, 0.85, r.accent, 0, 1.82, front + 0.2, r.root);
    box(1.7, 0.06, 1.0, '#d8dace', 0, 0.06, front + 0.45, r.root);
  }

  // A continuous patch of real streets and walkable blocks replaces the old
  // board. The ground is level with the landscape and has no perimeter rim.
  box(220, 0.12, 220, '#d9e3da', 1, -0.16, -1);
  box(56.4, 0.04, 46.4, '#697e80', 1, -0.075, -1);
  const streetX = [-24, -14, -4, 6, 16, 26], streetZ = [-21, -11, -1, 9, 19];
  const blockX = [-19, -9, 1, 11, 21], blockZ = [-16, -6, 4, 14];
  const parks = new Set(['21,-16', '1,4', '11,14']);
  blockX.forEach(x => blockZ.forEach(z => ibox('#d9ded5', x, 0.035, z, 8.14, 0.19, 8.14)));
  streetX.forEach(x => {
    for (let z = -22; z < 21; z += 1.7) {
      if (streetZ.some(cross => Math.abs(z - cross) < 1.3)) continue;
      ibox('#cad8cf', x, -0.045, z, 0.045, 0.012, 0.75);
    }
  });
  streetZ.forEach(z => {
    for (let x = -25; x < 28; x += 1.7) {
      if (streetX.some(cross => Math.abs(x - cross) < 1.3)) continue;
      ibox('#cad8cf', x, -0.044, z, 0.75, 0.012, 0.045);
    }
  });
  // Crossing paint, bicycle lanes, street trees and lamps make the larger grid
  // readable even when the city is viewed at the small HUD size.
  streetX.forEach((x, xi) => streetZ.forEach((z, zi) => {
    for (let i = -2; i <= 2; i++) {
      ibox('#ebeee0', x + i * 0.27, -0.04, z + 1.16, 0.13, 0.012, 0.65);
      ibox('#ebeee0', x + 1.16, -0.04, z + i * 0.27, 0.65, 0.012, 0.13);
    }
    if ((xi + zi) % 2 === 0) {
      ibox('#486b69', x + 1.26, 1.0, z + 1.4, 0.07, 1.9, 0.07);
      ibox('#486b69', x + 1.09, 1.92, z + 1.4, 0.4, 0.06, 0.09);
      ibox('#f4e3ae', x + 0.97, 1.88, z + 1.4, 0.17, 0.045, 0.15);
    }
  }));
  [-20.25, 18.25].forEach(z => ibox('#b4c6a9', 1, -0.043, z, 51, 0.013, 0.045));

  function ordinaryBuilding(x, z, w, h, d, index) {
    const palettes = ['#b5bfb9', '#d2c4ac', '#d0b4a1', '#a8bdbe', '#d8d5c7', '#b6b5bd', '#a6b1a7'];
    const color = palettes[index % palettes.length];
    ibox(color, x, 0.14 + h / 2, z, w, h, d, 0, true);
    ibox('#e7e5d7', x, h + 0.2, z, w + 0.12, 0.13, d + 0.12);
    ibox('#8d9f9b', x + w * 0.15, h + 0.36, z - d * 0.2, w * 0.35, 0.27, d * 0.36);
    const rows = Math.max(1, Math.floor((h - 0.3) / 0.58));
    const cols = Math.max(2, Math.floor(w / 0.48));
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const pane = (index + row + col * 3) % 9 === 0 ? '#ddd4af' : '#68888b';
        ibox(pane, x - w * 0.34 + col * w * 0.68 / (cols - 1), 0.55 + row * 0.57, z + d / 2 + 0.018, 0.21, 0.3, 0.035);
      }
      for (let col = 0; col < 2; col++) ibox('#68888b', x + w / 2 + 0.018, 0.55 + row * 0.57, z + (col ? 0.25 : -0.25) * d, 0.035, 0.3, 0.21);
    }
    if (index % 3 === 0) {
      ibox('#efe9d3', x, 0.79, z + d / 2 + 0.22, w * 0.92, 0.12, 0.5);
      ibox('#567b76', x, 0.43, z + d / 2 + 0.02, w * 0.6, 0.55, 0.04);
    }
  }
  let buildingIndex = 0;
  blockX.forEach((x, bx) => blockZ.forEach((z, bz) => {
    if (parks.has(x + ',' + z)) return;
    const landmark = defs.find(def => def.x === x && def.z === z);
    const positions = landmark ? [[-2.85, -2.55], [2.85, -2.55], [-2.85, 2.65], [2.85, 2.65]] : [[-2.3, -2.15], [0, -2.15], [2.3, -2.15], [-2.3, 1.8], [0, 1.8], [2.3, 1.8]];
    positions.forEach(([dx, dz], n) => {
      const h = landmark ? 1.35 + ((bx * 3 + bz + n) % 5) * 0.3 : 1.8 + ((bx + bz * 4 + n * 3) % 7) * 0.41;
      ordinaryBuilding(x + dx, z + dz, landmark ? 1.35 : 1.72, h, landmark ? 1.42 : 2.05, buildingIndex++);
    });
    tree(x - 3.48, z + 0.75, 0.8, '#7b9f82');
    tree(x + 3.45, z - 0.9, 0.72, '#9cae7b');
  }));
  // Extra occupied streets at the edge continue the city into its surroundings.
  for (let i = 0; i < 10; i++) {
    const x = -23 + i * 5.2;
    ordinaryBuilding(x, -24.0, 2.0, 1.8 + (i % 3) * 0.6, 1.6, buildingIndex++);
    tree(x + 1.7, -23.6, 0.8);
  }
  function park(x, z, index) {
    ibox('#aec6a0', x, 0.14, z, 7.5, 0.06, 7.5);
    ibox('#eee7d5', x, 0.18, z, 7.5, 0.035, 0.8);
    ibox('#eee7d5', x, 0.181, z, 0.8, 0.035, 7.5);
    const positions = [[-2.6, -2.6], [0, -2.7], [2.6, -2.6], [-2.7, 0.4], [2.7, -0.4], [-2.6, 2.6], [0.2, 2.65], [2.6, 2.6]];
    positions.forEach(([dx, dz], n) => tree(x + dx, z + dz, 0.85 + (n % 3) * 0.14, n % 3 ? '#739d80' : '#a9b980'));
    bench(x - 1.7, z + 0.8, 0); bench(x + 1.7, z - 0.8, Math.PI);
    if (index === 0) {
      cylinder(1.3, 0.12, '#cdd8ce', x, 0.24, z, scene, 32);
      cylinder(1.12, 0.06, '#83b6bd', x, 0.33, z, scene, 32);
      cylinder(0.17, 0.85, '#e8e7d8', x, 0.75, z, scene, 12);
      const coin = cylinder(0.55, 0.13, '#d5b05a', x, 1.4, z, scene, 24);
      coin.rotation.x = Math.PI / 2;
      ibox('#f2dc98', x, 1.4, z + 0.09, 0.1, 0.68, 0.035);
    } else if (index === 1) {
      ibox('#76acb6', x, 0.21, z, 2.3, 0.03, 1.6);
      ibox('#e7d7b8', x, 0.29, z + 1.15, 2.6, 0.1, 0.32);
    } else {
      ibox('#bda684', x, 0.22, z, 2.1, 0.1, 2.1);
      ibox('#f1c25f', x - 0.4, 0.79, z, 0.28, 1.05, 0.28);
      ibox('#d8826f', x + 0.4, 0.62, z, 0.28, 0.7, 0.28);
    }
  }
  park(1, 4, 0); park(21, -16, 1); park(11, 14, 2);
  // A bus shelter and a small cafe terrace share the streets with the towers.
  ibox('#6e9993', 16.97, 1.2, -3.4, 0.12, 1.8, 2.6);
  ibox('#dce5da', 16.97, 2.16, -3.4, 0.9, 0.1, 2.8);
  bench(17.2, -3.4, Math.PI / 2);
  for (let i = 0; i < 3; i++) {
    cylinder(0.4, 0.065, '#e7dcc1', -6 + i * 1.1, 0.7, -2.6, scene, 12);
    ibox('#718b81', -6 + i * 1.1, 0.42, -2.6, 0.08, 0.48, 0.08);
  }

  // MY MONEY: warm brick, offset upper volume and a sharp copper crown.
  {
    const r = site(defs[0]), p = r.root;
    box(3.35, 8.1, 3.15, '#c5836d', 0, 4.1, 0, p, true);
    box(2.4, 2.8, 2.85, '#d79c7c', 0.42, 9.3, -0.12, p, true);
    const cap = box(2.8, 0.24, 3.0, '#a35f4f', 0.42, 10.77, -0.12, p, true); cap.rotation.z = -0.1;
    box(0.25, 10.35, 0.12, r.accent, -1.35, 5.24, 1.64, p);
    facade(r.def, 0, 1.7, 0, 3.35, 6.1, 3.15, '#74969a');
    facade(r.def, 0.42, 8.1, -0.12, 2.4, 2.45, 2.85, '#8aaca6');
    entrance(r, 1.64);
    [2.35, 4.9, 7.4].forEach(y => lessonWindow(r, -0.75, y, 1.72, 0.62, 0.78));
    box(1.1, 0.13, 2.95, '#e9c2a3', -1.1, 6.5, 0, p);
  }
  // BANK: a green glass tower with slender Deco ribs and a stepped crown.
  {
    const r = site(defs[1]), p = r.root;
    box(3.8, 1.5, 3.6, '#d2d7c6', 0, 0.8, 0, p, true);
    box(3.2, 9.3, 3.1, '#4d8575', 0, 6.13, 0, p, true);
    box(2.55, 1.4, 2.5, '#639785', 0, 11.46, 0, p, true);
    box(1.85, 0.7, 1.8, '#aac2ac', 0, 12.51, 0, p, true);
    box(1.2, 0.35, 1.15, '#d9dec7', 0, 13.03, 0, p);
    cylinder(0.065, 0.65, '#b8c5a5', 0, 13.52, 0, p, 8);
    facade(r.def, 0, 1.6, 0, 3.2, 8.9, 3.1, '#7ca9a0');
    [-1.48, -0.65, 0.65, 1.48].forEach(x => box(0.1, 10.5, 0.11, '#ced6bc', x, 6.18, 1.62, p));
    box(0.27, 11.0, 0.12, r.accent, -1.15, 6.0, 1.72, p);
    entrance(r, 1.86, 1.3);
    [2.4, 5.5, 8.55].forEach(y => lessonWindow(r, 0, y, 1.74, 0.62, 0.9));
  }
  // BORROW & LEND: two true high rises joined well above street level.
  {
    const r = site(defs[2]), p = r.root;
    box(1.5, 11.5, 3.0, '#787ea8', -1.12, 5.8, 0, p, true);
    box(1.5, 9.6, 3.0, '#9394bd', 1.12, 4.85, 0, p, true);
    box(1.68, 0.19, 3.16, '#dde0d6', -1.12, 11.65, 0, p);
    box(1.68, 0.19, 3.16, '#dde0d6', 1.12, 9.75, 0, p);
    box(1.12, 0.82, 1.55, '#afc5ce', 0, 7.5, -0.15, p, true);
    box(1.25, 0.11, 1.7, '#e0e5df', 0, 7.97, -0.15, p);
    box(0.045, 0.61, 1.57, '#738a9f', 0, 7.5, -0.15, p);
    facade(r.def, -1.12, 1.7, 0, 1.5, 9.6, 3.0, '#a0b7c5');
    facade(r.def, 1.12, 1.7, 0, 1.5, 7.6, 3.0, '#a7bcca');
    box(0.18, 10.9, 0.12, r.accent, -1.76, 5.7, 1.57, p);
    entrance(r, 1.57, 0.85);
    [2.2, 5.0, 8.35].forEach(y => lessonWindow(r, -1.12, y, 1.65, 0.55, 0.8));
    cylinder(0.045, 0.65, '#c6c7d7', -1.12, 12.05, 0, p, 7);
  }
  // BUSINESS: four amber setbacks, with a bright vertical growth spine.
  {
    const r = site(defs[3]), p = r.root;
    const tiers = [[4.05, 3.8, 0, 3.7], [3.3, 3.05, 3.7, 3.7], [2.5, 2.35, 7.4, 3.7], [1.65, 1.55, 11.1, 2.9]];
    tiers.forEach((t, i) => {
      box(t[0], t[3], t[1], ['#bb9652', '#cda75f', '#dbb871', '#e3c88a'][i], 0, t[2] + t[3] / 2 + 0.05, 0, p, true);
      box(t[0] + 0.18, 0.15, t[1] + 0.18, '#eee1bd', 0, t[2] + t[3] + 0.13, 0, p);
      facade(r.def, 0, t[2] + 0.15, 0, t[0], t[3] - 0.35, t[1], '#877f66');
      box(0.2, t[3] - 0.05, 0.12, r.accent, -t[0] / 2 + 0.22, t[2] + t[3] / 2 + 0.04, t[1] / 2 + 0.07, p);
    });
    cylinder(0.055, 1.7, '#b69956', 0, 15.0, 0, p, 8);
    entrance(r, 1.97, 1.25);
    lessonWindow(r, 0.65, 2.0, 1.99, 0.68, 0.84);
    lessonWindow(r, 0.5, 5.5, 1.62, 0.68, 0.84);
    lessonWindow(r, 0.25, 9.1, 1.27, 0.68, 0.84);
  }
  // PORTFOLIO: a teal tower with planted terraces and connected green tiers.
  {
    const r = site(defs[4]), p = r.root;
    const tiers = [[4.3, 3.65, 0, 3.4, 0], [3.35, 2.95, 3.4, 3.8, -0.35], [2.65, 2.4, 7.2, 4.6, 0.45]];
    tiers.forEach((t, i) => {
      box(t[0], t[3], t[1], ['#5b9188', '#6fa69c', '#80b2a7'][i], t[4], t[2] + t[3] / 2 + 0.05, 0, p, true);
      box(t[0] + 0.3, 0.2, t[1] + 0.28, '#d8e7d3', t[4], t[2] + t[3] + 0.12, 0, p);
      facade(r.def, t[4], t[2] + 0.1, 0, t[0], t[3] - 0.35, t[1], '#90bcbc');
      [-1, 1].forEach(side => {
        const tx = r.def.x + t[4] + side * (t[0] / 2 - 0.32);
        ibox('#b7c9a7', tx, t[2] + t[3] + 0.44, r.def.z - t[1] / 2 + 0.35, 0.55, 0.34, 0.55);
        crown('#7ea278', tx, t[2] + t[3] + 0.78, r.def.z - t[1] / 2 + 0.35, 0.4);
      });
    });
    box(0.23, 11.4, 0.16, r.accent, -0.65, 5.85, 1.91, p);
    entrance(r, 1.91);
    lessonWindow(r, 0.65, 1.9, 1.98, 0.65, 0.82);
    lessonWindow(r, 0.45, 5.0, 1.62, 0.65, 0.82);
    lessonWindow(r, 0.4, 9.2, 1.32, 0.65, 0.82);
  }
  // RED FLAGS: a coral observation high rise, ring deck and rooftop telescope.
  {
    const r = site(defs[5]), p = r.root;
    cylinder(1.65, 10.2, '#c78578', 0, 5.15, 0, p, 16, true);
    cylinder(1.9, 0.22, '#ebcfb7', 0, 1.45, 0, p, 16);
    cylinder(2.03, 0.28, '#ead3bf', 0, 10.4, 0, p, 24, true);
    cylinder(1.74, 0.75, '#9bb5b6', 0, 10.91, 0, p, 24);
    cylinder(2.06, 0.18, '#e6c6b3', 0, 11.36, 0, p, 24);
    const domeGeo = geometry('observatory-dome', () => new THREE.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2));
    const dome = mesh(domeGeo, material('#ba756a'), p, 0, 11.48, 0, true); dome.scale.set(1.53, 0.86, 1.53);
    for (let row = 0; row < 12; row++) {
      for (let col = 0; col < 16; col++) {
        const a = col / 16 * Math.PI * 2;
        ibox('#b4c5bd', r.def.x + Math.sin(a) * 1.66, 2.08 + row * 0.63, r.def.z + Math.cos(a) * 1.66, 0.32, 0.34, 0.035, a);
      }
    }
    box(0.22, 9.9, 0.15, r.accent, -0.93, 5.15, 1.43, p);
    entrance(r, 1.72, 0.95);
    lessonWindow(r, 0, 3.3, 1.76, 0.64, 0.85);
    lessonWindow(r, 0, 7.2, 1.76, 0.64, 0.85);
    const scope = cylinder(0.17, 1.5, '#e7cf91', 0.7, 12.05, 0.1, p, 12); scope.rotation.z = -0.9;
    const lens = cylinder(0.23, 0.12, '#608e9c', 1.26, 12.5, 0.1, p, 12); lens.rotation.z = -0.9;
  }
  // PAUSE: a modern lavender clock tower, with an open, calm crown.
  {
    const r = site(defs[6]), p = r.root;
    box(3.6, 2.5, 3.4, '#a69bb7', 0, 1.3, 0, p, true);
    box(2.65, 8.35, 2.6, '#afa5c3', 0, 6.75, 0, p, true);
    box(3.22, 1.55, 3.1, '#c7bfd4', 0, 11.7, 0, p, true);
    box(3.45, 0.17, 3.35, '#e3dfec', 0, 12.57, 0, p);
    [-1.1, 1.1].forEach(x => box(0.12, 0.65, 2.8, '#d6d1e0', x, 13.0, 0, p));
    facade(r.def, 0, 2.7, 0, 2.65, 7.8, 2.6, '#818ca9');
    box(0.23, 10.55, 0.13, r.accent, -1.15, 5.55, 1.39, p);
    entrance(r, 1.77);
    lessonWindow(r, 0.25, 3.25, 1.42, 0.66, 0.87);
    lessonWindow(r, 0.25, 7.55, 1.42, 0.66, 0.87);
    const clockFace = cylinder(0.64, 0.06, '#f8f2db', 0, 11.74, 1.59, p, 32); clockFace.rotation.x = Math.PI / 2;
    box(0.055, 0.42, 0.04, '#716684', 0, 11.89, 1.64, p);
    const hand = box(0.38, 0.06, 0.04, '#716684', 0.15, 11.68, 1.64, p); hand.rotation.z = -0.3;
    const sideClock = cylinder(0.64, 0.06, '#f8f2db', 1.65, 11.74, 0, p, 32); sideClock.rotation.z = Math.PI / 2;
    box(0.04, 0.42, 0.055, '#716684', 1.69, 11.89, 0, p);
    box(0.04, 0.06, 0.38, '#716684', 1.69, 11.69, 0.15, p);
  }
  // SECURITY: a blue data fortress with structural fins and a secure light band.
  {
    const r = site(defs[7]), p = r.root;
    box(4.05, 1.65, 3.7, '#758fa4', 0, 0.88, 0, p, true);
    box(3.15, 9.9, 3.08, '#5d7f99', 0, 6.6, 0, p, true);
    [-1.76, 1.76].forEach(x => {
      box(0.43, 11.85, 3.45, '#7190a6', x, 6.0, 0, p, true);
      box(0.55, 0.18, 3.6, '#b8cfd3', x, 12.0, 0, p);
    });
    box(4.08, 0.8, 3.65, '#a2bbc5', 0, 11.76, 0, p, true);
    box(3.55, 0.18, 3.2, '#cadbda', 0, 12.27, 0, p);
    facade(r.def, 0, 1.9, 0, 3.15, 9.2, 3.08, '#85a7b6', 0.65);
    box(0.23, 10.1, 0.15, r.accent, -1.3, 6.4, 1.66, p);
    entrance(r, 1.92, 1.3);
    lessonWindow(r, 0.25, 3.1, 1.66, 0.68, 0.86);
    lessonWindow(r, 0.25, 7.8, 1.66, 0.68, 0.86);
    [-0.85, 0, 0.85].forEach(x => box(0.47, 0.35, 1.4, '#456f87', x, 12.6, 0, p));
    cylinder(0.055, 0.55, '#b9c9cf', 0, 13.04, -0.5, p, 8);
  }

  // Completion upgrades are view-only, local to the five main landmarks. They
  // never join the instanced city fabric or the lesson/building picking targets.
  function completionUpgrade(record) {
    const id = record.def.id;
    if (sideModules.has(id)) return;
    const reward = group(record.root); reward.name = 'city-reward-' + id;
    reward.visible = false; record.rewardGroup = reward;
    const glow = material('#ffe0a2', { emissive: '#ffce80', emissiveIntensity: 0.8, roughness: 0.48 });
    const edge = (x, y, z, w, d) => {
      box(w, 0.065, 0.07, glow, x, y, z + d / 2, reward);
      box(0.07, 0.065, d, glow, x + w / 2, y, z, reward);
    };
    const planter = (x, z, width, tint) => {
      box(width, 0.27, 0.5, '#d7c6a5', x, 0.22, z, reward, true);
      box(width - 0.1, 0.04, 0.4, '#80755a', x, 0.375, z, reward);
      [-0.28, 0, 0.28].filter(t => Math.abs(t) < width / 2).forEach(t => {
        const shrub = mesh(unitSphere, material(tint || '#8ca678'), reward, x + t, 0.56, z);
        shrub.scale.set(0.23, 0.23, 0.23);
      });
    };
    const seat = (x, z, width = 1.05) => {
      box(width, 0.11, 0.37, '#c49e72', x, 0.45, z, reward, true);
      box(width, 0.3, 0.075, '#d0b387', x, 0.64, z - 0.15, reward);
      [-0.35, 0.35].forEach(t => box(0.065, 0.35, 0.31, '#718779', x + t, 0.24, z, reward));
    };
    const paving = (x, z, w, d, color = '#e9ddbd') => box(w, 0.045, d, color, x, 0.07, z, reward);
    if (id === 'money') {
      edge(0.42, 10.96, -0.12, 2.8, 3.0);
      paving(-1.2, 2.6, 1.15, 0.85); planter(-1.2, 2.8, 0.85, '#a7b67f');
      seat(1.05, 2.64);
    } else if (id === 'bank') {
      edge(0, 12.94, 0, 1.98, 1.94); edge(0, 11.02, 0, 3.35, 3.25);
      paving(0, 2.8, 3.0, 0.85); planter(-1.15, 2.85, 0.7, '#789d7a'); planter(1.15, 2.85, 0.7, '#789d7a');
      [-0.62, 0.62].forEach(x => { cylinder(0.055, 0.54, '#86927a', x, 0.35, 2.9, reward, 8); cylinder(0.09, 0.07, glow, x, 0.64, 2.9, reward, 10); });
    } else if (id === 'debt') {
      edge(-1.12, 11.79, 0, 1.7, 3.18); edge(1.12, 9.89, 0, 1.7, 3.18); edge(0, 8.06, -0.15, 1.25, 1.72);
      paving(0, 2.67, 3.05, 0.95, '#e1decb'); seat(-1.0, 2.75, 0.95); planter(1.1, 2.75, 0.8, '#98ad8f');
      box(0.08, 0.7, 0.08, '#b8a780', 0, 0.4, 3.0, reward); box(0.2, 0.08, 0.2, glow, 0, 0.78, 3.0, reward);
    } else if (id === 'business') {
      [[4.22, 3.95, 3.97], [3.47, 3.2, 7.67], [2.67, 2.5, 11.37], [1.82, 1.7, 14.27]].forEach(([w, d, y]) => edge(0, y, 0, w, d));
      paving(0, 2.9, 3.0, 0.8); seat(-1.03, 2.85, 0.95); planter(1.1, 2.9, 0.75, '#9eae76');
      [-0.19, 0.19].forEach(x => cylinder(0.11, 0.06, '#e4bb77', x, 0.14, 3.12, reward, 12));
    } else if (id === 'portfolio') {
      edge(0.45, 12.04, 0, 2.95, 2.7); edge(-0.35, 7.47, 0, 3.65, 3.23);
      paving(0, 2.93, 3.3, 0.9, '#c8d6b8'); planter(-1.2, 3.0, 0.75, '#759e78'); planter(1.2, 3.0, 0.75, '#a8bb88');
      seat(0, 3.02, 1.1);
      const sapling = mesh(unitSphere, material('#9db882'), reward, -1.2, 0.94, 3.0); sapling.scale.set(0.3, 0.45, 0.3);
    }
    reward.traverse(object => { object.userData.cityReward = id; });
  }
  buildings.forEach(completionUpgrade);

  // The civic hall is an always available city utility. Its three roof pylons
  // suggest a podium; it has no lesson panes, locks or completion upgrades.
  {
    const root = group(scene, 11, 0.15, 14);
    root.name = 'city-utility-leaderboard';
    const stone = '#e2dfcb', trim = '#b7c8b3', gold = '#c9ab66';
    box(2.2, 0.18, 2.15, stone, 0, 0.1, -0.05, root, true);
    box(2.05, 0.18, 2.0, '#cdd5c4', 0, 0.28, -0.05, root, true);
    // The shallow back wall leaves an open portico around the existing plaza
    // sculptures, with space for the original benches and perimeter trees.
    box(2.0, 1.25, 0.56, '#74988b', 0, 0.98, -0.68, root, true);
    box(2.2, 0.17, 1.9, stone, 0, 1.68, -0.1, root, true);
    // Glazing belongs to the public hall, rather than the lesson-window system.
    [-0.61, 0, 0.61].forEach(x => {
      box(0.45, 0.92, 0.055, '#9cc3ba', x, 0.98, -0.37, root);
      box(0.045, 1.13, 0.09, trim, x - 0.25, 1.0, -0.35, root);
    });
    [-0.95, 0.95].forEach(x => box(0.08, 1.25, 0.08, trim, x, 0.98, 0.65, root));
    box(1.8, 0.1, 0.4, '#f0e5c4', 0, 0.44, 1.22, root, true);
    box(1.5, 0.09, 0.35, '#e1d8bd', 0, 0.31, 1.58, root, true);
    const pylons = [[-0.64, 1.6, '#a6bcb0'], [0, 2.55, '#d4bd7b'], [0.64, 1.14, '#8eaaa0']];
    pylons.forEach(([x, height, color], index) => {
      const pylon = box(0.45, height, 0.6, color, x, 1.8 + height / 2, -0.2, root, true);
      pylon.name = 'leaderboard-pylon-' + index;
      box(0.55, 0.12, 0.7, '#e8e4cb', x, 1.8 + height + 0.06, -0.2, root, true);
      box(0.1, height - 0.22, 0.035, '#dce8d7', x, 1.8 + height / 2, 0.12, root);
    });
    const trophy = group(root, 0, 4.52, -0.2); trophy.name = 'leaderboard-trophy';
    cylinder(0.3, 0.1, '#e2ca87', 0, 0, 0, trophy, 16, true);
    cylinder(0.085, 0.22, gold, 0, 0.16, 0, trophy, 10, true);
    cylinder(0.26, 0.28, '#d6bb73', 0, 0.4, 0, trophy, 16, true);
    const handle = geometry('leaderboard-cup-handle', () => new THREE.TorusGeometry(0.2, 0.035, 6, 12, Math.PI));
    [-1, 1].forEach(side => { const item = mesh(handle, material(gold), trophy, side * 0.25, 0.43, 0); item.rotation.z = side * Math.PI / 2; });
    root.traverse(object => { object.userData.cityUtility = 'leaderboard'; });
    cityUtilities.set('leaderboard', { root, anchor: new THREE.Vector3(11, 6.4, 14), marker: null });
  }

  flushInstances();
  buildings.forEach(record => {
    record.root.traverse(object => {
      if (object.isMesh && !object.userData.lessonLock && !object.userData.cityReward) { object.userData.module = record.def.id; pickables.push(object); }
    });
    const button = document.createElement('button');
    const side = sideModules.has(record.def.id);
    button.type = 'button'; button.className = 'sqb-marker' + (side ? ' sqb-marker--side' : '');
    if (side) {
      const extra = document.createElement('span');
      extra.className = 'sqb-marker-extra';
      extra.setAttribute('aria-hidden', 'true');
      extra.innerHTML = '<svg width="10" height="10" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0 10.1 5.9 16 8 10.1 10.1 8 16 5.9 10.1 0 8 5.9 5.9Z"/></svg>';
      button.appendChild(extra);
    }
    const name = document.createElement('span');
    name.className = 'sqb-marker-name';
    if (!side) {
      const lock = document.createElement('span');
      lock.className = 'sqb-marker-lock'; lock.hidden = true;
      lock.setAttribute('aria-hidden', 'true');
      lock.innerHTML = '<svg width="11" height="12" viewBox="0 0 16 18" fill="none" aria-hidden="true"><path d="M4.5 7V4.5a3.5 3.5 0 0 1 7 0V7" stroke="currentColor" stroke-width="2"/><rect x="2" y="7" width="12" height="10" rx="2" fill="currentColor"/><path d="M8 10v4" stroke="var(--sqb-marker-lock-keyhole, #fff8eb)" stroke-width="1.5" stroke-linecap="round"/></svg>';
      name.appendChild(lock); record.markerLock = lock;
    }
    name.appendChild(document.createTextNode(record.def.name)); button.appendChild(name);
    button.dataset.module = record.def.id;
    button.style.cssText = 'position:absolute;z-index:2;transform:translate(-50%,-50%);white-space:nowrap;';
    button.style.setProperty('--sqb-marker-color', record.def.color);
    button.setAttribute('aria-label', record.def.name + ', ' + record.def.lessons + ' lesson windows');
    button.addEventListener('click', record.handleClick = event => {
      event.stopPropagation();
      if (!disposed && typeof onSelect === 'function') onSelect(record.def.id);
    });
    host.appendChild(button); record.marker = button;
  });
  cityUtilities.forEach((record, id) => {
    record.root.traverse(object => { if (object.isMesh) pickables.push(object); });
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'sqb-marker sqb-marker--utility';
    button.dataset.cityUtility = id;
    button.textContent = 'Leaderboard'; button.setAttribute('aria-label', 'Leaderboard');
    button.setAttribute('aria-haspopup', 'dialog');
    button.style.cssText = 'position:absolute;z-index:2;transform:translate(-50%,-50%);white-space:nowrap;';
    button.addEventListener('click', record.handleClick = event => {
      event.stopPropagation();
      if (!disposed && typeof onSelect === 'function') onSelect(id);
    });
    host.appendChild(button); record.marker = button;
  });

  const routes = [
    { x0: -24.4, x1: 26.4, z0: -21.4, z1: 19.4 },
    { x0: -13.6, x1: 15.6, z0: -10.6, z1: 8.6 },
    { x0: -4.4, x1: 6.4, z0: -20.6, z1: 18.6 },
    { x0: -23.6, x1: 25.6, z0: -0.6, z1: 9.4 }
  ];
  function vehicle(color, index, bus) {
    const root = group(scene);
    box(bus ? 0.72 : 0.63, bus ? 0.49 : 0.28, bus ? 1.9 : 1.13, color, 0, bus ? 0.47 : 0.34, 0, root, true);
    box(bus ? 0.66 : 0.52, bus ? 0.27 : 0.23, bus ? 1.58 : 0.58, '#b7d1d0', 0, bus ? 0.68 : 0.57, bus ? 0 : -0.04, root);
    if (bus) {
      box(0.74, 0.045, 1.7, '#e5d9a8', 0, 0.64, 0, root);
      box(0.72, 0.08, 1.94, '#e6b95d', 0, 0.83, 0, root);
    }
    [-0.38, 0.38].forEach(z => box(bus ? 0.8 : 0.7, 0.18, 0.2, '#344b50', 0, 0.16, bus ? z * 1.7 : z, root));
    box(0.43, 0.07, 0.025, '#f5e6b9', 0, 0.36, bus ? 0.96 : 0.58, root);
    traffic.push({ root, route: routes[index % routes.length], phase: ((index * 0.173) + 0.07) % 1, speed: (bus ? 1.4 : 1.8 + (index % 4) * 0.16), reverse: index % 5 === 0 });
  }
  const carColors = ['#f0c46b', '#d58472', '#87aeb2', '#a3a4c4', '#d8ded8', '#6e9a8c', '#ccad83'];
  for (let i = 0; i < 16; i++) vehicle(carColors[i % carColors.length], i, i === 9);
  const footRoutes = [
    { x0: -22.7, x1: 24.7, z0: -19.7, z1: 17.7 },
    { x0: -12.7, x1: 14.7, z0: -9.7, z1: 7.7 },
    { x0: -2.7, x1: 4.7, z0: 0.3, z1: 7.7 }
  ];
  for (let i = 0; i < 22; i++) {
    const person = group(scene);
    const coat = ['#c97f69', '#607f89', '#d1ac63', '#8e81ae', '#6f9c84', '#c28e9c'][i % 6];
    cylinder(0.095, 0.3, coat, 0, 0.4, 0, person, 7);
    const head = mesh(unitSphere, material('#d9b795'), person, 0, 0.64, 0); head.scale.setScalar(0.11);
    box(0.16, 0.2, 0.12, '#526973', 0, 0.16, 0, person);
    walkers.push({ root: person, route: footRoutes[i % 3], phase: (i * 0.139 + 0.04) % 1, speed: 0.42 + (i % 4) * 0.06, reverse: i % 2 === 0 });
  }
  function routePosition(root, progress, route, backwards) {
    const w = route.x1 - route.x0, d = route.z1 - route.z0, perimeter = 2 * (w + d);
    let distance = ((progress % perimeter) + perimeter) % perimeter;
    if (distance < w) { root.position.set(route.x0 + distance, 0, route.z0); root.rotation.y = Math.PI / 2; }
    else if ((distance -= w) < d) { root.position.set(route.x1, 0, route.z0 + distance); root.rotation.y = 0; }
    else if ((distance -= d) < w) { root.position.set(route.x1 - distance, 0, route.z1); root.rotation.y = -Math.PI / 2; }
    else { distance -= w; root.position.set(route.x0, 0, route.z1 - distance); root.rotation.y = Math.PI; }
    if (backwards) root.rotation.y += Math.PI;
  }
  // Two infill projects fit between the existing rows of low-rise buildings.
  // Their floors and cranes are decorative: no lesson, ray target or save data.
  function constructionSite(x, z, kind) {
    const root = group(scene, x, 0.15, z - 0.18);
    root.name = 'city-site-' + kind;
    root.visible = false;
    const glass = kind === 'technology' ? '#59939c' : '#829b9a';
    const floors = [0, 1, 2].map(n => {
      const storey = group(root, 0, n * 1.22, 0);
      box(2.95, 1.1, 1.37, glass, 0, 0.55, 0, storey, true);
      box(3.08, 0.14, 1.5, '#d7e1d7', 0, 1.15, 0, storey);
      box(2.65, 0.53, 0.04, n === 2 ? '#f8db97' : '#b8d7ce', 0, 0.65, 0.69, storey);
      return storey;
    });
    const crane = group(root, -2.05, 0, 0);
    const ochre = '#e8a742', steel = '#8c6543';
    box(0.24, 6.35, 0.25, ochre, 0, 3.18, 0, crane, true);
    box(5.58, 0.21, 0.29, ochre, 1.86, 5.59, 0, crane, true);
    box(0.56, 0.47, 0.44, '#85989c', -0.63, 5.25, 0, crane);
    box(0.5, 0.49, 0.47, '#538795', 0.36, 5.25, 0, crane);
    const brace = box(4.65, 0.06, 0.065, steel, 2.28, 6.02, 0, crane);
    brace.rotation.z = -0.14;
    const cable = box(0.043, 1, 0.043, steel, 4.12, 4.94, 0, crane);
    const load = box(0.8, 0.19, 0.3, ochre, 4.12, 4.36, 0, crane);
    return {root, floors, crane, cable, load};
  }
  const sites = [constructionSite(-19, -6, 'works'), constructionSite(11, -16, 'technology')];
  const cityLights = [material('#ddd4af'), material(glassLit)];
  const officeWindows = material('#68888b');
  function displayEconomy(pulse, completed) {
    if (!pulse) return;
    const {phase, activity, tech, works, technology, district} = pulse;
    const recession = activity === 'still', quiet = activity === 'quiet', boom = activity === 'busy';
    const light = recession ? 0.55 : quiet ? 0.78 : boom ? 1.12 : 1;
    sun.intensity = 3.1 * light;
    sky.intensity = 2.35 * (0.32 + light * 0.68);
    fill.intensity = recession ? 1.23 : quiet ? 1.12 : 1;
    renderer.toneMappingExposure = recession ? 0.86 : quiet ? 0.99 : 1.08;
    sun.color?.set(phase === 'inflation' ? '#ffdbaf' : recession ? '#d9e3f7' : '#fff0d6');
    scene.background.set(recession ? '#cbd8de' : phase === 'inflation' ? '#f5ebd9' : '#e9eee9');
    cityLights.forEach(pane => {
      pane.color.set(recession ? '#637d88' : quiet ? '#d9cda6' : '#ffe4ad');
      pane.emissive.set('#ffd58f');
      pane.emissiveIntensity = recession ? 0 : quiet ? 0.14 : boom ? 0.92 : 0.55;
    });
    officeWindows.color.set(recession ? '#4b626e' : quiet ? '#577883' : boom ? '#a4b9ae' : '#68888b');
    for (const [id, panes] of districtWindows) {
      if (sideModules.has(id)) continue;
      for (const pane of panes) {
        if (id === 'business') pane.color.set(tech === 'up' ? '#c7e6d3' : tech === 'down' ? '#635b59' : '#877f66');
        pane.emissive.set(id === 'business' && tech === 'up' ? '#7cede1' : '#ffda8b');
        pane.emissiveIntensity = (completed.has(id) ? 0.32 : 0) +
          (id === district ? 0.28 : 0) + (id === 'business' && tech === 'up' ? 0.3 : 0);
      }
    }
    sites.forEach((site, i) => {
      const level = i ? technology : works;
      site.root.visible = true;
      site.floors.forEach((floor, n) => { floor.visible = n <= level; });
      site.crane.visible = level > 0;
    });
    traffic.forEach(({root}, i) => {
      root.visible = i === 9 || i % 3 === 0 || (!recession && (!quiet || i % 3 === 1));
    });
    walkers.forEach(({root}, i) => { root.visible = !(recession && i % 2); });
  }
  function animateMiniatures(time) {
    sites.forEach((site, i) => {
      if (!site.crane.visible) return;
      const drop = 1.08 + 0.49 * Math.sin(time * 0.94 + i * Math.PI);
      site.cable.scale.y = drop;
      site.cable.position.y = 5.55 - drop / 2;
      site.load.position.y = 5.55 - drop;
    });
    traffic.concat(walkers).forEach(item => {
      const perimeter = 2 * (item.route.x1 - item.route.x0 + item.route.z1 - item.route.z0);
      routePosition(item.root, item.phase * perimeter + time * item.speed * (item.reverse ? -1 : 1), item.route, item.reverse);
    });
  }

  function positionLabels() {
    const labels = [];
    [...buildings.values(), ...cityUtilities.values()].forEach(record => {
      v3.copy(record.anchor).project(camera);
      const x = (v3.x * 0.5 + 0.5) * width, y = (-v3.y * 0.5 + 0.5) * height;
      labels.push({ record, x, y, w: Math.max(record.marker.offsetWidth, width < 420 ? 58 : 72), h: Math.max(record.marker.offsetHeight, 27) });
    });
    for (let step = 0; step < 20; step++) {
      for (let i = 0; i < labels.length; i++) {
        const a = labels[i];
        for (let j = i + 1; j < labels.length; j++) {
          const b = labels[j], dx = a.x - b.x, dy = a.y - b.y;
          const ox = (a.w + b.w) / 2 + 5 - Math.abs(dx), oy = (a.h + b.h) / 2 + 6 - Math.abs(dy);
          if (ox > 0 && oy > 0) {
            if (oy < ox * 0.65) { const sign = dy ? Math.sign(dy) : (i % 2 ? 1 : -1); a.y += sign * oy * 0.52; b.y -= sign * oy * 0.52; }
            else { const sign = dx ? Math.sign(dx) : (i % 2 ? 1 : -1); a.x += sign * ox * 0.52; b.x -= sign * ox * 0.52; }
          }
        }
        a.x = THREE.MathUtils.clamp(a.x, a.w / 2 + 7, width - a.w / 2 - 7);
        a.y = THREE.MathUtils.clamp(a.y, a.h / 2 + 10, height - a.h / 2 - 10);
      }
    }
    labels.forEach(label => {
      label.record.marker.style.left = label.x.toFixed(1) + 'px'; label.record.marker.style.top = label.y.toFixed(1) + 'px';
    });
    labelsDirty = false;
  }
  function resize() {
    if (disposed) return;
    const rect = host.getBoundingClientRect(); width = Math.max(1, rect.width); height = Math.max(1, rect.height);
    renderer.setSize(width, height, false);
    const aspect = width / height;
    camera.updateMatrixWorld();
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    function include(x, y, z) {
      v3.set(x, y, z).applyMatrix4(camera.matrixWorldInverse);
      minX = Math.min(minX, v3.x); maxX = Math.max(maxX, v3.x); minY = Math.min(minY, v3.y); maxY = Math.max(maxY, v3.y);
    }
    [-27.5, 29.5].forEach(x => [-25.5, 22.5].forEach(z => include(x, -0.2, z)));
    defs.forEach(def => {
      [-2.2, 2.2].forEach(x => [-2.2, 2.2].forEach(z => include(def.x + x, def.height + 0.6, def.z + z)));
      include(def.x, def.height + 2.0, def.z);
    });
    const centerX = (minX + maxX) / 2, centerY = (minY + maxY) / 2;
    const halfHeight = Math.max((maxY - minY) / 2 + 1.4, ((maxX - minX) / 2 + 1.5) / aspect);
    camera.left = centerX - halfHeight * aspect; camera.right = centerX + halfHeight * aspect;
    camera.top = centerY + halfHeight; camera.bottom = centerY - halfHeight;
    camera.updateProjectionMatrix(); labelsDirty = true; draw();
  }
  function draw() {
    if (disposed || contextLost || !visible) return;
    if (labelsDirty) positionLabels(); renderer.render(scene, camera);
  }
  function loop(now) {
    frame = 0;
    if (disposed || contextLost || !visible) return;
    if (lastTime && !reducedMotion) elapsed += Math.min((now - lastTime) / 1000, 0.1) * (state.economy?.pace || 1);
    lastTime = now;
    if (!reducedMotion) animateMiniatures(elapsed);
    draw(); if (!reducedMotion) frame = requestAnimationFrame(loop);
  }
  function start() {
    if (disposed || contextLost || !visible) return;
    lastTime = 0; if (!frame) frame = requestAnimationFrame(loop);
  }
  function updateState(next) {
    state = Object.assign({}, state, next || {});
    const complete = new Set(state.completedModules || []);
    displayEconomy(state.economy, complete);
    buildings.forEach(record => {
      const id = record.def.id, selected = id === state.selectedModule, current = id === state.currentModule, done = complete.has(id);
      if (record.rewardGroup) record.rewardGroup.visible = done;
      // Progress belongs to the host app. This adapter only displays its lesson states.
      const suppliedStates = state.lessonStates && state.lessonStates[id];
      const lessonStates = Array.isArray(suppliedStates) ? suppliedStates : [];
      const locked = !sideModules.has(id) && record.windows.every((_, index) => lessonStates[index] === 'locked');
      record.accent.color.set(selected ? '#edc269' : record.def.color);
      record.accent.emissiveIntensity = selected ? 0.33 : current ? 0.17 : 0.04;
      record.marker.classList.toggle('sqb-marker--selected', selected);
      record.marker.classList.toggle('sqb-marker--current', current);
      record.marker.classList.toggle('sqb-marker--completed', done);
      record.marker.classList.toggle('sqb-marker--locked', locked);
      if (record.markerLock) record.markerLock.hidden = !locked;
      const headline = state.economy?.district === id ? state.economy.headline : '';
      if (headline) record.marker.dataset.headline = headline; else record.marker.removeAttribute('data-headline');
      record.marker.setAttribute('aria-label', record.def.name + (sideModules.has(id) ? ', optional lesson' : '') + (done ? ', completed' : locked ? ', locked' : current ? ', current module' : '') + ', ' + record.def.lessons + ' lesson windows' + (headline ? '. ' + headline : ''));
      record.marker.setAttribute('aria-pressed', String(selected));
      if (current) record.marker.setAttribute('aria-current', 'step'); else record.marker.removeAttribute('aria-current');
      record.windows.forEach((windowRecord, index) => {
        const status = lessonStates[index], lockedLesson = status === 'locked';
        const active = status ? status === 'current' : current && index === Math.max(0, Number(state.currentLessonIndex) || 0);
        const completed = status ? status === 'completed' : done;
        windowRecord.lock.visible = lockedLesson;
        windowRecord.material.color.set(completed ? '#b9d1a9' : active ? '#ffe4a0' : selected && !lockedLesson ? '#b9cbc0' : '#83b3b0');
        windowRecord.material.emissive.set(completed ? '#d9e6a3' : '#ffd384');
        windowRecord.material.emissiveIntensity = lockedLesson ? 0.04 : active ? 1.55 : completed ? 0.65 : selected ? 0.34 : 0.14;
      });
    });
    labelsDirty = true; draw();
  }
  let down = null;
  function onPointerDown(event) { down = { x: event.clientX, y: event.clientY }; }
  function onPointerUp(event) {
    if (!down || Math.hypot(event.clientX - down.x, event.clientY - down.y) > 7 || disposed) { down = null; return; }
    down = null;
    const rect = canvas.getBoundingClientRect();
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pickables, false);
    if (hits.length && typeof onSelect === 'function') onSelect(hits[0].object.userData.cityUtility || hits[0].object.userData.module);
  }
  function onPointerMove(event) {
    if (event.pointerType === 'touch' || disposed) return;
    const rect = canvas.getBoundingClientRect();
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    canvas.style.cursor = raycaster.intersectObjects(pickables, false).length ? 'pointer' : 'default';
  }
  function onMotionChange(event) {
    reducedMotion = event.matches;
    if (frame) { cancelAnimationFrame(frame); frame = 0; } start();
  }
  function onContextLost(event) {
    event.preventDefault(); contextLost = true; host.dataset.sqbStatus = 'context-lost';
    if (frame) { cancelAnimationFrame(frame); frame = 0; }
  }
  function onContextRestored() {
    contextLost = false; delete host.dataset.sqbStatus; resize(); start();
  }
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('webglcontextlost', onContextLost);
  canvas.addEventListener('webglcontextrestored', onContextRestored);
  if (motionQuery.addEventListener) motionQuery.addEventListener('change', onMotionChange); else motionQuery.addListener(onMotionChange);
  const resizeObserver = new ResizeObserver(resize); resizeObserver.observe(host);
  animateMiniatures(0); updateState(); resize(); start();

  return {
    setState: updateState,
    setVisible(value) {
      visible = Boolean(value);
      if (!visible && frame) { cancelAnimationFrame(frame); frame = 0; }
      if (visible) { resize(); start(); }
    },
    dispose() {
      if (disposed) return;
      disposed = true; if (frame) cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      if (motionQuery.removeEventListener) motionQuery.removeEventListener('change', onMotionChange); else motionQuery.removeListener(onMotionChange);
      buildings.forEach(record => { record.marker.removeEventListener('click', record.handleClick); record.marker.remove(); });
      cityUtilities.forEach(record => { record.marker.removeEventListener('click', record.handleClick); record.marker.remove(); });
      geometries.forEach(item => item.dispose()); materials.forEach(item => item.dispose()); renderer.dispose(); canvas.remove();
    }
  };
}
