// Quay video từ canvas 3D: ghép khung hình 3D + dải thông tin (logo, ngày, công việc) rồi ghi bằng MediaRecorder.
// MP4 nếu trình duyệt hỗ trợ ghi MP4, không thì WebM.

const TYPES = ['video/mp4;codecs=avc1.42E01E', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
export function pickType() {
  if (typeof MediaRecorder === 'undefined') return null;
  return TYPES.find((t) => MediaRecorder.isTypeSupported(t)) || null;
}

/**
 * @param {object} o
 *  source: canvas 3D; width, height: cỡ video; seconds: độ dài; fps
 *  step(p, dt): đặt trạng thái cảnh tại tiến trình p ∈ [0,1] và vẽ 3D
 *  overlay(ctx, w, h, p): vẽ chữ lên khung
 *  onProgress(p), signal: { stop: false }
 */
export async function record(o) {
  const type = pickType();
  if (!type) throw new Error('Trình duyệt này không hỗ trợ quay video. Hãy dùng Chrome, Edge hoặc Firefox bản mới.');
  const { width: W, height: H, seconds, fps = 30 } = o;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext('2d');
  const stream = cv.captureStream(fps);
  const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: Math.round(W * H * fps * 0.12) });
  const chunks = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise((res) => (rec.onstop = res));
  rec.start(500);
  const t0 = performance.now();
  let last = t0;
  await new Promise((resolve) => {
    const frame = (t) => {
      const p = Math.min(1, (t - t0) / 1000 / seconds), dt = Math.min(0.1, (t - last) / 1000);
      last = t;
      o.step(p, dt);
      // 3D phủ kín khung (cắt giữa nếu khác tỉ lệ)
      const s = o.source, sr = s.width / s.height, dr = W / H;
      let sw = s.width, sh = s.height, sx = 0, sy = 0;
      if (sr > dr) { sw = s.height * dr; sx = (s.width - sw) / 2; } else { sh = s.width / dr; sy = (s.height - sh) / 2; }
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, W, H);
      ctx.drawImage(s, sx, sy, sw, sh, 0, 0, W, H);
      o.overlay(ctx, W, H, p);
      o.onProgress && o.onProgress(p);
      if (p >= 1 || (o.signal && o.signal.stop)) { setTimeout(resolve, 300); return; }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
  rec.stop();
  await done;
  stream.getTracks().forEach((tr) => tr.stop());
  return { blob: new Blob(chunks, { type: type.split(';')[0] }), ext: type.startsWith('video/mp4') ? 'mp4' : 'webm' };
}

// Dải thông tin chuẩn cho video công trường
export function drawBand(ctx, W, H, { title, line1, line2, p, crit }) {
  const u = Math.max(1, Math.min(W, H) / 720);
  const bh = 96 * u;
  const g = ctx.createLinearGradient(0, H - bh * 1.6, 0, H);
  g.addColorStop(0, 'rgba(17,17,17,0)');
  g.addColorStop(0.45, 'rgba(17,17,17,.82)');
  g.addColorStop(1, 'rgba(17,17,17,.92)');
  ctx.fillStyle = g;
  ctx.fillRect(0, H - bh * 1.6, W, bh * 1.6);
  const pad = 28 * u;
  // logo
  const lx = pad, ly = H - bh + 8 * u, ls = 40 * u;
  ctx.fillStyle = '#fff';
  ctx.fillRect(lx, ly, ls, ls);
  ctx.fillStyle = '#111';
  [[0.14, 0.53, 0.16, 0.31], [0.33, 0.28, 0.19, 0.56], [0.55, 0.42, 0.14, 0.42], [0.72, 0.59, 0.14, 0.25]].forEach(([x, y, w, h]) => ctx.fillRect(lx + x * ls, ly + y * ls, w * ls, h * ls));
  ctx.fillStyle = '#e4002b';
  ctx.fillRect(lx + 0.11 * ls, ly + 0.84 * ls, 0.78 * ls, 0.05 * ls);
  ctx.textBaseline = 'alphabetic';
  const tx = lx + ls + 14 * u, portrait = H > W;
  ctx.font = `800 ${30 * u}px Archivo, Arial, sans-serif`;
  const dateW = ctx.measureText(line1).width;
  const maxT = portrait ? W - tx - pad : W - tx - pad - dateW - 24 * u;
  if (portrait) {
    // khung dọc: ngày to nằm riêng một dòng phía trên
    ctx.fillStyle = '#fff';
    ctx.fillText(line1, pad, ly - 18 * u);
  }
  ctx.fillStyle = '#fff';
  ctx.font = `800 ${22 * u}px Archivo, Arial, sans-serif`;
  ctx.fillText(title, tx, ly + 18 * u, maxT);
  ctx.font = `500 ${17 * u}px Archivo, Arial, sans-serif`;
  ctx.fillStyle = crit ? '#ff6b81' : '#ddd';
  ctx.fillText(line2, tx, ly + 42 * u, maxT);
  if (!portrait) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fff';
    ctx.font = `800 ${30 * u}px Archivo, Arial, sans-serif`;
    ctx.fillText(line1, W - pad, ly + 30 * u);
    ctx.textAlign = 'left';
  }
  // thanh tiến độ
  ctx.fillStyle = 'rgba(255,255,255,.25)';
  ctx.fillRect(pad, H - 18 * u, W - 2 * pad, 5 * u);
  ctx.fillStyle = '#e4002b';
  ctx.fillRect(pad, H - 18 * u, (W - 2 * pad) * p, 5 * u);
}
