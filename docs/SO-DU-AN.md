# Skyline 4D – Sổ dự án và bàn giao

Sổ này thay cho bảng tính Google “Skyline 4D – Sổ dự án và bàn giao” từ 02/12/2026 (Google Drive của chủ dự án hết dung lượng nên bảng tính không ghi được nữa; bảng tính cũ giữ làm bản lưu đến dòng 34).
Cập nhật sau mỗi lần làm, cùng lúc với `docs/YEU-CAU.md`. Sổ yêu cầu chi tiết từng câu nằm ở `docs/YEU-CAU.md`; sổ này là bản tóm tắt để chủ dự án và AI khác đọc nhanh.

## Tổng quan

| Hạng mục | Thông tin |
|---|---|
| Tên dự án | Skyline 4D – bộ công cụ web cho ngành xây dựng |
| Trang web | https://skyline4d.netlify.app |
| Kho mã GitHub | https://github.com/NhungTran268/tien-do-4d (nhánh main) |
| Phiên bản hiện tại | v0.22 đã lên web chính 01/12/2026 22:02 (commit 9535f3d) |
| Cập nhật lần cuối | 02/12/2026 10:55 |
| Ứng dụng đã có | Tiến độ 4D (/tien-do-4d/), Dựng mặt bằng & 3D (/mat-bang/), Dự toán (/du-toan/), Quản trị (/quan-tri/ và /admin) |
| Công nghệ | Vite, JavaScript, Three.js 0.170, ExcelJS, pdf.js, Decap CMS, hàm Netlify (AI), kiểm thử node --test |
| Đưa lên web | Gộp PR vào main → Netlify tự chạy kiểm thử rồi đăng (commit chỉ sửa tài liệu có thể bị Skipped, không sao) |
| Lưu dữ liệu | Trong trình duyệt (localStorage), chưa có máy chủ. Muốn chuyển máy thì dùng Xuất file |
| Ngôn ngữ giao diện | Tiếng Việt (mặc định) và English. Bản dịch ko/ja/zh-CN/fr để dành ở tools/i18n/de-sau |
| AI vẽ phối cảnh | Google Gemini qua hàm Netlify /api/phoi-canh. Cần biến GEMINI_API_KEY trên Netlify (chủ dự án đang cài). Xem docs/AI-PHOI-CANH.md |
| Câu lệnh cho AI khác | Mục “Câu lệnh cho ChatGPT” cuối sổ này, hoặc docs/BAN-GIAO-AI.md |
| Yêu cầu đã xong | 35 / 40 |
| PR đang mở | Không có |

## Tiến trình

