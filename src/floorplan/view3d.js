// Dựng mặt bằng thành khối 3D: tường có ô cửa, sàn, cột, mái, kính, cánh cửa; xuất GLB.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { wallLen, wallDir, wallPieces, bounds, boundsAll, levelOf } from './model.js';
import { FURN, COLORS } from './furniture.js';
const fMat = {};
const furnMat = (k) => fMat[k] || (fMat[k] = k === 'kinh' ? M(COLORS[k], { transparent: true, opacity: 0.5, roughness: 0.1 }) : M(COLORS[k] ?? 0x999999));
let last = { cx: 0, cz: 0, H: 3.3, slabT: 0.2 };

let R, S, cam, ctl, box, G = null, auto = false, under = null;
export function setUnderlay(u) { under = u; }
const M = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.85, metalness: 0 }, o || {}));
const mat = {
  wall: M(0xf1ece4), slab: M(0xc9c5bd), col: M(0x9aa0a8), glass: M(0x7fb3e6, { transparent: true, opacity: 0.45, roughness: 0.1 }),
  door: M(0x8a5a2b), frame: M(0x3a3d42), ground: M(0xdfe3e8), roof: M(0x6b4a3a), parapet: M(0xd9d4cb),
};

export function init(container) {
  box = container;
  R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  R.setPixelRatio(Math.min(devicePixelRatio, 2));
  R.shadowMap.enabled = true;
  box.prepend(R.domElement);
  S = new THREE.Scene();
  S.background = new THREE.Color(0xf4f5f7);
  S.add(new THREE.HemisphereLight(0xffffff, 0xb8b2a8, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(-30, 60, 40);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60 });
  S.add(sun);
  cam = new THREE.PerspectiveCamera(40, 1, 0.1, 2000);
  ctl = new OrbitControls(cam, R.domElement);
  ctl.enableDamping = true;
  ctl.maxPolarAngle = Math.PI * 0.495;
  new ResizeObserver(resize).observe(box);
  resize();
}
export function resize() {
  const w = box.clientWidth, h = box.clientHeight;
  if (!w || !h) return;
  R.setSize(w, h, false);
  cam.aspect = w / h;
  cam.updateProjectionMatrix();
}
export function setAuto(v) { auto = v; ctl.autoRotate = v; ctl.autoRotateSpeed = 0.8; }

