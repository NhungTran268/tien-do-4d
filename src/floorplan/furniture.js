// Nội thất mức 2: đồ dùng ghép từ khối, trụ, cầu; chọn được màu gỗ và màu vải cho từng món.
// Mỗi món: w × d là kích thước mặt bằng (m), parts là các khối [x0, z0, x1, z1, y0, y1, màu, hình]
// với x, z tính theo tỉ lệ 0–1 của w, d (z = 0 là phía lưng, sát tường), y tính bằng mét.
// hình: bỏ trống = hộp; 'cyl' = trụ đứng; 'cylx' = trụ nằm theo chiều rộng (bánh xe); 'sph' = khối cầu.
// Màu 'go', 'go2' (gỗ sẫm hơn) theo lựa chọn gỗ; 'vai' theo lựa chọn vải của từng món.

export const COLORS = {
  go: 0xb07a4a, go2: 0x8a5a33, nem: 0xf3efe6, goi: 0xffffff, vai: 0x6f7f95, trang: 0xf2f2f0, da: 0x3b3b3b,
  bac: 0xc8ccd2, su: 0xfafafa, kinh: 0x9fd2f0, den: 0x1e1e1e, do: 0x9b2a1f, chau: 0x8b5a2b, la: 0x4f9a4a,
  xe: 0x2c3e66, oto: 0xb8bec8, tham: 0xc9a27e, man: 0x0d1117, vang: 0xf6e7b0, inox: 0x9aa1a8,
  da_vang: 0x1d1d1f, dong: 0xb58a4a, cognac: 0xa65b2a, do2: 0x6e1f2a, kem: 0xece5d8, tranh: 0xb6483a,
};

// Vật liệu chọn được. tex: kiểu vân dựng trong 3D ('van_go', 'vai', 'da').
export const WOODS = {
  soi: { name: 'Gỗ sồi sáng', c: 0xc79b6b, tex: 'van_go' },
  oc_cho: { name: 'Gỗ óc chó', c: 0x6e4a32, tex: 'van_go' },
  xoan: { name: 'Gỗ xoan đào', c: 0xa0522d, tex: 'van_go' },
  trang: { name: 'Sơn trắng', c: 0xefece6 },
  den: { name: 'Sơn đen mờ', c: 0x2b2b2b },
};
export const FABRICS = {
  xam: { name: 'Vải xám', c: 0x7d8590, tex: 'vai' },
  be: { name: 'Vải be', c: 0xd6c6a8, tex: 'vai' },
  xanh: { name: 'Vải xanh navy', c: 0x2f3d5c, tex: 'vai' },
  reu: { name: 'Vải xanh rêu', c: 0x5d6b4c, tex: 'vai' },
  kem: { name: 'Vải kem', c: 0xece5d8, tex: 'vai' },
  da_nau: { name: 'Da nâu', c: 0x7b4a2c, tex: 'da' },
  da_bo: { name: 'Da bò cognac', c: 0xa65b2a, tex: 'da' },
};
export const DEFAULT_WOOD = 'soi', DEFAULT_FABRIC = 'xam';
// Phong cách áp cho cả tầng. by: màu vải riêng cho từng loại đồ (ghế bành da bò như concept).
export const STYLES = {
  sang_trong: { name: 'Hiện đại sang trọng', note: 'Gỗ óc chó, vải kem, ghế bành da bò, đá marble đen vân vàng', wood: 'oc_cho', fabric: 'kem', by: { ghe_banh: 'da_bo', ghe_an_boc: 'kem', giuong_boc: 'be' } },
  toi_gian: { name: 'Tối giản sáng', note: 'Gỗ sồi sáng, vải xám', wood: 'soi', fabric: 'xam', by: {} },
  am_cung: { name: 'Ấm cúng', note: 'Gỗ xoan đào, vải be, ghế bành xanh rêu', wood: 'xoan', fabric: 'be', by: { ghe_banh: 'reu' } },
};
// Ảnh phối cảnh mẫu cho phong cách Hiện đại sang trọng (concept nội thất tầng 1)
export const STYLE_PHOTOS = [
  ['/img/noi-that/phong-khach.jpg', 'Phòng khách: sofa góc vải kem, bàn trà đá đen, ghế bành da bò'],
  ['/img/noi-that/vach-tivi.jpg', 'Vách tivi ốp đá và gỗ óc chó'],
  ['/img/noi-that/ban-an.jpg', 'Bàn ăn đá dài, ghế bọc nệm, đèn chùm'],
  ['/img/noi-that/bep.jpg', 'Bếp chữ L, đảo bếp đá và ghế bar'],
  ['/img/noi-that/phong-ngu.jpg', 'Phòng ngủ: giường bọc nệm đầu cao, tab đầu giường'],
];

