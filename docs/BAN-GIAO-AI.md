# Bàn giao Skyline 4D cho trợ lý AI

Tệp này dành cho trợ lý AI (ChatGPT, Claude hoặc AI khác) và lập trình viên mới làm tiếp dự án.
Phần 1 là quy tắc làm việc, phần 2 mô tả kho công trình, phần 3 là việc đang dở.

- Kho mã: https://github.com/NhungTran268/tien-do-4d (nhánh `main`)
- Web: https://skyline4d.netlify.app
- Bảng theo dõi tiến trình (Google Sheets của chủ dự án): https://docs.google.com/spreadsheets/d/1dcevKF4aKkGHSragRnzY6aXSQwiy8-cF9R1-pv_Z46s/edit
- Cập nhật lần cuối: v0.16 đợt 1 đa ngôn ngữ (nhánh `da-ngon-ngu`, PR #5, chưa lên web chính). Web chính: v0.15. 01/12/2026

## Phải đọc trước khi làm

Đọc đủ theo thứ tự, không bỏ tệp nào:

1. `README.md`: các ứng dụng, cách chạy, cách đưa lên web, cấu trúc mã.
2. `docs/BAN-GIAO-AI.md` (tệp này): quy tắc và kho công trình.
3. `docs/SO-DU-AN.md`: sổ dự án tóm tắt (thay bảng tính Google từ 02/12/2026). Cập nhật cùng lúc với sổ yêu cầu.
4. `docs/YEU-CAU.md`: mọi yêu cầu của chủ dự án, trạng thái, thứ tự đã chốt, việc đang chờ.
4. `src/project.js`: mã của kho công trình. Đối chiếu với phần 2 bên dưới; nếu mã và tài liệu lệch nhau thì mã đúng, và phải sửa lại tài liệu.
5. `src/projectBar.js`: cách ba ứng dụng chọn công trình và tự cập nhật giữa các tab.
6. `docs/AI-PHOI-CANH.md`: AI vẽ phối cảnh (hàm Netlify, biến môi trường, chi phí).
7. `package.json` và `netlify.toml`: phiên bản, lệnh kiểm thử, lệnh build mà Netlify chạy.

Đọc xong, tóm tắt trong 5 dòng những gì đã hiểu và việc định làm tiếp, rồi đợi chủ dự án xác nhận.

---

## Phần 1. Quy tắc làm việc

### Chủ dự án

- Người Việt, không phải lập trình viên. Luôn trả lời bằng tiếng Việt, ngắn, dễ hiểu, tránh thuật ngữ khi không cần.
- Thường gửi ảnh chụp màn hình kèm một câu ngắn. Đọc kỹ ảnh rồi mới làm.
- Quy tắc của chủ dự án: "trong lúc làm cứ lưu lại rồi hỏi lại trước khi chốt, để không sót tin nhắn". Cụ thể:
  1. Ghi mọi yêu cầu mới vào `docs/YEU-CAU.md`, đánh số tiếp, có trạng thái (✅ xong, 🔄 đang làm, ⏳ chờ chủ dự án, 💡 đề xuất).
  2. Việc lớn: tóm tắt phạm vi bằng danh sách ngắn, đợi chủ dự án trả lời "xác nhận" rồi mới làm.
  3. Làm xong: báo kết quả trong vài dòng, rồi hỏi bước tiếp theo.
- Luôn phản biện thẳng thắn: số liệu đáng ngờ, chỗ chưa ổn, rủi ro mất dữ liệu.
- Sau mỗi phiên làm việc, cập nhật `docs/YEU-CAU.md`, phần 3 của tệp này và nhắc chủ dự án cập nhật bảng Google Sheets (hoặc tự cập nhật nếu có quyền).

### Nhập PDF bản vẽ (từ v0.21)

- `src/pdfPlan.js` dùng pdf.js (`pdfjs-dist`, tải khi cần). `pageSegments` đọc danh sách lệnh vẽ của trang, theo dõi ma trận biến đổi (save/restore/transform/form XObject), lấy từng nét thẳng kèm bề dày nét và loại (viền `s`, tô `f`, cong `c`).
- `readPdfPage(doc, trang, tỉ lệ)`: toạ độ hiển thị (đã tính /Rotate) đổi sang mét: 1 pt = 25,4/72 mm × tỉ lệ. Gốc ở góc trên trái tờ giấy. Ít hơn 20 nét thì coi là PDF scan, đặt ảnh trang (`renderPage`) làm nền.
- `pdfWalls`: chọn mặt tường = nét viền đậm nhất chiếm ≥ 15% tổng chiều dài nét (và đậm hơn nét mảnh nhất ≥ 1,3 lần) + cạnh mảng tô; ghép bằng `wallsFromFaces` trong `src/dxf.js` (dùng chung với DXF).
- Kiểm thử: `tests/pdf.test.js` với `tests/fixtures/mat-bang-1-100.pdf` (tạo bằng `tools/fixtures/make_pdf.py`).

### Đa ngôn ngữ (từ v0.16)

- Giao diện có 2 thứ tiếng: vi (gốc, mặc định) và en (chốt 01/12/2026). Bản dịch ko, ja, zh-CN, fr đã làm xong nhưng cất ở `tools/i18n/de-sau/` (chưa bật; cách bật xem README trong đó). Mã ở `src/i18n.js`, được `import` đầu tiên ở mọi trang.
- Mã nguồn và HTML **vẫn viết tiếng Việt**. `src/i18n.js` tự dịch mọi chữ hiện trên trang (kể cả thông báo, ô gợi ý, tiêu đề) bằng từ điển `src/i18n/<mã>.json`, khoá là câu tiếng Việt. Con số và đoạn trong “…” được thay bằng `{}` khi tra; câu có " · " được dịch từng đoạn; `@prefix` cho tiền tố như "Đơn giá ".
- Không dịch: phần tử có `data-no-i18n` (bản in dự toán), giá trị ô nhập (chữ người dùng gõ). Ô có giá trị mặc định cần dịch thì thêm `data-i18n-value`. Chữ vẽ lên canvas 3D dùng `t()`.
- Bản in PDF và file Excel dự toán giữ tiếng Việt (đã thống nhất với chủ dự án).
- **Khi thêm chữ mới trên giao diện:** thêm câu tiếng Việt vào **cuối** `tools/i18n/keys.json` (không đổi thứ tự, vì các tệp dịch tham chiếu theo số thứ tự), thêm dòng `số<TAB>bản dịch` vào từng `tools/i18n/<mã>.txt`, rồi chạy `python3 tools/i18n/build.py`. Câu ngoài danh sách viết dạng `@câu tiếng Việt<TAB>bản dịch`. `tests/i18n.test.js` báo lỗi nếu một ngôn ngữ dịch dưới 90% hoặc làm mất chỗ `{}`.
- Muốn tìm chữ chưa dịch: mở trang với `?lang=en` (hoặc mã khác) và tìm chữ tiếng Việt còn sót. `tools/i18n/crawl_prelude.py` là đoạn Playwright ghi lại mọi chữ hiện trên trang khi chạy thử.

### Sửa mã

- Không dùng `Math.max(...mảng)`, `Math.min(...mảng)` hay `push(...mảng)` với mảng có thể lớn (bản vẽ DXF có hàng trăm nghìn nét): lỗi "Maximum call stack". Dùng `arrMax`/`arrMin` trong `src/util.js` hoặc vòng lặp.
- Mọi thông báo cho người dùng viết tiếng Việt dễ hiểu, không hiện lỗi kỹ thuật thô. Ô chọn file dùng `vnFileInputs()` trong `src/util.js` để không hiện chữ tiếng Anh của trình duyệt.
- Dữ liệu công trình chỉ đọc và ghi qua các hàm của `src/project.js` (xem phần 2). Không tạo khoá `localStorage` mới cho từng ứng dụng.
- Trước khi push:
  - `npm test` qua hết (Netlify chạy lệnh này, hỏng thì không đăng).
  - `npm run build` không lỗi.
  - Mở thử cả ba ứng dụng (`/mat-bang/`, `/tien-do-4d/`, `/du-toan/`) và trang chủ, console không có lỗi.
  - Thử chuyển qua lại giữa ba ứng dụng bằng thanh công trình.
- Commit message viết tiếng Việt, mở đầu bằng số phiên bản (`v0.13: ...`); tăng `version` trong `package.json`.
- Việc lớn làm trên nhánh riêng và mở PR để Netlify tạo bản thử (Deploy Preview). Chỉ gộp vào `main` (đưa lên web chính) khi chủ dự án đồng ý.
- **Lưu ý Netlify (01/12/2026):** commit chỉ sửa tài liệu thường bị Netlify bỏ qua (Skipped), không sao. Bản gộp có đổi mã (v0.17, v0.18) Netlify tự dựng bình thường. Nếu bản gộp có mã mà web chính không đổi sau vài phút, nhờ chủ dự án vào Netlify → Deploys → **Trigger deploy → Deploy project**.
- Thêm kiểm thử vào `tests/` cho phần logic mới (tính toán, đọc file, định dạng dữ liệu).

---

## Phần 2. Kho công trình

Cả ba ứng dụng dùng chung một **công trình**. Mỗi công trình chứa kết cấu cho Tiến độ 4D, mặt bằng vẽ tay cho Dựng mặt bằng, và Dự toán tính từ cả hai. Chưa có máy chủ: mọi thứ nằm trong `localStorage` của trình duyệt, dưới hai khoá:

| Khoá | Kiểu | Nội dung |
|---|---|---|
| `skyline.projects.v2` | Chuỗi JSON của một object | Toàn bộ công trình, khoá theo mã công trình |
| `skyline.current` | Chuỗi | Mã công trình đang mở (rỗng nếu chưa chọn) |

Mã ở `src/project.js`. Tên khoá được export là `STORE_KEY`.

### 2.1. `skyline.projects.v2`

```js
{
  "p<thời gian base36><4 ký tự ngẫu nhiên>": Công trình,
  ...
}
```

**Công trình**

| Trường | Kiểu | Ý nghĩa | Ai ghi |
|---|---|---|---|
| `id` | chuỗi | Mã công trình, trùng với khoá. Không đổi | `createProject` |
| `name` | chuỗi ≤ 80 ký tự | Tên công trình | Tiến độ 4D, Mặt bằng |
| `params` | object | Kết cấu và tiến độ (bảng dưới) | Tiến độ 4D, Mặt bằng |
| `plan` | object hoặc `null` | Mặt bằng vẽ tay (bảng dưới). `null` hoặc thiếu nếu chưa vẽ | Mặt bằng |
| `createdAt` | chuỗi ISO | Lúc tạo | `createProject` |
| `savedAt` | chuỗi ISO | Lần ghi cuối. Mọi `updateProject` đều đặt lại trường này | `updateProject` |
| `versions` | mảng | Các bản lưu, tối đa 20, cũ trước mới sau | `addVersion` |
| `thumb` | chuỗi | Ảnh thu nhỏ JPEG 400 × 250 dạng data URL, hoặc `''` | Tiến độ 4D; Mặt bằng nếu chưa có |
| `qto` | object hoặc thiếu | Cài đặt Dự toán của công trình: `prices` (đơn giá theo mã), `assume` (giả thiết tiết diện, thép), `contingency`, `vat` (%), `extra` (hạng mục tự nhập `{ group, name, unit, qty, price }`), `info` (`owner`, `location`, `maker`, `author`, `date`, `note`) | Dự toán |
| `stats` | object hoặc `null` | Số liệu hiện trên thẻ công trình: `end` (số ngày), `finish`, `floors`, `base`, `W`, `D` (m), `area` (m²/tầng) | Tiến độ 4D, Mặt bằng |

**`params`** (luôn đi qua `normalizeParams` trong `src/layout.js` trước khi dùng)

| Trường | Ý nghĩa |
|---|---|
| `sx`, `sy` | Mảng nhịp trục theo X và Y (m), mỗi nhịp 1,5–15 m, tối đa 16 × 12 nhịp |
| `bx`, `by` | Số nhịp, suy ra từ `sx`, `sy` |
| `mask` | Mảng chuỗi `'0'`/`'1'`, mỗi chuỗi một hàng nhịp Y, mỗi ký tự một ô: `'1'` là có sàn |
| `floors`, `base` | Số tầng nổi (1–30), số tầng hầm (0–2) |
| `fh`, `bh` | Cao tầng nổi, cao tầng hầm (m) |
| `cyc` | Chu kỳ một tầng (ngày) |
| `limit` | Giới hạn nhân lực mỗi ngày |
| `start` | Ngày khởi công `YYYY-MM-DD` |
| `core` | Ô lõi thang `[i, j]` hoặc `null` (tự chọn) |
| `equip` | `{ tc1, tc2, hoist }`: cẩu tháp `{x, z, r}`, vận thăng `{x, z}`, hoặc `null` (tự đặt) |
| `arch` | Tường/cửa từ bản vẽ DXF hoặc từ mặt bằng: `{ wallLen, doors, windows, layers, file, walls: [[x1, z1, x2, z2], ...] }`, tối đa 4000 đoạn; hoặc `null` |

Toạ độ trong `params` (thiết bị, `arch.walls`) tính bằng mét, **gốc ở tâm** công trình.

**`plan`** (định dạng `skyline4d-matbang`, kiểm tra bằng `sanitize` trong `src/floorplan/model.js`)

| Trường | Ý nghĩa |
|---|---|
| `format`, `version` | `'skyline4d-matbang'`, `1` |
| `name`, `floors`, `wallH`, `wallT` | Tên, số tầng (1–10), cao tường (m), dày tường mặc định (m) |
| `walls` | `[{ id, x1, z1, x2, z2, t }]`, tối đa 2000 |
| `openings` | `[{ id, wall, type: 'door' \| 'window', u, w, h, sill }]`: `u` là khoảng cách từ đầu tường (m) |
| `cols` | `[{ id, x, z, s }]`: `s` là cạnh cột (m) |
| `labels` | `[{ id, x, z, text }]`: tên phòng |
| `furn` | `[{ id, type, x, z, w, d, rot }]`: nội thất (từ v0.15). `type` là khoá trong `FURN` (`src/floorplan/furniture.js`), `x, z` là tâm, `rot` 0/90/180/270 |
| `levels` | Có thể thiếu. `{ "2": { walls, openings, cols, labels, furn }, ... }`: tầng vẽ riêng. Các trường gốc ở trên là **tầng 1** |

**Tầng** (từ v0.12): tầng n không có trong `levels` thì giống tầng ngay dưới nó. Luôn đọc một tầng qua `levelOf(plan, n)` hoặc `levelPlan(plan, n)` trong `src/floorplan/model.js`, ghi qua `setLevel`, bỏ vẽ riêng qua `clearLevel`. Đừng đọc thẳng `plan.walls` khi cần tầng khác tầng 1. Trình vẽ chỉ giữ một bản sao của tầng đang xem; `src/floorplan/main.js` gộp lại vào mặt bằng đầy đủ sau mỗi thay đổi.

**Phòng**: không lưu, luôn tính lại từ tường bằng `findRooms(tầng)` (đồ thị phẳng từ tim tường, diện tích theo tim tường; tên lấy từ `labels` nằm trong phòng).

Toạ độ trong `plan` tính bằng mét, **gốc ở góc trên bên trái**, x sang phải, z xuống dưới (phía mặt tiền). Khác với `params`, đừng trộn hai hệ toạ độ.

**Bản lưu** (`versions[]`): `{ at, label, params, plan }`. Khôi phục một bản thì trả lại cả `params` lẫn `plan`; trước khi khôi phục, ứng dụng tự lưu một bản "trước khi khôi phục".

### 2.2. `skyline.current`

- Ghi bằng `setCurrent(id)` khi: mở công trình ở Tiến độ 4D, chọn trong hộp chọn công trình, bấm Mặt bằng/Dự toán trên thẻ công trình, đổi công trình ở Dự toán. Về danh sách công trình ở Tiến độ 4D thì đặt lại thành rỗng.
- Đọc bằng `getCurrent()`:
  - `/mat-bang/` mở thẳng công trình này; không có thì hiện hộp chọn.
  - `/tien-do-4d/#cong-trinh` mở thẳng công trình này; không có `#cong-trinh` thì hiện danh sách.
  - `/du-toan/` chọn sẵn công trình này trong ô Công trình.
- Mã có thể trỏ tới công trình đã xoá. Luôn kiểm tra `getById(getCurrent())` trước khi dùng.

### 2.3. Hàm trong `src/project.js`

| Hàm | Làm gì |
|---|---|
| `store()` | Đọc cả kho. Lần đầu (chưa có khoá v2) tự chuyển dữ liệu cũ sang |
| `listAll()` | Mảng công trình, mới sửa nhất đứng trước |
| `getById(id)` | Một công trình hoặc `null` |
| `createProject(name, params, extra)` | Tạo mới, trả về `id`. `extra` thêm trường, ví dụ `{ plan }` |
| `updateProject(id, patch)` | Gộp `patch` vào công trình, đặt `savedAt`. Trả `false` nếu bộ nhớ đầy |
| `addVersion(id, label)` | Lưu bản hiện tại (`params` + `plan`) vào `versions` |
| `removeProject(id)`, `duplicateProject(id)` | Xoá; nhân bản (giữ `plan`, `thumb`) |
| `setCurrent(id)`, `getCurrent()` | Ghi, đọc `skyline.current` |
| `makeProject(name, params, plan)`, `downloadProject(p)` | Tạo và tải file `.skyline4d.json` |
| `parseProject(text)` | Đọc file `.skyline4d.json`, kiểm tra giới hạn, trả `{ name, params, plan }` |

### 2.4. Ai ghi gì, và tự cập nhật giữa các tab

- **Tiến độ 4D** (`src/main.js`): mỗi thay đổi tự lưu sau 700 ms. Ghi `name`, `params`, `stats`; `thumb` khi bấm Lưu bản hay rời công trình.
- **Dựng mặt bằng** (`src/floorplan/main.js`): mỗi thay đổi tự lưu sau 800 ms. Ghi `name`, `plan`, `stats`, và cập nhật `params` từ mặt bằng:
  - Chuyển mặt bằng thành lưới bằng `dxfToPlan(planToDxf(plan))`, rồi ghi `sx`, `sy`, `mask`, `arch`, `floors`, `fh = wallH + 0,2`.
  - Lưới đổi thì đặt lại `core`, `equip` về `null`.
  - Chưa đủ cột hay tường thì chỉ ghi `floors` và `fh`.
- **Dự toán** (`src/qto/main.js`): đọc `params`, `plan`; chỉ ghi trường `qto` (và `skyline.current`). Tiến độ 4D và Mặt bằng bỏ qua lần lưu chỉ đổi `qto`, không dựng lại.
  - Kết cấu tính từ `params` (`structQty`).
  - Xây, trát, cửa: nếu có `plan` thì tính từ `plan` (`archQty`) và bỏ `params.arch` để không tính hai lần; nếu không có `plan` thì lấy `params.arch`.
- **Tự cập nhật:** `watchProject` trong `src/projectBar.js` nghe sự kiện `storage` của khoá `skyline.projects.v2`. Sự kiện này chỉ báo cho các tab khác. Khi `savedAt` của công trình đang mở khác với lần mình ghi gần nhất, ứng dụng tải lại. Riêng Tiến độ 4D và Mặt bằng bỏ qua nếu tab đó đang có thay đổi chưa lưu.
- **Ghi chồng:** `updateProject` đọc lại kho rồi chỉ gộp các trường trong `patch`, nên Tiến độ 4D ghi `params` không xoá `plan` của Mặt bằng. Tuy vậy `params` là trường chung: tab nào ghi sau thì thắng.

### 2.5. Giới hạn và rủi ro

- `localStorage` thường được khoảng 5 MB cho một trang. Nặng nhất là `thumb` (khoảng 20–40 KB mỗi công trình) và `versions`. Khi ghi lỗi vì đầy, `write2` cắt mỗi công trình còn 3 bản lưu rồi thử lại; vẫn lỗi thì `updateProject` trả `false` và ứng dụng báo "Bộ nhớ trình duyệt đầy, hãy Xuất file".
- Dữ liệu chỉ ở trên một trình duyệt của một máy. Xoá dữ liệu trình duyệt là mất. Cách sao lưu duy nhất hiện nay là Xuất file.
- Khi đổi cấu trúc dữ liệu theo cách không tương thích: tạo khoá mới (ví dụ `skyline.projects.v3`), viết hàm tự chuyển dữ liệu từ khoá cũ giống `store()`, giữ khoá cũ để quay lại được, thêm kiểm thử.
- Khi có máy chủ: thay phần thân của các hàm trong `src/project.js` bằng gọi API, giữ nguyên tên hàm và cấu trúc công trình để ba ứng dụng không phải sửa.

### 2.6. Các khoá khác

| Khoá | Trạng thái | Ghi chú |
|---|---|---|
| `skyline.qto.settings` | Đang dùng | Đơn giá, dự phòng, VAT **mặc định** cho công trình chưa có `qto` (nút "Lưu đơn giá này làm mặc định"). Giả thiết tiết diện không lấy từ đây mà theo loại công trình (`defaultAssume`) |
| `td4d.projects`, `td4d.last` | Cũ, chỉ đọc | Kho trước v0.9 (khoá theo tên). `store()` chuyển sang v2 một lần, không xoá |
| `skyline.matbang` | Cũ, chỉ đọc | Mặt bằng lưu riêng trước v0.11. Chuyển thành công trình một lần |
| `skyline.matbang.migrated` | Đang dùng | Cờ `'1'` đánh dấu đã chuyển `skyline.matbang` |
| `skyline.handoff`, `skyline.qto.handoff`, `skyline.matbang.last` | Đã bỏ (v0.11.1) | Không còn ghi hay đọc. Có thể còn sót trong trình duyệt cũ, vô hại |

---

## Phần 3. Đang làm tới đâu

Nguồn chính là `docs/YEU-CAU.md`; phần này chỉ tóm tắt.

**Thứ tự đã chốt**

1. ✅ Gộp một công trình dùng chung (v0.11). Xuất file và Khôi phục bản lưu giữ cả mặt bằng (v0.11.1).
2. ✅ Dựng mặt bằng (v0.12, đã lên web chính): DXF thành tường theo tim (ghép 2 nét mặt tường), gõ chiều dài mm, tự nhận phòng và diện tích, vẽ riêng từng tầng. Đã gộp vào `main`. Ghi chú chi tiết ở `docs/YEU-CAU.md`, mục "Ghi chú mục 2".
3. ✅ Dự toán (v0.13, đã lên web chính): dòng tự nhập, đơn giá riêng từng công trình, thông tin công trình, In / Lưu PDF, dòng tiền theo tiến độ; sửa dự toán nhà phố quá cao. Ghi chú ở `docs/YEU-CAU.md`, mục "Ghi chú mục 3".
4. ✅ Thẻ trang chủ đã đổi thành "Nhà 3D và nội thất từ mặt bằng" (v0.17).
5. ✅ Quản trị (Admin).
6. 🔄 Floor Explorer (#27): GĐ1 xong (v0.14) trong `src/scene3d.js` (`floors`, `setExplorer`, `focusFloor`; vật thể có `userData.fl` = -b cho hầm b, 0..n-1 cho tầng 1..n, `deck` cho dầm/sàn trần) và `src/main.js` (bảng `#fx`). Chỉ đổi hiển thị, không ghi dữ liệu. GĐ2 xong (v0.17): chế độ **Tách tầng** (`fxLift` nâng mỗi tầng một khoảng, ẩn cẩu, vận thăng, mặt bằng công trường), đường kích thước đỏ cho tầng đang chọn (`fxDims`), thẻ thông tin + bảng cấu kiện tầng (`#fxInfo` trong `src/main.js`, số liệu từ `floorQty` trong `src/qto/quantities.js`, cùng giả định với Dự toán, có test `tests/floorqty.test.js`). GĐ3 xong (v0.18): chế độ **Mặt cắt** dùng `R.clippingPlanes` (`fxSection`, cắt ngang `axis:'z'` / dọc `axis:'x'`, `pos` 0..1), bật DoubleSide tạm cho vật liệu khi cắt rồi trả lại; vạch và nhãn cao độ từng tầng trên mặt cắt (`fxLevels`), tầng đang chọn tô đỏ; ẩn cẩu, vận thăng khi cắt.
7. 🔄 Nội thất 3D (#19, #31): mức 1 xong (v0.15) trong Dựng mặt bằng: `src/floorplan/furniture.js` (thư viện, gợi ý theo tên phòng), vẽ 2D trong `editor.js`, 3D trong `view3d.js` (`cutAbove`, `eyeView`), dự toán nhóm "Nội thất" (xe máy, ô tô không tính). Mức 2 xong (v0.19): khối có hình `cyl`, `cylx`, `sph`; mỗi món có `wood`/`fabric` (WOODS, FABRICS trong `furniture.js`, lưu qua `sanitizeFurn`); vân gỗ, vải, da, marble vẽ bằng canvas trong `view3d.js` (`texOf`, `furnMat`); phong cách áp cả tầng (`STYLES`); đồ theo concept nội thất nhà ông Phong (sofa góc, đảo bếp, bàn ăn đá…); (v0.22 đã gỡ ảnh concept: ảnh của khách không gắn cố định vào web). Bày đồ theo bộ (v0.22): `src/floorplan/arrange.js` (`arrangeRoom` thử 4 tường làm tường chính và dò vị trí dọc tường, chấm điểm; bộ khách/bếp/ăn/ngủ/WC/thờ/làm việc/giặt/xe với khoảng cách sử dụng; tránh vùng cửa đi `openingZones`, đồ cao che cửa sổ bị trừ điểm), kiểm thử `tests/arrange.test.js`. Mức 3 (mô hình đồ thật GLB) chưa làm.

**Đang chờ chủ dự án**

- Chọn việc tiếp theo: Floor Explorer giai đoạn 1 hay Nội thất 3D.
- Chọn ngôn ngữ cho giao diện nhiều thứ tiếng (#29). Khi làm: gom mọi chữ giao diện vào tệp từ điển theo ngôn ngữ, tiếng Việt là mặc định.

- File DXF thật "Concept Nội thất Tầng 1 nhà ông Phong.dxf" (đang đọc ra sai lưới) và 2–3 file thật khác để làm bộ kiểm thử.
- Chọn khách hàng chính: nhà phố hay cao tầng.
- Kho GitHub để Public hay chuyển Private.
- Bật đăng nhập `/admin`: tạo GitHub OAuth App (callback `https://api.netlify.com/auth/done`), dán vào Netlify → Access control → OAuth. Hướng dẫn ở `/quan-tri/`.
- Chọn hướng Nội thất 3D.

---

## Câu lệnh mẫu để bắt đầu cuộc trò chuyện mới

> Bạn là lập trình viên chính của Skyline 4D, bộ công cụ web cho ngành xây dựng Việt Nam. Kho mã: https://github.com/NhungTran268/tien-do-4d. Hãy đọc theo thứ tự `README.md`, `docs/BAN-GIAO-AI.md`, `docs/YEU-CAU.md` và các tệp mà `docs/BAN-GIAO-AI.md` yêu cầu, làm đúng quy tắc trong đó. Trả lời tôi bằng tiếng Việt. Đọc xong, tóm tắt trong 5 dòng những gì bạn hiểu và việc định làm tiếp, rồi đợi tôi xác nhận.


### Góc máy, sáng/tối, buổi tối (v0.23)

- `src/floorplan/camera.js` `pickEye(room, furn, {hfov})`: thử góc phòng (cả góc lõm) và giữa tường, bỏ điểm vướng đồ hoặc tầm nhìn xuyên tường (`clear`), chấm điểm theo số đồ trong khung nhìn, khoảng lùi 2,5–5 m, thấy mặt trước món chính. Kiểm thử `tests/camera.test.js`. `birdView` trong `view3d.js`.
- `src/theme.js` + `src/theme.css`: nút ☾/☀ (gắn cạnh ô ngôn ngữ qua `i18n.js`), lưu `localStorage` khoá `skyline.theme`, đặt `data-theme` trên `<html>`. Tối chỉ áp `@media screen` (bản in luôn trắng). Trang mới phải kiểm tra màu cứng `#fff`/`#444` và thêm ghi đè vào `theme.css`.
- 3D Dựng mặt bằng: ô **Buổi tối** (`setNight`) tắt nắng, bật PointLight tại đèn chùm, đèn cây, tab đầu giường, bàn thờ (tối đa 12). `setDark` đổi nền 3D theo giao diện.
- AI vẽ phối cảnh tạm tắt: `AI_ON = false` trong `src/floorplan/main.js` (ẩn nút, giữ code).
- Tín dụng Netlify có hạn: gộp nhiều việc vào một PR, cập nhật `docs/SO-DU-AN.md` và `docs/YEU-CAU.md` ngay trong PR đó, không đẩy riêng commit tài liệu lên main.
