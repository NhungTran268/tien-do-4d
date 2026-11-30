# Skyline 4D

Bộ công cụ số cho ngành xây dựng, chạy trên trình duyệt:

- `/` trang chủ giới thiệu các sản phẩm
- `/tien-do-4d/` Tiến độ & biện pháp thi công 4D
- `/mat-bang/` Dựng mặt bằng AutoCAD & đối tượng 3D (xuất DXF, GLB, gửi sang Tiến độ 4D)
- `/du-toan/` Bóc khối lượng & dự toán (từ Tiến độ 4D và Mặt bằng, xuất Excel có công thức)

Link cũ `/app/` tự chuyển sang `/tien-do-4d/`.

Nhập thông số công trình (hình dạng mặt bằng, số tầng, tầng hầm, số nhịp, chu kỳ tầng) → phần mềm tự sinh WBS, tính đường găng, vẽ Gantt, biểu đồ nhân lực và dựng mô hình 3D công trường phát theo từng ngày: tường vây, cọc, hầm, cột, dầm sàn, cốp pha – cây chống, giàn giáo, lưới leo bao che, kính mặt dựng, cẩu tháp, vận thăng, xe bơm, tổng mặt bằng.

## Chạy trên máy

```bash
npm install
npm run dev      # mở http://localhost:5173
npm test         # kiểm thử bộ tính CPM
npm run build    # đóng gói vào thư mục dist/
```

## Cấu trúc

| File | Vai trò |
|---|---|
| `src/wbs.js` | Sinh danh sách công việc và liên kết (FS/SS + lag) từ thông số |
| `src/cpm.js` | Tính ES/EF/LS/LF, dự trữ, đường găng, nhân lực theo ngày |
| `src/scene3d.js` | Mô hình 3D (Three.js) và hiển thị theo ngày |
| `src/gantt.js` | Biểu đồ Gantt và biểu đồ nhân lực (SVG) |
| `src/project.js` | Lưu/mở dự án (trình duyệt) và xuất/nhập file `.skyline4d.json` |
| `src/layout.js` | Mặt bằng: nhịp trục, ô sàn, lõi, vị trí thiết bị, vùng phủ cẩu |
| `src/planEditor.js` | Trình vẽ mặt bằng (SVG) |
| `src/dxf.js` | Đọc bản vẽ DXF: lưới trục, cột → mặt bằng |
| `src/main.js` | Giao diện ứng dụng (`/app/`) |
| `index.html`, `src/landing.*` | Trang chủ (`/`) với mô hình 3D tự phát |
| `du-toan/`, `src/qto/` | Bóc khối lượng, dự toán, xuất Excel (ExcelJS) |
| `mat-bang/`, `src/floorplan/` | Dựng mặt bằng: trình vẽ, xuất DXF R12, dựng 3D, xuất GLB |
| `tests/` | Kiểm thử CPM |

## Triển khai

Web: https://skyline4d.netlify.app — Netlify tự build khi có commit mới trên nhánh `main` (cấu hình trong `netlify.toml`).

## Lộ trình

1. ~~Vẽ mặt bằng~~ (đã có ở v0.2). Tiếp: đọc file DXF (lưới trục, cột) và kéo thả cổng, kho bãi.
2. Sửa tiến độ trên bảng, lịch nghỉ, baseline, % thực tế, cân bằng nguồn lực, nhập/xuất MS Project.
3. Tài khoản và lưu dự án trên máy chủ.
4. Nhập file IFC từ Revit.
