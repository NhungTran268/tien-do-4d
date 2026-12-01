// AI vẽ phối cảnh nội thất bằng Google Gemini (dùng chung cho hàm Netlify và bài kiểm tra).
// Ảnh 1: góc nhìn 3D khối đơn giản (giữ bố cục). Ảnh 2 (tuỳ chọn): ảnh mẫu phong cách.

export const AI_STYLES = {
  sang_trong: 'modern luxury: dark walnut wood wall panels, black marble with gold veins, cream boucle fabric sofa, cognac leather armchair, brushed brass accents, warm hidden LED strip lighting, polished grey stone floor',
  toi_gian: 'light minimal Scandinavian: light oak wood, white walls, grey fabric, soft daylight, clean lines, few decorations',
  am_cung: 'warm and cosy: cherry wood, beige linen fabric, moss green accents, warm table lamps, textured rug, indoor plants',
  indochine: 'Indochine Vietnamese style: dark wood, rattan, encaustic cement tiles, ceramic vases, ceiling fan, tropical plants',
  japandi: 'Japandi: light ash wood, low furniture, natural linen, washi paper lamps, muted earthy tones',
};
export const ROOM_EN = [
  [/ngủ|ngu|master/i, 'bedroom'], [/khách|khach|sinh hoạt/i, 'living room'], [/bếp|bep|ăn\b|an\b/i, 'kitchen and dining room'],
  [/wc|vệ sinh|tắm|tam/i, 'bathroom'], [/làm việc|đọc|học/i, 'home office'], [/thờ|tho\b/i, 'Vietnamese ancestral altar room'],
  [/sảnh|sanh|xe|gara/i, 'entrance hall'],
];
export const roomEn = (name) => (ROOM_EN.find(([re]) => re.test(name || '')) || [null, 'room'])[1];

export function buildPrompt({ style = 'sang_trong', room = '', note = '', hasRef = false } = {}) {
  const st = AI_STYLES[style] || AI_STYLES.sang_trong;
  const lines = [
    `Create a photorealistic interior architectural visualization of this ${roomEn(room)}.`,
    'The first image is a simple 3D block model. Keep exactly the same camera position, viewing angle, room shape, wall positions, windows and doors.',
    'Replace every simple block with a real, high-end piece of furniture of the same type, position and size. Do not add or remove large furniture.',
    `Interior style: ${st}.`,
  ];
  if (hasRef) lines.push('The second image is a style reference only: copy its materials, colour palette, lighting mood and level of detail, not its layout.');
  if (note) lines.push(`Client notes (Vietnamese): ${String(note).slice(0, 300)}`);
  lines.push('Realistic soft global illumination, physically based materials, sharp details, 16:9 landscape, no text, no watermark, no people.');
  return lines.join('\n');
}

// Thân yêu cầu cho Interactions API của Gemini
export function buildBody({ model, prompt, image, ref, size = '1K' }) {
  const input = [{ type: 'text', text: prompt }, { type: 'image', mime_type: image.mime || 'image/jpeg', data: image.data }];
  if (ref) input.push({ type: 'image', mime_type: ref.mime || 'image/jpeg', data: ref.data });
  return { model, input, response_format: { type: 'image', aspect_ratio: '16:9', image_size: size } };
}

// Tìm mọi ảnh base64 trong phản hồi (chấp nhận cả kiểu Interactions lẫn kiểu generateContent cũ)
export function findImages(res) {
  const out = [];
  const walk = (o) => {
    if (!o || typeof o !== 'object') return;
    if (Array.isArray(o)) { o.forEach(walk); return; }
    if (o.type === 'image' && typeof o.data === 'string' && o.data.length > 100) out.push({ mime: o.mime_type || o.mimeType || 'image/png', data: o.data });
    else if (o.inlineData && typeof o.inlineData.data === 'string') out.push({ mime: o.inlineData.mimeType || 'image/png', data: o.inlineData.data });
    else if (o.inline_data && typeof o.inline_data.data === 'string') out.push({ mime: o.inline_data.mime_type || 'image/png', data: o.inline_data.data });
    for (const k of Object.keys(o)) if (k !== 'data' && k !== 'inlineData' && k !== 'inline_data') walk(o[k]);
  };
  walk(res);
  // bỏ trùng (output_image thường lặp lại ảnh cuối trong steps)
  const seen = new Set();
  return out.filter((x) => { const k = x.data.slice(0, 64) + x.data.length; if (seen.has(k)) return false; seen.add(k); return true; });
}

// Ảnh base64 hợp lệ, không quá maxKB
export function okImage(img, maxKB = 2500) {
  return !!img && typeof img.data === 'string' && /^[A-Za-z0-9+/=]+$/.test(img.data.slice(0, 200)) && img.data.length * 0.75 <= maxKB * 1024
    && ['image/jpeg', 'image/png', 'image/webp'].includes(img.mime || 'image/jpeg');
}

// So khớp mã truy cập không lộ thời gian
export function samePass(a, b) {
  a = String(a || ''); b = String(b || '');
  let d = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return d === 0 && b.length > 0;
}