| # | Yêu cầu | Trạng thái | Kết quả / ghi chú |
|---|---|---|---|
| 1 | Nghiên cứu phần mềm tiến độ CPM + mô phỏng 4D BIM như ảnh mẫu | Xong | |
| 2 | Tự làm phần mềm như vậy | Xong | Ứng dụng Tiến độ 4D |
| 3 | Mô hình chi tiết giống ảnh mẫu (lưới leo, cẩu, giàn giáo, nhà chữ U…) | Xong | |
| 4 | Vẽ mặt bằng: chọn ô, nhịp không đều, kéo thả cẩu và vận thăng | Xong | v0.2 |
| 5 | Tải thiết kế / mặt bằng lên, dạng file nào | Xong | DXF tự dựng lưới, cột, tường; ảnh dùng để đồ; PDF từ v0.21 |
| 6 | Lưu dự án, đưa lên web bằng GitHub + Netlify | Xong | skyline4d.netlify.app |
| 7 | Đặt tên dự án, tên đồng thời là logo | Xong | Skyline 4D |
| 8 | Trang 1 giới thiệu, trang 2 ứng dụng | Xong | v0.4 |
| 9 | Nhiều sản phẩm: Đối tượng 3D, Dựng AutoCAD mặt bằng, Phối cảnh nội thất… | Đang làm | Đã có Tiến độ 4D, Dựng mặt bằng & 3D, Nhà 3D và nội thất, Dự toán, AI phối cảnh. Chưa có Chọn cẩu, Tổng mặt bằng, Nhật ký |
| 10 | Bóc khối lượng & dự toán | Xong | v0.6 |
| 11 | Sửa lỗi Maximum call stack; mọi phần chạy đều phải sửa lỗi | Xong | Có bài chạy thử tự động qua tất cả trang |
| 12 | Dự toán tự cập nhật theo công trình | Xong | v0.11 |
| 13 | Mọi nơi tải ảnh/bản vẽ lên đều cập nhật cả 4D | Xong | Nét DXF và ảnh hiện trên nền 3D |
| 14 | Quay video quá trình dựng, xuất video | Xong | MP4/WebM (v0.7) |
| 15 | Phản biện dự án | Xong | Từ 01/12 mỗi đề xuất có mục Phản biện |
| 16 | Nhập ảnh phải hiện rõ, kết hợp bóc tách | Xong | |
| 17 | Tải bản vẽ xong thì 4D cập nhật đúng (số tầng…) | Xong | |
| 18 | 4D chưa giống bản vẽ thật nhà ông Phong | Chờ chủ dự án | Cần file DXF nhà ông Phong |
| 19 | Nội thất: bấm vào xem bên trong | Xong | v0.15 mức 1, v0.19 mức 2, v0.22 bày theo bộ |
| 20 | Danh sách công trình, các bản lưu | Xong | v0.9 |
| 21 | Lưu lại và hỏi lại trước khi chốt | Xong | docs/YEU-CAU.md |
| 22 | Đánh giá Dựng mặt bằng, Đối tượng 3D, Dự toán | Xong | |
| 23 | Admin như WordPress | Xong | v0.10. Chờ bật đăng nhập GitHub OAuth |
| 24 | Bảng tính lưu dự án + câu lệnh cho ChatGPT | Xong | Chuyển sang sổ này 02/12 |
| 25 | Bộ tài liệu bàn giao | Xong | v0.11.1 |
| 26 | Mục 2 Dựng mặt bằng (DXF thành tường, kích thước, phòng, từng tầng) | Xong | v0.12 |
| 27 | Floor Explorer: xem chi tiết từng tầng | Xong | v0.14 GĐ1, v0.17 GĐ2 (tách tầng, kích thước, bảng cấu kiện), v0.18 GĐ3 (mặt cắt) |
| 28 | Nút xem mật khẩu, giao diện tiếng Anh ở bản thử | Xong | |
| 29 | Giao diện nhiều thứ tiếng | Xong | v0.16: Tiếng Việt + English |
| 30 | Mục 3 Dự toán | Xong | v0.13 |
| 31 | Floor Explorer GĐ1 và Nội thất 3D | Xong | v0.14 + v0.15 |
| 32 | Tự chọn phần hợp lý để làm tiếp | Xong | v0.17, web chính 17:57 01/12 |
| 33 | Cứ tiếp tục | Xong | v0.18 mặt cắt tầng, web chính 18:15 01/12 |
| 34 | Nội thất mức 2 theo concept nhà ông Phong | Xong | v0.19, web chính 20:14 01/12. Ảnh concept đã gỡ ở v0.22 |
| 35 | AI tạo phối cảnh nội thất như các ứng dụng đang dùng | Xong phần web, chờ cài khoá | v0.20, web chính 21:32 01/12. Chủ dự án đang cài GEMINI_API_KEY |
| 36 | Ngoài DXF thì thêm định dạng gì | Xong PDF | v0.21, web chính 21:49 01/12. Còn IFC, xuất PDF A3 |
| 37 | Ảnh concept chỉ là ví dụ; 3D tự bày đồ đẹp; phản biện trước khi làm | Xong | v0.22, web chính 22:02 01/12. Còn lỗi góc Đứng trong phòng |
| 38 | Render đẹp như app tham khảo; AI tự thiết kế; sáng/tối; khách nạp token | Đã đề xuất | Lộ trình v0.23–v0.26 |
| 39 | Tham khảo app AICuongCoVua (24 ảnh) | Đã phân tích | Học cách làm dữ liệu → AI → ảnh; không chép giao diện |
| 40 | Tài khoản: mật khẩu, quên mật khẩu như web bình thường | Chờ xác nhận | Đề xuất Netlify Identity; chờ chọn: chỉ người được mời hay mở đăng ký |