const legs = (y1, c = 'go2', i = 0.05) => [[0, 0, i, i, 0, y1, c], [1 - i, 0, 1, i, 0, y1, c], [0, 1 - i, i, 1, 0, y1, c], [1 - i, 1 - i, 1, 1, 0, y1, c]];

export const FURN = {
  giuong_doi: { name: 'Giường đôi', room: 'Phòng ngủ', w: 1.8, d: 2.0, parts: [[0, 0, 1, 1, 0.08, 0.38, 'go'], ...legs(0.08, 'go2', 0.04), [0.02, 0.06, 0.98, 0.99, 0.38, 0.6, 'nem'], [0, 0, 1, 0.06, 0.08, 1.1, 'vai'], [0.08, 0.08, 0.46, 0.22, 0.6, 0.74, 'goi'], [0.54, 0.08, 0.92, 0.22, 0.6, 0.74, 'goi'], [0.02, 0.55, 0.98, 0.99, 0.6, 0.64, 'vai']] },
  giuong_don: { name: 'Giường đơn', room: 'Phòng ngủ', w: 1.2, d: 2.0, parts: [[0, 0, 1, 1, 0.08, 0.38, 'go'], ...legs(0.08, 'go2', 0.05), [0.03, 0.06, 0.97, 0.99, 0.38, 0.6, 'nem'], [0, 0, 1, 0.06, 0.08, 1.0, 'vai'], [0.18, 0.08, 0.82, 0.22, 0.6, 0.74, 'goi'], [0.03, 0.55, 0.97, 0.99, 0.6, 0.64, 'vai']] },
  giuong_boc: { name: 'Giường bọc nệm đầu cao', room: 'Phòng ngủ', w: 1.9, d: 2.2, parts: [[0, 0.04, 1, 1, 0.05, 0.4, 'vai'], [0, 0, 1, 0.07, 0.05, 1.3, 'vai'], [0.04, 0.08, 0.96, 0.98, 0.4, 0.6, 'nem'], [0.08, 0.09, 0.47, 0.24, 0.6, 0.78, 'goi'], [0.53, 0.09, 0.92, 0.24, 0.6, 0.78, 'goi'], [0.03, 0.55, 0.97, 0.99, 0.6, 0.65, 'kem'], [0.03, 0.75, 0.97, 0.99, 0.65, 0.67, 'den']] },
  tab_dau_giuong: { name: 'Tab đầu giường', room: 'Phòng ngủ', w: 0.55, d: 0.42, parts: [[0, 0, 1, 1, 0.12, 0.55, 'go'], [0, 0, 1, 1, 0.55, 0.58, 'da_vang'], [0.05, 0.05, 0.95, 0.95, 0, 0.12, 'dong'], [0.35, 0.3, 0.65, 0.6, 0.58, 0.85, 'den', 'cyl'], [0.25, 0.2, 0.75, 0.7, 0.85, 1.0, 'vang', 'cyl']] },
  tu_ao: { name: 'Tủ quần áo', room: 'Phòng ngủ', w: 1.6, d: 0.6, parts: [[0, 0, 1, 1, 0.08, 2.2, 'go'], [0.01, 0.02, 0.99, 1, 0, 0.08, 'go2'], [0.497, 0.99, 0.503, 1.0, 0.1, 2.18, 'go2'], [0.44, 1, 0.46, 1.04, 0.95, 1.35, 'inox'], [0.54, 1, 0.56, 1.04, 0.95, 1.35, 'inox']] },
  ban_trang_diem: { name: 'Bàn trang điểm', room: 'Phòng ngủ', w: 1.0, d: 0.45, parts: [[0, 0, 1, 1, 0.72, 0.76, 'go'], [0, 0, 0.35, 1, 0.05, 0.72, 'go'], ...legs(0.72, 'go2', 0.04), [0.2, 0, 0.8, 0.06, 0.85, 1.55, 'kinh', 'cyl']] },
  sofa: { name: 'Sofa 3 chỗ', room: 'Phòng khách', w: 2.2, d: 0.9, parts: [[0.06, 0.25, 0.94, 1, 0.12, 0.3, 'vai'], [0.08, 0.27, 0.355, 0.98, 0.3, 0.45, 'vai'], [0.365, 0.27, 0.635, 0.98, 0.3, 0.45, 'vai'], [0.645, 0.27, 0.92, 0.98, 0.3, 0.45, 'vai'], [0, 0, 1, 0.25, 0.12, 0.85, 'vai'], [0, 0.2, 0.07, 1, 0.12, 0.62, 'vai'], [0.93, 0.2, 1, 1, 0.12, 0.62, 'vai'], [0.1, 0.22, 0.25, 0.32, 0.45, 0.75, 'goi'], [0.75, 0.22, 0.9, 0.32, 0.45, 0.75, 'goi'], ...legs(0.12, 'go2', 0.03)] },
  ghe_banh: { name: 'Ghế bành', room: 'Phòng khách', w: 0.85, d: 0.85, parts: [[0.1, 0.25, 0.9, 1, 0.15, 0.45, 'vai'], [0, 0, 1, 0.25, 0.15, 0.85, 'vai'], [0, 0.2, 0.12, 1, 0.15, 0.62, 'vai'], [0.88, 0.2, 1, 1, 0.15, 0.62, 'vai'], ...legs(0.15, 'go2', 0.06)] },
  ban_tra: { name: 'Bàn trà', room: 'Phòng khách', w: 1.0, d: 0.6, parts: [[0, 0, 1, 1, 0.4, 0.45, 'go'], ...legs(0.4, 'go2', 0.06), [0.06, 0.08, 0.94, 0.92, 0.12, 0.15, 'go']] },
  ke_tivi: { name: 'Kệ tivi', room: 'Phòng khách', w: 1.8, d: 0.4, parts: [[0, 0, 1, 1, 0.1, 0.5, 'go'], [0.02, 0.05, 0.98, 0.95, 0, 0.1, 'go2'], [0.33, 0.99, 0.335, 1.0, 0.12, 0.48, 'go2'], [0.665, 0.99, 0.67, 1.0, 0.12, 0.48, 'go2'], [0.42, 0.35, 0.58, 0.6, 0.5, 0.55, 'den'], [0.18, 0.42, 0.82, 0.5, 0.55, 1.25, 'man']] },
  den_cay: { name: 'Đèn cây', room: 'Phòng khách', w: 0.4, d: 0.4, parts: [[0.15, 0.15, 0.85, 0.85, 0, 0.03, 'den', 'cyl'], [0.46, 0.46, 0.54, 0.54, 0.03, 1.35, 'den', 'cyl'], [0, 0, 1, 1, 1.3, 1.6, 'vang', 'cyl']] },
  sofa_goc: { name: 'Sofa góc chữ L', room: 'Phòng khách', w: 3.2, d: 1.9, parts: [[0, 0, 1, 0.14, 0.12, 0.8, 'vai'], [0, 0.12, 1, 0.5, 0.12, 0.42, 'vai'], [0, 0.5, 0.33, 1, 0.12, 0.42, 'vai'], [0.95, 0.12, 1, 0.5, 0.12, 0.6, 'vai'], [0.12, 0.13, 0.22, 0.2, 0.42, 0.7, 'do2'], [0.4, 0.13, 0.5, 0.2, 0.42, 0.7, 'do2'], [0.65, 0.13, 0.75, 0.2, 0.42, 0.7, 'do2'], [0.01, 0.01, 0.99, 0.5, 0, 0.12, 'den'], [0.01, 0.5, 0.33, 0.99, 0, 0.12, 'den']] },
  don: { name: 'Đôn bọc nệm', room: 'Phòng khách', w: 0.9, d: 0.9, parts: [[0, 0, 1, 1, 0.05, 0.42, 'vai'], [0.05, 0.05, 0.95, 0.95, 0, 0.05, 'den']] },
  ban_tra_tron: { name: 'Bàn trà tròn đá đen', room: 'Phòng khách', w: 1.0, d: 1.0, parts: [[0, 0, 1, 1, 0.3, 0.38, 'da_vang', 'cyl'], [0.15, 0.15, 0.85, 0.85, 0, 0.3, 'den', 'cyl'], [0.38, 0.38, 0.62, 0.62, 0.38, 0.5, 'inox', 'sph']] },
  tranh: { name: 'Tranh treo tường', room: 'Phòng khách', w: 1.0, d: 0.06, parts: [[0, 0, 1, 1, 1.15, 2.25, 'dong'], [0.04, 0.3, 0.96, 1.1, 1.2, 2.2, 'tranh']] },
  ban_an: { name: 'Bàn ăn 4–6 người', room: 'Bếp, ăn', w: 1.6, d: 0.9, parts: [[0, 0, 1, 1, 0.72, 0.76, 'go'], [0.03, 0.05, 0.97, 0.95, 0.64, 0.72, 'go2'], ...legs(0.72, 'go2', 0.04)] },
  ghe: { name: 'Ghế ăn', room: 'Bếp, ăn', w: 0.45, d: 0.45, parts: [[0, 0, 1, 1, 0.42, 0.46, 'go'], [0.05, 0.05, 0.95, 0.95, 0.46, 0.5, 'vai'], [0, 0, 1, 0.1, 0.46, 0.92, 'go'], ...legs(0.42, 'go2', 0.1)] },
  ban_an_da: { name: 'Bàn ăn đá dài 10 người', room: 'Bếp, ăn', w: 3.0, d: 1.1, parts: [[0, 0, 1, 1, 0.72, 0.77, 'da_vang'], [0.18, 0.3, 0.3, 0.7, 0, 0.72, 'go2'], [0.7, 0.3, 0.82, 0.7, 0, 0.72, 'go2'], [0.25, 0.42, 0.75, 0.58, 0.6, 0.66, 'go2']] },
  ghe_an_boc: { name: 'Ghế ăn bọc nệm', room: 'Bếp, ăn', w: 0.55, d: 0.55, parts: [[0.05, 0.1, 0.95, 0.95, 0.42, 0.5, 'vai'], [0, 0, 1, 0.3, 0.42, 0.85, 'vai', 'cyl'], ...legs(0.42, 'den', 0.06)] },
  dao_bep: { name: 'Đảo bếp đá', room: 'Bếp, ăn', w: 2.2, d: 0.9, parts: [[0.02, 0.02, 0.98, 0.98, 0.08, 0.88, 'go'], [0, 0, 1, 1, 0.88, 0.92, 'da_vang'], [0.03, 0.03, 0.97, 0.97, 0, 0.08, 'dong']] },
  ghe_bar: { name: 'Ghế bar', room: 'Bếp, ăn', w: 0.4, d: 0.4, parts: [[0, 0, 1, 1, 0.66, 0.74, 'cognac', 'cyl'], [0.47, 0.47, 0.53, 0.53, 0.05, 0.66, 'inox', 'cyl'], [0.1, 0.1, 0.9, 0.9, 0.25, 0.27, 'inox', 'cyl'], [0.1, 0.1, 0.9, 0.9, 0, 0.05, 'inox', 'cyl']] },
  den_chum: { name: 'Đèn chùm', room: 'Bếp, ăn', w: 1.0, d: 1.0, parts: [[0.48, 0.48, 0.52, 0.52, 2.3, 3.0, 'dong', 'cyl'], [0.1, 0.45, 0.9, 0.55, 2.28, 2.32, 'dong'], [0.45, 0.1, 0.55, 0.9, 2.28, 2.32, 'dong'], [0, 0.4, 0.2, 0.6, 2.2, 2.4, 'vang', 'sph'], [0.8, 0.4, 1, 0.6, 2.2, 2.4, 'vang', 'sph'], [0.4, 0, 0.6, 0.2, 2.2, 2.4, 'vang', 'sph'], [0.4, 0.8, 0.6, 1, 2.2, 2.4, 'vang', 'sph']] },
  tu_bep: { name: 'Tủ bếp (dưới + trên)', room: 'Bếp, ăn', w: 2.4, d: 0.6, parts: [[0, 0, 1, 0.97, 0.1, 0.85, 'go'], [0.01, 0, 0.99, 0.9, 0, 0.1, 'den'], [0, 0, 1, 1, 0.85, 0.89, 'da'], [0.08, 0.2, 0.3, 0.8, 0.86, 0.9, 'inox'], [0.6, 0.2, 0.85, 0.8, 0.89, 0.9, 'den'], [0.18, 0.05, 0.2, 0.15, 0.89, 1.15, 'inox', 'cyl'], [0, 0, 1, 0.6, 1.5, 2.2, 'go'], [0.6, 0, 0.85, 0.55, 1.4, 1.5, 'inox'], [0.25, 0.97, 0.255, 1.0, 0.12, 0.83, 'go2'], [0.5, 0.97, 0.505, 1.0, 0.12, 0.83, 'go2'], [0.75, 0.97, 0.755, 1.0, 0.12, 0.83, 'go2']] },
  tu_lanh: { name: 'Tủ lạnh', room: 'Bếp, ăn', w: 0.7, d: 0.7, parts: [[0, 0, 1, 1, 0, 1.8, 'bac'], [0.02, 0.99, 0.98, 1.0, 1.2, 1.21, 'den'], [0.08, 1, 0.11, 1.05, 1.3, 1.65, 'inox'], [0.08, 1, 0.11, 1.05, 0.7, 1.1, 'inox']] },
  bon_cau: { name: 'Bồn cầu', room: 'Vệ sinh', w: 0.4, d: 0.7, parts: [[0.08, 0, 0.92, 0.25, 0.38, 0.8, 'su'], [0.25, 0.3, 0.75, 0.85, 0, 0.3, 'su', 'cyl'], [0.05, 0.25, 0.95, 1, 0.3, 0.4, 'su', 'cyl'], [0.07, 0.27, 0.93, 0.98, 0.4, 0.42, 'trang', 'cyl']] },
  lavabo: { name: 'Lavabo + gương', room: 'Vệ sinh', w: 0.6, d: 0.45, parts: [[0, 0, 1, 1, 0.1, 0.8, 'go'], [0.15, 0.15, 0.85, 0.95, 0.8, 0.9, 'su', 'cyl'], [0.47, 0.05, 0.53, 0.25, 0.9, 1.05, 'inox', 'cyl'], [0.1, 0, 0.9, 0.04, 1.0, 1.7, 'kinh']] },
  khay_tam: { name: 'Khu tắm đứng', room: 'Vệ sinh', w: 0.9, d: 0.9, parts: [[0, 0, 1, 1, 0, 0.05, 'su'], [0, 0.97, 1, 1, 0.05, 2.0, 'kinh'], [0.45, 0, 0.55, 0.05, 1.0, 2.0, 'inox', 'cyl'], [0.35, 0.05, 0.65, 0.3, 1.95, 2.0, 'inox', 'cyl']] },
  bon_tam: { name: 'Bồn tắm', room: 'Vệ sinh', w: 1.6, d: 0.75, parts: [[0, 0, 1, 1, 0, 0.55, 'su'], [0.05, 0.08, 0.95, 0.92, 0.5, 0.56, 'kinh'], [0.06, 0.4, 0.1, 0.6, 0.56, 0.7, 'inox', 'cyl']] },
  may_giat: { name: 'Máy giặt', room: 'Giặt phơi', w: 0.6, d: 0.6, parts: [[0, 0, 1, 1, 0, 0.85, 'trang'], [0.2, 0.98, 0.8, 1.02, 0.2, 0.6, 'kinh', 'cylx'], [0.05, 0.98, 0.95, 1.0, 0.72, 0.82, 'bac']] },
  ban_lam_viec: { name: 'Bàn làm việc', room: 'Làm việc', w: 1.2, d: 0.6, parts: [[0, 0, 1, 1, 0.72, 0.75, 'go'], [0.65, 0, 1, 1, 0, 0.72, 'go2'], [0, 0, 0.04, 1, 0, 0.72, 'go2'], [0.25, 0.15, 0.5, 0.2, 0.75, 1.1, 'man']] },
  ke_sach: { name: 'Kệ sách', room: 'Làm việc', w: 0.9, d: 0.35, parts: [[0, 0, 1, 0.1, 0, 2.0, 'go'], [0, 0, 0.04, 1, 0, 2.0, 'go'], [0.96, 0, 1, 1, 0, 2.0, 'go'], [0, 0, 1, 1, 0, 0.04, 'go'], [0, 0, 1, 1, 0.48, 0.52, 'go'], [0, 0, 1, 1, 0.98, 1.02, 'go'], [0, 0, 1, 1, 1.48, 1.52, 'go'], [0, 0, 1, 1, 1.96, 2.0, 'go'], [0.08, 0.15, 0.6, 0.85, 0.52, 0.8, 'do'], [0.2, 0.15, 0.85, 0.85, 1.02, 1.3, 'xe']] },
  tu_giay: { name: 'Tủ giày', room: 'Khác', w: 1.0, d: 0.35, parts: [[0, 0, 1, 1, 0.1, 1.0, 'go'], [0.02, 0.05, 0.98, 0.9, 0, 0.1, 'go2'], [0.497, 0.99, 0.503, 1.0, 0.12, 0.98, 'go2'], [0, 0, 1, 1, 1.0, 1.03, 'go2']] },
  ban_tho: { name: 'Bàn thờ', room: 'Phòng thờ', w: 1.2, d: 0.6, parts: [[0, 0, 1, 1, 0, 1.1, 'do'], [0.1, 0, 0.9, 0.5, 1.1, 1.35, 'do'], [0.45, 0.6, 0.55, 0.8, 1.1, 1.22, 'vang', 'cyl']] },
  cay_canh: { name: 'Chậu cây', room: 'Khác', w: 0.5, d: 0.5, parts: [[0.18, 0.18, 0.82, 0.82, 0, 0.42, 'chau', 'cyl'], [0.47, 0.47, 0.53, 0.53, 0.42, 0.75, 'go2', 'cyl'], [0, 0, 1, 1, 0.65, 1.35, 'la', 'sph']] },
  tham: { name: 'Thảm', room: 'Khác', w: 2.0, d: 1.4, parts: [[0, 0, 1, 1, 0, 0.015, 'tham']] },
  xe_may: { name: 'Xe máy', room: 'Để xe', w: 0.7, d: 1.9, parts: [[0.3, 0.12, 0.7, 0.88, 0.3, 0.75, 'xe'], [0.32, 0.35, 0.68, 0.75, 0.75, 0.88, 'den'], [0.4, 0, 0.6, 0.3, 0, 0.56, 'den', 'cylx'], [0.4, 0.7, 0.6, 1, 0, 0.56, 'den', 'cylx'], [0.15, 0.08, 0.85, 0.12, 0.95, 0.98, 'inox']] },
  o_to: { name: 'Ô tô', room: 'Để xe', w: 1.8, d: 4.5, parts: [[0, 0.02, 1, 0.98, 0.3, 0.85, 'oto'], [0.06, 0.28, 0.94, 0.75, 0.85, 1.45, 'kinh'], [-0.02, 0.1, 0.12, 0.25, 0, 0.64, 'den', 'cylx'], [0.88, 0.1, 1.02, 0.25, 0, 0.64, 'den', 'cylx'], [-0.02, 0.75, 0.12, 0.9, 0, 0.64, 'den', 'cylx'], [0.88, 0.75, 1.02, 0.9, 0, 0.64, 'den', 'cylx']] },
};
// Món đồ có phần gỗ / vải thì cho chọn màu gỗ / màu vải
export const usesWood = (type) => (FURN[type] ? FURN[type].parts.some((p) => p[6] === 'go' || p[6] === 'go2') : false);
export const usesFabric = (type) => (FURN[type] ? FURN[type].parts.some((p) => p[6] === 'vai') : false);
export const FURN_KEYS = Object.keys(FURN);

