// Dựng mặt bằng thành khối 3D: tường có ô cửa, sàn, cột, mái, kính, cánh cửa; xuất GLB.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { wallLen, wallDir, wallPieces, bounds, boundsAll, levelOf } from './model.js';
import { pickEye } from './camera.js';
import { FURN, COLORS, WOODS, FABRICS, DEFAULT_WOOD, DEFAULT_FABRIC } from './furniture.js';
// Vân vật liệu vẽ bằng canvas (ảnh xám, nhân với màu đã chọn), dùng chung cho mọi món
const texCache = {};
function texOf(kind) {
  if (texCache[kind]) return texCache[kind];
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 128);
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  if (kind === 'van_go') {
    for (let i = 0; i < 46; i++) {
      const y = rnd() * 128, a = 0.05 + rnd() * 0.12, amp = 1 + rnd() * 3;
      x.strokeStyle = `rgba(60,35,15,${a})`; x.lineWidth = 0.6 + rnd() * 1.6; x.beginPath();
      for (let px = 0; px <= 128; px += 8) x.lineTo(px, y + Math.sin(px / 18 + i) * amp);
      x.stroke();
    }
  } else if (kind === 'vai') {
    for (let i = 0; i < 128; i += 2) { x.fillStyle = `rgba(0,0,0,${0.04 + (i % 4 ? 0.03 : 0)})`; x.fillRect(i, 0, 1, 128); x.fillRect(0, i, 128, 1); }
    for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(0,0,0,${rnd() * 0.06})`; x.fillRect(rnd() * 128, rnd() * 128, 1, 1); }
  } else if (kind === 'marble') {
    // đá marble đen vân vàng (ảnh màu, không nhân màu)
    c.width = c.height = 256; x.fillStyle = '#1b1b1d'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 14; i++) {
      let px = rnd() * 256, py = rnd() * 256; const gold = rnd() < 0.55;
      x.strokeStyle = gold ? `rgba(214,170,90,${0.35 + rnd() * 0.4})` : `rgba(235,235,235,${0.2 + rnd() * 0.3})`;
      x.lineWidth = 0.5 + rnd() * 2.2; x.beginPath(); x.moveTo(px, py);
      for (let k = 0; k < 9; k++) { px += (rnd() - 0.3) * 50; py += (rnd() - 0.5) * 34; x.lineTo(px, py); }
      x.stroke();
    }
  } else if (kind === 'da') {
    for (let i = 0; i < 260; i++) { x.strokeStyle = `rgba(0,0,0,${0.03 + rnd() * 0.05})`; x.beginPath(); const cx = rnd() * 128, cy = rnd() * 128; x.arc(cx, cy, 2 + rnd() * 5, 0, 6.3); x.stroke(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return (texCache[kind] = t);
}
const fMat = {};
// Vật liệu theo khoá màu của khối và lựa chọn gỗ / vải của món đồ
function furnMat(k, it) {
  let col = COLORS[k] ?? 0x999999, tex = null, rough = 0.85, key = k;
  if (k === 'go' || k === 'go2') {
    const w = WOODS[it.wood] || WOODS[DEFAULT_WOOD];
    col = k === 'go2' ? new THREE.Color(w.c).multiplyScalar(0.72).getHex() : w.c; tex = w.tex; rough = w.tex ? 0.7 : 0.5;
    key = k + ':' + (it.wood || DEFAULT_WOOD);
  } else if (k === 'vai') {
    const f = FABRICS[it.fabric] || FABRICS[DEFAULT_FABRIC];
    col = f.c; tex = f.tex; rough = f.tex === 'da' ? 0.55 : 0.95; key = 'vai:' + (it.fabric || DEFAULT_FABRIC);
  }
  if (k === 'da_vang') { col = 0xffffff; tex = 'marble'; }
  if (fMat[key]) return fMat[key];
  const o = k === 'kinh' ? { transparent: true, opacity: 0.5, roughness: 0.1 } : k === 'inox' || k === 'bac' || k === 'dong' ? { metalness: 0.6, roughness: 0.35 } : k === 'da_vang' ? { roughness: 0.15 } : k === 'vang' ? { emissive: 0x7a6a30, roughness: 0.4 } : k === 'man' ? { roughness: 0.2 } : k === 'su' ? { roughness: 0.25 } : { roughness: rough };
  if (tex) o.map = texOf(tex);
  return (fMat[key] = M(col, o));
}
// Khối của món đồ: hộp, trụ đứng, trụ nằm (theo chiều rộng) hoặc cầu, vừa trong hộp w × h × d
function furnGeo(shape, w, h, d) {
  if (shape === 'cyl') { const g = new THREE.CylinderGeometry(0.5, 0.5, 1, 24); g.scale(w, h, d); return g; }
  if (shape === 'cylx') { const g = new THREE.CylinderGeometry(0.5, 0.5, 1, 24); g.rotateZ(Math.PI / 2); g.scale(w, h, d); return g; }
  if (shape === 'sph') { const g = new THREE.SphereGeometry(0.5, 20, 14); g.scale(w, h, d); return g; }
  return new THREE.BoxGeometry(w, h, d);
}
let last = { cx: 0, cz: 0, H: 3.3, slabT: 0.2 };

let R, S, cam, ctl, box, G = null, auto = false, under = null, hemi, sun, night = false, dark = false;
// Đèn của đồ nội thất (bật khi xem buổi tối): độ cao bóng đèn so với sàn, màu ấm
const LAMPS = { den_chum: 2.25, den_cay: 1.45, tab_dau_giuong: 0.9, ban_tho: 1.2 };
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
  hemi = new THREE.HemisphereLight(0xffffff, 0xb8b2a8, 1.6);
  S.add(hemi);
  sun = new THREE.DirectionalLight(0xffffff, 2.2);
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
  sky();
}
export function resize() {
  const w = box.clientWidth, h = box.clientHeight;
  if (!w || !h) return;
  R.setSize(w, h, false);
  cam.aspect = w / h;
  cam.updateProjectionMatrix();
}
// Nền theo giao diện sáng/tối; buổi tối: trời tối, nắng tắt, đèn trong nhà sáng
function sky() {
  if (!S) return;
  S.background.setHex(night ? 0x0d1424 : dark ? 0x1b1e23 : 0xf4f5f7);
  hemi.intensity = night ? 0.18 : 1.6;
  hemi.color.setHex(night ? 0x7f95c8 : 0xffffff);
  sun.intensity = night ? 0.12 : 2.2;
  R.toneMappingExposure = night ? 1.25 : 1;
}
export function setNight(v) { night = !!v; sky(); }
export function setDark(v) { dark = !!v; sky(); }
export function setAuto(v) { auto = v; ctl.autoRotate = v; ctl.autoRotateSpeed = 0.8; }

// cutAbove: số tầng (1..n) muốn nhìn vào trong; bỏ các tầng phía trên và mái
export function build(plan, { cutTop = false, keepView = false, cutAbove = null } = {}) {
  let nLamp = 0;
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
      for (const [a0, b0, a1, b1, y0p, y1p, ck, shape] of F.parts) {
        const w = (a1 - a0) * it.w, d = (b1 - b0) * it.d, h = Math.max(0.01, y1p - y0p);
        const m = new THREE.Mesh(furnGeo(shape, w, h, d), furnMat(ck, it));
        m.position.set((a0 + a1) / 2 * it.w - it.w / 2, y0p + h / 2, (b0 + b1) / 2 * it.d - it.d / 2);
        m.castShadow = m.receiveShadow = true;
        g.add(m);
      }
      g.position.set(it.x - cx, y0 + slabT, it.z - cz);
      g.rotation.y = -((it.rot || 0) * Math.PI) / 180;
      G.add(g);
      if (night && LAMPS[it.type] != null && nLamp < 12) {
        nLamp++;
        const L = new THREE.PointLight(0xffc27a, it.type === 'den_chum' ? 9 : 4, it.type === 'den_chum' ? 9 : 5, 1.6);
        L.position.set(it.x - cx, y0 + slabT + LAMPS[it.type], it.z - cz);
        G.add(L);
      }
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
    if (cam.fov !== 40) { cam.fov = 40; cam.updateProjectionMatrix(); }
    const r = Math.max(b.w, b.d, nF * H) * 1.6 + 8;
    cam.position.set(r * 0.75, r * 0.65, r * 0.95);
    ctl.target.set(0, (nF * H) / 2.5, 0);
    ctl.update();
  }
}

export function render() { ctl.update(); R.render(S, cam); }
// Ảnh góc nhìn 3D hiện tại (để gửi AI vẽ phối cảnh)
export function frame() { ctl.update(); R.render(S, cam); return R.domElement; }
export const snapshot = () => R.domElement.toDataURL('image/png');
export const canvas = () => R.domElement;

export function exportGLB() {
  return new Promise((res, rej) => {
    new GLTFExporter().parse(G, (buf) => res(new Blob([buf], { type: 'model/gltf-binary' })), rej, { binary: true });
  });
}

// Góc nhìn người đứng trong phòng (tầm mắt 1,6 m), nhìn dọc theo chiều dài phòng
export function eyeView(room, level, furn = []) {
  const { cx, cz, H, slabT } = last;
  const y = (level - 1) * (H + slabT) + slabT + 1.4; // ngang tầm mắt, như chân máy ảnh
  if (cam.fov !== 62) { cam.fov = 62; cam.updateProjectionMatrix(); } // góc rộng như ống kính nội thất ~24 mm
  const hfov = (Math.atan(Math.tan((cam.fov * Math.PI) / 360) * cam.aspect) * 180) / Math.PI;
  const e = pickEye(room, furn, { hfov: hfov * 0.85, wall: 0.1 });
  cam.position.set(e.x - cx, y, e.z - cz);
  ctl.target.set(e.tx - cx, y - 0.45, e.tz - cz); // hơi chúc xuống để thấy mặt đồ
  ctl.update();
}
// Góc chim bay: nhìn chéo từ phía trước bên phải, cao khoảng 35°, thấy trọn công trình
export function birdView(plan) {
  if (cam.fov !== 40) { cam.fov = 40; cam.updateProjectionMatrix(); }
  const b = boundsAll(plan);
  const w = b.empty ? 10 : b.w, d = b.empty ? 10 : b.d, h = plan.wallH * plan.floors;
  const R0 = Math.max(w, d, h) * 1.15 + 6;
  ctl.target.set(0, h * 0.35, 0);
  cam.position.set(R0 * 0.62, h * 0.35 + R0 * 0.62, R0 * 0.75);
  ctl.update();
}