## Việc tiếp theo

| STT | Việc | Ai làm | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | Cài khoá Gemini: GEMINI_API_KEY đủ 3 ô trên Netlify, rồi Trigger deploy | Chủ dự án | Đang làm | Khoá cũ đã lộ trong ảnh, phải xoá và tạo khoá mới |
| 2 | Giải phóng dung lượng Google Drive (nếu muốn dùng lại bảng tính) | Chủ dự án | Chờ | Không bắt buộc, sổ dự án đã chuyển sang đây |
| 3 | Chọn chế độ đăng ký tài khoản (chỉ mời / mở) | Chủ dự án | Chờ | Mục 40 |
| 4 | Tài khoản và quên mật khẩu (Netlify Identity) | AI | Chờ xác nhận | |
| 5 | Sửa góc Đứng trong phòng, thêm Góc chim bay | AI | Chưa làm | Ảnh hưởng trực tiếp chất lượng ảnh AI |
| 6 | Xưởng render AI: so sánh trước/sau, lịch sử, khoá phong cách, ảnh 2K/4K | AI | Chưa làm | v0.23 |
| 7 | Render từ mặt bằng ra ảnh chim bay; phối cảnh mặt cắt, mặt tiền | AI | Chưa làm | v0.24 |
| 8 | Giao diện sáng/tối, 3D ngày/đêm | AI | Chưa làm | v0.25 |
| 9 | Ví điểm, nạp tiền cho khách | AI + Chủ dự án | Chưa làm | v0.26; cần quyết hình thức thu tiền |
| 10 | IFC, xuất PDF A3 | AI | Chưa làm | |
| 11 | Gửi file DXF nhà ông Phong và 2–3 file DXF/PDF thật khác | Chủ dự án | Chờ | Để kiểm thử nhập bản vẽ thật |
| 12 | Chọn khách hàng chính: nhà phố hay cao tầng | Chủ dự án | Chờ | |
| 13 | Kho GitHub để Public hay chuyển Private | Chủ dự án | Chờ | |
| 14 | Bật đăng nhập /admin (GitHub OAuth App) | Chủ dự án | Chờ | Hướng dẫn ở /quan-tri/ |

## Phiên bản