// Vị trí 4 góc của món đồ trên mặt bằng, theo góc xoay (độ, bội số 90)
export function footprint(f) {
  const r = (((f.rot || 0) % 360) + 360) % 360, swap = r === 90 || r === 270;
  const w = swap ? f.d : f.w, d = swap ? f.w : f.d;
  return { x0: f.x - w / 2, x1: f.x + w / 2, z0: f.z - d / 2, z1: f.z + d / 2, w, d };
}

export function sanitizeFurn(list) {
  const n = (v, lo, hi, d) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : d);
  return (Array.isArray(list) ? list : []).slice(0, 1000).filter((f) => f && FURN[f.type]).map((f) => ({
    id: String(f.id), type: f.type, x: n(f.x, -1000, 1000, 0), z: n(f.z, -1000, 1000, 0),
    w: n(f.w, 0.1, 10, FURN[f.type].w), d: n(f.d, 0.1, 10, FURN[f.type].d), rot: [0, 90, 180, 270].includes(+f.rot) ? +f.rot : 0,
    ...(WOODS[f.wood] ? { wood: f.wood } : {}), ...(FABRICS[f.fabric] ? { fabric: f.fabric } : {}),
  }));
}

// Gợi ý đồ theo tên phòng. rooms: kết quả findRooms (đa giác theo tim tường).
const RULES = [
  [/ngủ|ngu|master/i, ['giuong_doi', 'tu_ao']],
  [/khách|khach|sinh hoạt|sinh hoat/i, ['sofa', 'ke_tivi', 'ban_tra', 'ghe_banh']],
  [/bếp|bep|ăn|an\b/i, ['tu_bep', 'tu_lanh', 'ban_an']],
  [/wc|vệ sinh|ve sinh|tắm|tam/i, ['bon_cau', 'lavabo']],
  [/làm việc|lam viec|đọc|doc|học|hoc/i, ['ban_lam_viec', 'ke_sach']],
  [/thờ|tho\b/i, ['ban_tho']],
  [/xe|gara|garage|sảnh|sanh/i, ['xe_may', 'xe_may']],
  [/giặt|giat|phơi|phoi/i, ['may_giat']],
];
// Ô vuông của món đồ nằm trọn trong phòng (cả 4 góc và tâm), cách tim tường một khoảng m
function inside(poly, fp, m) {
  const pts = [[fp.x0 - m, fp.z0 - m], [fp.x1 + m, fp.z0 - m], [fp.x0 - m, fp.z1 + m], [fp.x1 + m, fp.z1 + m], [(fp.x0 + fp.x1) / 2, (fp.z0 + fp.z1) / 2]];
  return pts.every(([x, z]) => pip(x, z, poly));
}
function pip(x, z, poly) {
  let ins = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ins = !ins;
  }
  return ins;
}
const overlap = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0;

