import './i18n.js';
// Trang giới thiệu: mô hình 3D tự phát theo tiến độ của công trình mẫu.
import { buildTasks } from './wbs.js';
import { cpm } from './cpm.js';
import { normalizeParams } from './layout.js';
import { DEFAULT_PARAMS } from './project.js';
import * as V from './scene3d.js';

const stage = document.getElementById('stage');
const tkDay = document.getElementById('tkDay');
const tkTask = document.getElementById('tkTask');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const P = normalizeParams({ ...DEFAULT_PARAMS });
const { T, K } = buildTasks(P);
const { end } = cpm(T);

V.init(stage);
V.bgColor();
V.build(P, T, K);

const wide = () => innerWidth > 900;
const frame = () => V.setShowcase({ frameShift: wide() ? 0.22 : 0, autoRotate: !reduce, zoom: false });
frame();
addEventListener('resize', frame);

const DUR = 42; // giây cho cả công trình
let day = reduce ? T[K.slab[8]].ef : T[K.slab[3]].es, hold = 0, last = performance.now(), shown = -1;
function ticker() {
  const d = Math.floor(day);
  if (d === shown) return;
  shown = d;
  const a = T.filter((t) => day >= t.es && day < t.ef);
  const t = a.find((x) => x.crit) || a[0];
  tkDay.textContent = `Ngày ${d + 1}`;
  tkTask.textContent = t ? t.name + (t.crit ? ' · găng' : '') : day >= end ? 'Hoàn thành công trình' : '';
}
V.update(day, 99);
ticker();

let visible = true;
new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(stage);
function loop(t) {
  const dt = Math.min(0.1, (t - last) / 1000);
  last = t;
  if (visible) {
    if (!reduce) {
      if (day >= end) { hold += dt; if (hold > 3) { day = 0; hold = 0; } }
      else day = Math.min(end, day + (dt * end) / DUR);
      V.update(day, 99);
      ticker();
    }
    V.render(dt);
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