| Phiên bản | Thời gian | Commit | Nội dung |
|---|---|---|---|
| v0.1 | 30/11/2026 16:37 | a2287f4 | Tiến độ 4D: CPM, Gantt, mô hình 3D biện pháp thi công, lưu/mở dự án |
| v0.2 | 30/11/2026 17:08 | 68ae36a | Trình vẽ mặt bằng: nhịp không đều, ô sàn, lõi thang, kéo thả cẩu, vận thăng, ảnh nền |
| — | 30/11/2026 17:18 | 475e6b0 | Đổi tên thương hiệu thành Skyline 4D |
| v0.3 | 30/11/2026 17:28 | 0647fe6 | Nhập bản vẽ DXF |
| v0.4 | 30/11/2026 17:38 | 3a4612e | Trang giới thiệu, ứng dụng sang trang riêng |
| v0.5 | 30/11/2026 17:53 | 383a8f1 | Trang chủ nhiều sản phẩm; Dựng mặt bằng & 3D |
| v0.6 | 30/11/2026 18:28 | 479a25b | Bóc khối lượng & dự toán, xuất Excel |
| v0.7 | 30/11/2026 18:53 | 2dba7a2 | Quay video 4D; bản vẽ nền 2D và 3D |
| v0.8 | 30/11/2026 19:05 | a22398b | 4D dựng tường thật từ bản vẽ; chế độ nhà phố |
| v0.9 | 30/11/2026 19:11 | 3ec7f72 | Công trình của tôi, tự lưu, bản lưu |
| v0.10 | 30/11/2026 19:22 | 47c4b11 | Quản trị /quan-tri/ và /admin |
| v0.11 | 30/11/2026 19:36 | 0d14aec | Một Công trình dùng chung cho các ứng dụng |
| v0.11.1 | 30/11/2026 21:08 | 0678045 | Tài liệu bàn giao |
| v0.12 | 01/12/2026 15:40 | a44eb62 | Hoàn thành Dựng mặt bằng (tường theo tim, phòng, từng tầng) |
| v0.13 | 01/12/2026 16:30 | 1e14e6b | Dự toán: đơn giá riêng, hạng mục tự nhập, In/PDF, dòng tiền |
| v0.14 | 01/12/2026 | (PR #3) | Xem từng tầng GĐ1 |
| v0.15 | 01/12/2026 16:10 | e39f65b | Nội thất 3D mức 1 (gồm v0.14) |
| v0.16 | 01/12/2026 16:56 | 539840c | Giao diện Tiếng Việt + English |
| v0.17 | 01/12/2026 17:57 | 49daba0 | Xem từng tầng GĐ2 + thẻ Nhà 3D và nội thất |
| v0.18 | 01/12/2026 18:15 | 54a793f | Mặt cắt tầng (GĐ3) |
| v0.19 | 01/12/2026 20:13 | b021d99 | Nội thất mức 2: màu gỗ/vải, vân vật liệu, phong cách, 14 món mới |
| v0.20 | 01/12/2026 21:32 | 71cd8b0 | AI vẽ phối cảnh nội thất (Gemini, hàm Netlify) |
| v0.21 | 01/12/2026 21:48 | bac069b | Nhập PDF bản vẽ |
| v0.22 | 01/12/2026 22:02 | 9535f3d | Bày nội thất theo bộ, nhà mẫu có sẵn đồ, gỡ ảnh concept |

## Câu lệnh cho ChatGPT

Chép nguyên khối dưới đây, dán vào đầu cuộc trò chuyện mới với ChatGPT hoặc AI khác:

```
Bạn là lập trình viên chính của Skyline 4D, bộ công cụ web cho ngành xây dựng Việt Nam. Trước đây dự án do Claude (Anthropic) làm, giờ bạn làm tiếp.
Kho mã: https://github.com/NhungTran268/tien-do-4d (nhánh main) · Web: https://skyline4d.netlify.app

Hãy đọc theo thứ tự:
1. README.md: hướng dẫn tổng thể.
2. docs/SO-DU-AN.md: sổ dự án (tổng quan, tiến trình, việc tiếp theo, phiên bản).
3. docs/BAN-GIAO-AI.md: quy tắc làm việc và mô tả kho công trình (localStorage, khoá skyline.projects.v2 và skyline.current).
4. docs/YEU-CAU.md: sổ yêu cầu chi tiết và lịch sử.
5. Các tệp khác mà docs/BAN-GIAO-AI.md yêu cầu phải đọc.

Làm đúng quy tắc trong docs/BAN-GIAO-AI.md, đặc biệt:
- Trả lời tôi bằng tiếng Việt, ngắn gọn, dễ hiểu. Tôi không phải lập trình viên.
- Ghi mọi yêu cầu mới vào docs/YEU-CAU.md và cập nhật docs/SO-DU-AN.md. Việc lớn thì tóm tắt phạm vi, phản biện, rồi đợi tôi trả lời "xác nhận" mới làm.
- Dữ liệu công trình chỉ đọc và ghi qua src/project.js.
- Trước khi push: npm test và npm run build phải qua, mở thử các ứng dụng.

Đọc xong, tóm tắt trong 5 dòng những gì bạn hiểu và việc bạn định làm tiếp, rồi đợi tôi xác nhận.
```

## Chi tiết Floor Explorer

Đặc tả ChatGPT viết 01/12/2026 nằm ở tab “Chi tiết Floor Explorer” của bảng tính cũ. Cả 3 giai đoạn đã làm (v0.14, v0.17, v0.18); những phần chưa làm theo đặc tả: đổi đơn vị m/mm, chuỗi kích thước từng nhịp trục, bảng thông tin khi bấm từng cấu kiện, toggle riêng từng loại cấu kiện.