// Gợi ý đồ theo tên phòng: thử đặt sát tường trên, dưới, trái, phải, giữa; nếu không vừa thì tìm chỗ trống
// gần nhất trong phòng (lưới 25 cm). Không đè lên đồ đã có (others) và không ra ngoài phòng.
export function suggestFor(room, uid, halfT = 0.1, others = []) {
  const rule = RULES.find(([re]) => re.test(room.name || ''));
  if (!rule) return [];
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const [x, z] of room.poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const m = halfT + 0.03, placed = others.map(footprint), out = [];
  const ax = room.labelX ?? room.cx, az = room.labelZ ?? room.cz; // ưu tiên gần chỗ ghi tên phòng
  for (const type of rule[1]) {
    const F = FURN[type];
    let best = null;
    for (const rot of [0, 180, 90, 270]) {
      const swap = rot === 90 || rot === 270, w = swap ? F.d : F.w, d = swap ? F.w : F.d;
      // vị trí sát tường theo hướng lưng của món đồ
      const wallPos = { 0: [ax, z0 + m + d / 2], 180: [ax, z1 - m - d / 2], 90: [x1 - m - w / 2, az], 270: [x0 + m + w / 2, az] }[rot];
      for (let gx = x0 + m + w / 2; gx <= x1 - m - w / 2 + 1e-6; gx += 0.25) for (let gz = z0 + m + d / 2; gz <= z1 - m - d / 2 + 1e-6; gz += 0.25) {
        const cand = { x: gx, z: gz, w: F.w, d: F.d, rot };
        const fp = footprint(cand);
        if (!inside(room.poly, fp, m - halfT) || placed.some((q) => overlap(fp, q))) continue;
        // điểm: gần tường (lưng sát tường) + gần chỗ ghi tên phòng
        const score = Math.hypot(gx - wallPos[0], gz - wallPos[1]) + 0.3 * Math.hypot(gx - ax, gz - az);
        if (!best || score < best.score) best = { score, cand };
      }
    }
    if (!best) continue;
    const item = { id: uid('f'), type, x: Math.round(best.cand.x * 100) / 100, z: Math.round(best.cand.z * 100) / 100, w: F.w, d: F.d, rot: best.cand.rot };
    placed.push(footprint(item));
    out.push(item);
  }
  return out;
}
