// Xuất mặt bằng ra DXF (R12, đơn vị mm) mở được bằng AutoCAD.
// Lớp: TUONG, CUA, CUASO, COT, CHU, KICHTHUOC. Trục y của DXF = -z của mặt bằng.
import { wallLen, wallDir, wallPieces } from './model.js';

const LAYERS = [['TUONG', 7], ['CUA', 30], ['CUASO', 4], ['COT', 1], ['CHU', 3], ['KICHTHUOC', 8]];
// Chữ tiếng Việt trong DXF R12: mã hoá \U+XXXX
const enc = (s) => [...s].map((c) => (c.charCodeAt(0) > 126 ? '\\U+' + c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0') : c)).join('');
const f = (v) => (Math.round(v * 1000 * 10) / 10).toString(); // m → mm

export function planToDxf(plan) {
  const out = [];
  const g = (code, v) => out.push(String(code), String(v));
  const line = (layer, x1, z1, x2, z2) => { g(0, 'LINE'); g(8, layer); g(10, f(x1)); g(20, f(-z1)); g(30, 0); g(11, f(x2)); g(21, f(-z2)); g(31, 0); };
  const text = (layer, x, z, h, s, rot = 0) => { g(0, 'TEXT'); g(8, layer); g(10, f(x)); g(20, f(-z)); g(30, 0); g(40, f(h)); g(1, enc(s)); if (rot) g(50, rot.toFixed(2)); g(72, 1); g(73, 2); g(11, f(x)); g(21, f(-z)); g(31, 0); };
  const arc = (layer, cx, cz, r, a0, a1) => { g(0, 'ARC'); g(8, layer); g(10, f(cx)); g(20, f(-cz)); g(30, 0); g(40, f(r)); g(50, a0.toFixed(3)); g(51, a1.toFixed(3)); };

  g(0, 'SECTION'); g(2, 'HEADER'); g(9, '$ACADVER'); g(1, 'AC1009'); g(9, '$INSUNITS'); g(70, 4); g(0, 'ENDSEC');
  g(0, 'SECTION'); g(2, 'TABLES'); g(0, 'TABLE'); g(2, 'LAYER'); g(70, LAYERS.length);
  for (const [n, c] of LAYERS) { g(0, 'LAYER'); g(2, n); g(70, 0); g(62, c); g(6, 'CONTINUOUS'); }
  g(0, 'ENDTAB'); g(0, 'ENDSEC');
  g(0, 'SECTION'); g(2, 'ENTITIES');

  for (const w of plan.walls) {
    const [dx, dz] = wallDir(w), nx = -dz, nz = dx, h = w.t / 2, L = wallLen(w);
    const P = (u, s) => [w.x1 + dx * u + nx * s, w.z1 + dz * u + nz * s];
    // Hai mặt tường, ngắt ở ô cửa; đóng đầu tường
    const solid = wallPieces(plan, w, 1).filter((p) => p[2] === 0 && p[3] === 1);
    for (const [a, b] of solid) {
      for (const s of [-h, h]) line('TUONG', ...P(a, s), ...P(b, s));
      line('TUONG', ...P(a, -h), ...P(a, h));
      line('TUONG', ...P(b, -h), ...P(b, h));
    }
    for (const o of plan.openings.filter((x) => x.wall === w.id)) {
      const a = o.u - o.w / 2, b = o.u + o.w / 2;
      if (o.type === 'window') {
        for (const s of [-h, 0, h]) line('CUASO', ...P(a, s), ...P(b, s));
      } else {
        // Cánh cửa mở 90° và cung quỹ đạo
        const [hx, hz] = P(a, h), lx = hx + nx * o.w, lz = hz + nz * o.w;
        line('CUA', hx, hz, lx, lz);
        const ang = (vx, vz) => (Math.atan2(-vz, vx) * 180) / Math.PI; // góc trong toạ độ DXF
        let a0 = ang(dx, dz), a1 = ang(nx, nz);
        const cross = dx * -nz - -dz * nx; // chiều quay trong hệ DXF
        if (cross < 0) [a0, a1] = [a1, a0];
        arc('CUA', hx, hz, o.w, a0, a1);
      }
    }
    // Kích thước chiều dài tường
    const [mx, mz] = P(L / 2, h + 0.35);
    const rot = (Math.atan2(-dz, dx) * 180) / Math.PI;
    const r = rot > 90 || rot < -90 ? rot + 180 : rot;
    text('KICHTHUOC', mx, mz, 0.22, String(Math.round(L * 1000)), r);
  }
  for (const c of plan.cols) {
    const s = c.s / 2, p = [[c.x - s, c.z - s], [c.x + s, c.z - s], [c.x + s, c.z + s], [c.x - s, c.z + s]];
    // Cột là POLYLINE kín để phần mềm khác nhận ra
    g(0, 'POLYLINE'); g(8, 'COT'); g(66, 1); g(10, 0); g(20, 0); g(30, 0); g(70, 1);
    for (const [x, z] of p) { g(0, 'VERTEX'); g(8, 'COT'); g(10, f(x)); g(20, f(-z)); g(30, 0); }
    g(0, 'SEQEND'); g(8, 'COT');
  }
  for (const l of plan.labels) if (l.text) text('CHU', l.x, l.z, 0.3, l.text);
  g(0, 'ENDSEC');
  g(0, 'EOF');
  return out.join('\r\n') + '\r\n';
}