// cutAbove: số tầng (1..n) muốn nhìn vào trong; bỏ các tầng phía trên và mái
export function build(plan, { cutTop = false, keepView = false, cutAbove = null } = {}) {
  if (G) { S.remove(G); G.traverse((o) => o.geometry && o.geometry.dispose()); }
  G = new THREE.Group();
  S.add(G);
  let b = boundsAll(plan);
  if (b.empty && under) { const w = under.w || 10, d = under.d || 10; b = { x0: 0, x1: w, z0: 0, z1: d, w, d, empty: true }; }
  const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
  const H = plan.wallH, nF = plan.floors, slabT = 0.2;
  last = { cx, cz, H, slabT };
  const showF = cutAbove ? Math.min(nF, cutAbove) : nF;
  const add = (geo, m, x, y, z, ry = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x - cx, y, z - cz); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; G.add(o); return o; };
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), mat.ground);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; G.add(ground);
  if (under && under.lines && under.lines.length) {
    const pos = new Float32Array(under.lines.length * 6);
    under.lines.forEach(([a, b2, c, d], i) => pos.set([a - cx, 0.03, b2 - cz, c - cx, 0.03, d - cz], i * 6));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    G.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x1d4fa3 })));
  }
  if (under && under.image) {
    const tex = new THREE.TextureLoader().load(under.image.url);
    tex.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(under.image.w, under.image.h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: under.image.op, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(under.image.w / 2 - cx, 0.02, under.image.h / 2 - cz);
    G.add(m);
  }
  const pad = 0.3;
  const levels = cutTop ? nF : nF;
  for (let f = 0; f < (b.empty ? 0 : showF); f++) {
    const y0 = f * (H + slabT);
    add(new THREE.BoxGeometry(b.w + pad * 2, slabT, b.d + pad * 2), mat.slab, cx, y0 + slabT / 2, cz);
    const q = levelOf(plan, f + 1); // mỗi tầng dùng mặt bằng riêng, hoặc giống tầng dưới
    for (const w of q.walls) {
      const [dx, dz] = wallDir(w), ry = -Math.atan2(dz, dx);
      for (const [a, c, s0, s1] of wallPieces(q, w, H)) {
        const L = c - a, u = (a + c) / 2, hh = s1 - s0;
        if (L < 0.01 || hh < 0.01) continue;
        add(new THREE.BoxGeometry(L, hh, w.t), mat.wall, w.x1 + dx * u, y0 + slabT + s0 + hh / 2, w.z1 + dz * u, ry);
      }
      for (const o of q.openings.filter((x) => x.wall === w.id)) {
        const px = w.x1 + dx * o.u, pz = w.z1 + dz * o.u;
        if (o.type === 'window') add(new THREE.BoxGeometry(o.w, o.h, 0.04), mat.glass, px, y0 + slabT + o.sill + o.h / 2, pz, ry);
        else if (f === 0 || o.w <= 1.2) add(new THREE.BoxGeometry(o.w - 0.05, o.h - 0.02, 0.05), o.w > 1.6 ? mat.glass : mat.door, px, y0 + slabT + o.h / 2, pz, ry);
      }
    }
    for (const it of q.furn || []) {
      const F = FURN[it.type];
      if (!F) continue;
      const g = new THREE.Group();
      for (const [a0, b0, a1, b1, y0p, y1p, ck] of F.parts) {
        const w = (a1 - a0) * it.w, d = (b1 - b0) * it.d, h = Math.max(0.01, y1p - y0p);
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), furnMat(ck));
        m.position.set((a0 + a1) / 2 * it.w - it.w / 2, y0p + h / 2, (b0 + b1) / 2 * it.d - it.d / 2);
        m.castShadow = m.receiveShadow = true;
        g.add(m);
      }
      g.position.set(it.x - cx, y0 + slabT, it.z - cz);
      g.rotation.y = -((it.rot || 0) * Math.PI) / 180;
      G.add(g);
    }
    for (const c of q.cols) add(new THREE.BoxGeometry(c.s, H, c.s), mat.col, c.x, y0 + slabT + H / 2, c.z);
  }
  if (!cutTop && !cutAbove && !b.empty) {
    const yr = nF * (H + slabT);
    add(new THREE.BoxGeometry(b.w + pad * 2, slabT, b.d + pad * 2), mat.roof, cx, yr + slabT / 2, cz);
    const ph = 0.9;
    add(new THREE.BoxGeometry(b.w + pad * 2, ph, 0.15), mat.parapet, cx, yr + slabT + ph / 2, b.z0 - pad);
    add(new THREE.BoxGeometry(b.w + pad * 2, ph, 0.15), mat.parapet, cx, yr + slabT + ph / 2, b.z1 + pad);
    add(new THREE.BoxGeometry(0.15, ph, b.d + pad * 2), mat.parapet, b.x0 - pad, yr + slabT + ph / 2, cz);
    add(new THREE.BoxGeometry(0.15, ph, b.d + pad * 2), mat.parapet, b.x1 + pad, yr + slabT + ph / 2, cz);
  }
  if (!keepView) {
    const r = Math.max(b.w, b.d, nF * H) * 1.6 + 8;
    cam.position.set(r * 0.75, r * 0.65, r * 0.95);
    ctl.target.set(0, (nF * H) / 2.5, 0);
    ctl.update();
  }
}

export function render() { ctl.update(); R.render(S, cam); }
export const snapshot = () => R.domElement.toDataURL('image/png');
export const canvas = () => R.domElement;

export function exportGLB() {
  return new Promise((res, rej) => {
    new GLTFExporter().parse(G, (buf) => res(new Blob([buf], { type: 'model/gltf-binary' })), rej, { binary: true });
  });
}

// Góc nhìn người đứng trong phòng (tầm mắt 1,6 m), nhìn dọc theo chiều dài phòng
export function eyeView(room, level) {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const [x, z] of room.poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const { cx, cz, H, slabT } = last;
  const y = (level - 1) * (H + slabT) + slabT + 1.6;
  const alongX = x1 - x0 >= z1 - z0;
  const half = Math.max(0.5, (alongX ? x1 - x0 : z1 - z0) / 2 - 0.4);
  const mx = room.cx - cx, mz = room.cz - cz;
  cam.position.set(alongX ? mx - half : mx, y, alongX ? mz : mz - half);
  ctl.target.set(alongX ? mx + 0.6 : mx, y - 0.25, alongX ? mz : mz + 0.6);
  ctl.update();
}
