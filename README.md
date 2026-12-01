# Skyline 4D

Bộ công cụ web cho ngành xây dựng Việt Nam, chạy hoàn toàn trên trình duyệt.

- Web: https://skyline4d.netlify.app
- Kho mã: https://github.com/NhungTran268/tien-do-4d (nhánh `main`)
- Phiên bản: xem `version` trong `package.json` và tab Phiên bản của bảng theo dõi.

## Tài liệu

| Tệp | Nội dung | Ai đọc |
|---|---|---|
| `README.md` | Hướng dẫn tổng thể (tệp này) | Mọi người |
| `docs/YEU-CAU.md` | Sổ yêu cầu của chủ dự án và lịch sử xử lý | Mọi người, cập nhật mỗi lần làm |
| `docs/BAN-GIAO-AI.md` | Quy tắc cho trợ lý AI làm tiếp dự án; mô tả kho công trình `skyline.projects.v2` và `skyline.current` | AI và lập trình viên mới |

Người hay AI mới vào dự án đọc theo thứ tự: `README.md` → `docs/BAN-GIAO-AI.md` → `docs/YEU-CAU.md`.

## Các ứng dụng

Ba ứng dụng dùng chung một **công trình**. Sửa ở ứng dụng này thì các ứng dụng kia tự cập nhật, kể cả khi đang mở ở tab khác.

| Đường dẫn | Ứng dụng | Làm gì |
|---|---|---|
| `/` | Trang chủ | Giới thiệu sản phẩm. Nội dung lấy từ `content/home.json` |
| `/mat-bang/` | Dựng mặt bằng & 3D | Vẽ tường (gõ chiều dài mm), cửa đi, cửa sổ, cột, tên phòng; tự nhận phòng và diện tích; vẽ riêng từng tầng; nội thất (đặt, gợi ý theo tên phòng, nhìn vào trong, đứng trong phòng); chuyển DXF thành tường; xem 3D; xuất DXF, GLB, PNG |
| `/tien-do-4d/` | Tiến độ 4D | Danh sách công trình; lưới trục, ô sàn, cẩu, vận thăng; tự sinh WBS, tính đường găng (CPM), Gantt, nhân lực; mô hình 3D thi công theo ngày; xem từng tầng; nhập DXF; quay video |
| `/du-toan/` | Bóc khối lượng & dự toán | Khối lượng kết cấu từ Tiến độ 4D, xây/trát/cửa/lát nền từ Mặt bằng; hạng mục tự nhập; đơn giá riêng từng công trình; dòng tiền theo tiến độ; In / Lưu PDF; xuất Excel có công thức |
| `/quan-tri/` | Quản trị | Lối vào các công cụ quản trị (không hiện trên tìm kiếm) |
| `/admin` | Sửa nội dung trang chủ | Decap CMS, đăng nhập bằng GitHub |

Đường dẫn cũ `/app/` tự chuyển sang `/tien-do-4d/`.

## Ngôn ngữ

Giao diện có tiếng Việt (mặc định) và tiếng Anh; chọn ở góc trên mỗi trang hoặc thêm `?lang=en` vào đường dẫn. Bản dịch Hàn, Nhật, Trung, Pháp đã có sẵn ở `tools/i18n/de-sau/`, chưa bật. Cách thêm bản dịch: xem mục "Đa ngôn ngữ" trong `docs/BAN-GIAO-AI.md`.

## Chạy trên máy

Cần Node 22.

```bash
npm install
npm run dev      # mở http://localhost:5173
npm test         # kiểm thử (node --test)
npm run build    # đóng gói vào dist/
```

## Đưa lên web

Push lên nhánh `main` là đủ. Netlify chạy `npm test && npm run build` rồi đăng thư mục `dist` (cấu hình trong `netlify.toml`). Kiểm thử hỏng thì bản mới không được đăng, web giữ bản cũ.

## Lưu dữ liệu

Chưa có máy chủ hay tài khoản. Mọi công trình lưu trong `localStorage` của trình duyệt đang dùng:

- `skyline.projects.v2`: kho công trình (tất cả công trình, bản lưu, ảnh thu nhỏ).
- `skyline.current`: mã công trình đang mở.

Mô tả chi tiết ở mục "Kho công trình" trong `docs/BAN-GIAO-AI.md`.

Hệ quả cho người dùng: dữ liệu chỉ có trên đúng trình duyệt đó, xoá dữ liệu trình duyệt là mất. Muốn chuyển máy hay sao lưu, bấm **Xuất file** ở Tiến độ 4D. File `.skyline4d.json` chứa cả kết cấu lẫn mặt bằng vẽ tay.

## Cấu trúc mã

| Đường dẫn | Vai trò |
|---|---|
| `src/project.js` | Kho công trình, bản lưu, xuất/nhập file `.skyline4d.json` |
| `src/projectBar.js`, `.css` | Thanh công trình chung, hộp chọn công trình, đồng bộ giữa các tab |
| `src/layout.js` | Chuẩn hoá tham số; hình học lưới trục, ô sàn, lõi, thiết bị |
| `src/wbs.js` | Sinh danh sách công việc và liên kết (FS/SS + lag) |
| `src/cpm.js` | Tính ES/EF/LS/LF, dự trữ, đường găng, nhân lực theo ngày |
| `src/scene3d.js` | Mô hình 3D/4D (Three.js) |
| `src/gantt.js` | Biểu đồ Gantt và nhân lực (SVG) |
| `src/recorder.js` | Quay video 4D (MP4/WebM) |
| `src/dxf.js` | Đọc DXF: lưới trục, cột, tường, cửa; nét nền |
| `src/planEditor.js` | Trình sửa lưới trục trong Tiến độ 4D |
| `src/main.js` | Ứng dụng Tiến độ 4D |
| `src/floorplan/` | Ứng dụng Dựng mặt bằng: mô hình (`model.js`), trình vẽ, 3D, xuất DXF |
| `src/qto/` | Ứng dụng Dự toán: khối lượng, đơn giá, dòng tiền (`cashflow.js`), xuất Excel |
| `src/util.js` | Hàm dùng chung (`esc`, `fmt`, `arrMax`, `arrMin`, báo lỗi) |
| `src/landing.*`, `site/home.mjs` | Trang chủ, dựng từ `content/home.json` khi build |
| `public/admin/` | Cấu hình Decap CMS |
| `tests/` | Kiểm thử và bản vẽ DXF mẫu (`tests/fixtures/`) |

## Lộ trình

Thứ tự chi tiết và trạng thái nằm trong `docs/YEU-CAU.md`. Tóm tắt các bước tiếp theo:

1. Floor Explorer giai đoạn 2–3 (tách tầng, kích thước, bảng cấu kiện, mặt cắt); Nội thất mức 2 (mẫu đồ thật, vật liệu).
2. Giao diện nhiều thứ tiếng.
3. Về sau: tài khoản và lưu công trình trên máy chủ; nhập IFC từ Revit; sửa tiến độ trên bảng, baseline, % thực tế.
