# Sổ yêu cầu Skyline 4D

Ghi lại mọi yêu cầu của chủ dự án theo thời gian, để không sót tin nhắn. Mỗi lần làm xong, đối chiếu sổ này và hỏi lại trước khi chốt.

Trạng thái: ✅ xong · 🔄 đang làm / làm một phần · ⏳ chờ chủ dự án · 💡 đề xuất, chưa chốt

## 30/11/2026

| # | Yêu cầu | Trạng thái | Ghi chú |
|---|---|---|---|
| 1 | Nghiên cứu phần mềm kiểu tiến độ CPM + mô phỏng 4D BIM như ảnh mẫu | ✅ | |
| 2 | Tự làm phần mềm như vậy | ✅ | Tiến độ 4D |
| 3 | Mô hình chi tiết giống ảnh mẫu (lưới leo, cẩu, giàn giáo, chữ U…) | ✅ | |
| 4 | Vẽ mặt bằng: chọn ô, nhịp không đều, kéo thả cẩu, vận thăng | ✅ | v0.2 |
| 5 | Tải thiết kế / mặt bằng lên, dạng file nào | ✅ | DXF tự dựng; ảnh để đồ |
| 6 | Lưu dự án, đưa lên web, GitHub + Netlify | ✅ | skyline4d.netlify.app |
| 7 | Đặt tên dự án, tên là logo | ✅ | Skyline 4D |
| 8 | Trang 1 giới thiệu, trang 2 ứng dụng | ✅ | |
| 9 | Nhiều sản phẩm: Đối tượng 3D, Dựng AutoCAD mặt bằng, Phối cảnh nội thất… | 🔄 | Đã có: Tiến độ 4D, Dựng mặt bằng & 3D, Dự toán. Chưa: Nội thất 3D, Phối cảnh AI, Chọn cẩu, Tổng mặt bằng, Nhật ký |
| 10 | Bóc khối lượng & dự toán | ✅ | v0.6 |
| 11 | Sửa lỗi "Maximum call stack size exceeded"; mọi phần chạy đều phải sửa lỗi | ✅ | Có bài chạy thử tự động qua tất cả trang |
| 12 | Dự toán tự cập nhật theo công trình | ✅ | v0.11: tự tính lại khi công trình đổi, kể cả ở tab khác |
| 13 | Mọi nơi tải ảnh/bản vẽ lên đều cập nhật cả 4D | ✅ | Nét DXF và ảnh hiện trên nền 3D |
| 14 | Quay video quá trình dựng, xuất video | ✅ | MP4/WebM, ngang/dọc/vuông |
| 15 | Phản biện dự án | ✅ | Xem tin nhắn 18:5x |
| 16 | Nhập ảnh phải hiện rõ, kết hợp bóc tách | ✅ | Ảnh chỉ để đồ; bóc tách tự động cần DXF có lớp tường |
| 17 | Tải bản vẽ xong 4D cập nhật đúng (số tầng…) | ✅ | Hỏi số tầng sau khi nhập |
| 18 | 4D vẫn chưa giống bản vẽ thật nhà ông Phong | ⏳ | **Cần file "Concept Nội thất Tầng 1 nhà ông Phong.dxf"** |
| 19 | Nội thất: kiểu bấm vào xem bên trong; làm thế nào hợp lý | 💡 | Đề xuất ứng dụng Nội thất 3D 3 mức; chờ chốt |
| 20 | Mở ứng dụng không vào thẳng công trình mẫu; bấm vào mới mở; có các bản lưu công trình | ✅ | Trang Công trình của tôi, tự lưu, Lưu bản, Khôi phục |
| 21 | Trong lúc làm, lưu lại và hỏi lại trước khi chốt để không sót tin nhắn | ✅ | Chính là sổ này |
| 22 | Đánh giá cần điều chỉnh gì ở Dựng mặt bằng, Đối tượng 3D, Dự toán | ✅ | Thứ tự đã chốt 19:20, xem bên dưới |
| 23 | Thêm Admin như WordPress: sửa web, tải ảnh, sửa mã code | ✅ | /quan-tri/ + /admin (Decap CMS). **Chờ chủ dự án bật đăng nhập GitHub OAuth** |
| 24 | Bảng tính lưu dự án + câu lệnh để ChatGPT (AI khác) làm tiếp | ✅ | Google Sheets "Skyline 4D – Sổ dự án và bàn giao" + docs/BAN-GIAO-AI.md |
| 25 | Bộ tài liệu bàn giao: BAN-GIAO-AI.md mô tả kho `skyline.projects.v2` và `skyline.current`; README tổng thể; danh sách tài liệu phải đọc | ✅ | v0.11.1. Kèm sửa lỗi Xuất file và Khôi phục bản lưu làm mất mặt bằng; bỏ các khoá chuyển dữ liệu cũ |
| 26 | Mục 2 Dựng mặt bằng: DXF thành tường sửa được, gõ kích thước (mm), tự nhận phòng và diện tích, vẽ riêng từng tầng | ✅ | v0.12 (nhánh `giai-doan-2-mat-bang`, PR #1). ChatGPT làm bước đầu (01/12), Claude sửa và hoàn thành. Đã lên web chính 01/12 |
| 27 | Floor Explorer: xem chi tiết từng tầng trong Tiến độ 4D (chọn/ẩn tầng, tách tầng, camera, kích thước, bảng cấu kiện, mặt cắt, liên kết 4D) | ✅ | GĐ1 xong (v0.14). GĐ2 xong (v0.17, lên web chính 17:57 01/12): Tách tầng, đường kích thước tầng, thẻ thông tin + bảng cấu kiện từng tầng (khớp số với Dự toán). GĐ3 Mặt cắt xong (v0.18, lên web chính 18:15 01/12) |
| 28 | Thiếu nút xem mật khẩu, giao diện tiếng Anh ở bản thử | ✅ | Hộp đăng ký đó là thanh cộng tác của Netlify (không phải Skyline 4D), không sửa được; đóng bằng dấu ×, không cần tài khoản. Đã thay mọi ô chọn file tiếng Anh ("Choose File") bằng nút tiếng Việt |
| 29 | Giao diện nhiều thứ tiếng | ✅ | Chốt cuối 16:48 01/12: chỉ Tiếng Việt + English. v0.16 lên web chính 17:20 (PR #5). Bản in và Excel giữ tiếng Việt. Bản dịch Hàn, Nhật, Trung, Pháp cất ở `tools/i18n/de-sau/`, chưa bật. Lưu ý: Netlify bỏ qua (Skipped) bản dựng tự động từ GitHub, phải bấm Deploys → Trigger deploy |
| 30 | Mục 3 Dự toán: dòng tự nhập, bảng đơn giá riêng, thông tin công trình, in PDF, dòng tiền theo tiến độ; xem lại đơn giá cao | ✅ | v0.13, nhánh `giai-doan-3-du-toan` (PR #2). Nhà phố 5 × 18 m, 3 tầng: từ 3,87 tỷ (14,3 tr/m²) còn 1,43 tỷ (5,3 tr/m²). Đã lên web chính 01/12 |
| 31 | Làm cả Floor Explorer giai đoạn 1 và Nội thất 3D | ✅ | Đã xác nhận 15:51. Phần A Floor Explorer GĐ1: xong (v0.14, PR #3). Phần B Nội thất 3D mức 1: xong (v0.15). Đã lên web chính 01/12 16:10 |
| 32 | Tự chọn phần hợp lý để làm tiếp | ✅ | 17:48 01/12: chủ dự án giao Claude tự chọn. Làm: đổi thẻ trang chủ + Floor Explorer GĐ2 (v0.17, lên web chính 17:57) |
| 33 | Cứ tiếp tục | ✅ | 18:01 01/12. Làm: Xem từng tầng GĐ3 Mặt cắt: cắt ngang/dọc nhà, kéo vị trí cắt, vạch cao độ từng tầng (v0.18, lên web chính 18:15) |
| 34 | Nội thất mức 2 theo concept nhà ông Phong (PDF 13 trang), cho ảnh minh hoạ vào | ✅ | 18:27 01/12. Làm: ảnh mẫu phong cách trong thẻ Nội thất; đồ theo concept (sofa góc, ghế bành da, bàn trà đá tròn, bàn ăn đá dài, ghế ăn bọc nệm, đảo bếp + ghế bar, đèn chùm, giường bọc nệm, tab đầu giường, tranh); vật liệu đá marble đen vân vàng; nút phong cách hiện đại sang trọng (v0.19, lên web chính 20:14 01/12; chủ dự án đồng ý đăng ảnh concept) |
| 35 | Thêm AI tạo phối cảnh nội thất như các ứng dụng đang dùng | 🔄 | 21:13 01/12 chốt: Google Gemini, chỉ chủ dự án dùng (mã truy cập), giới hạn 30 ảnh/ngày. Đã làm v0.20 (lên web chính 21:32 01/12, hàm Netlify đã chạy): nút AI vẽ phối cảnh trong Dựng mặt bằng & 3D, hàm Netlify `/api/phoi-canh`. Chủ dự án cần tạo khoá Gemini và đặt biến trên Netlify theo docs/AI-PHOI-CANH.md |
| 36 | Ngoài DXF thì thêm định dạng gì | 🔄 | 20:13 01/12 đề xuất thứ tự PDF bản vẽ → IFC → xuất PDF A3; 21:34 xác nhận. Đã làm PDF (v0.21, lên web chính 21:49 01/12): nhập PDF làm nền đúng tỉ lệ (chọn 1:20…1:500, chọn trang, PDF scan thành ảnh nền), chuyển nét đậm / mảng tô thành tường theo tim. Còn IFC, xuất PDF A3 |
| 37 | Ảnh concept chỉ là ví dụ, không gắn cố định; 3D phải tự bày đồ đẹp như ảnh; phản biện trước khi làm | ✅ | 21:39–21:40 01/12. Đề xuất v0.22: gỡ ảnh concept khỏi web, bố trí nội thất theo bộ có khoảng cách chuẩn, nhà mẫu có sẵn đồ. Từ nay mỗi đề xuất có mục Phản biện. 21:54 xác nhận. Đã làm v0.22 (lên web chính 22:02 01/12): bày đồ theo bộ (src/floorplan/arrange.js), nút Bày đồ từng phòng, nhà mẫu có sẵn đồ, gỡ 5 ảnh concept, AI mặc định không dùng ảnh mẫu |
| 38 | Render đẹp như app tham khảo (chủ dự án sẽ gửi file); AI tự thiết kế, không bắt chước ảnh gửi lên; chế độ sáng/tối; khách nạp token để trả phí render AI | 💬 | 21:45 01/12. Đã phản biện và đề xuất chia giai đoạn. Chờ file tham khảo và xác nhận |
| 39 | Tham khảo app AICuongCoVua (14 ảnh: render AI Gemini không cần prompt, so sánh trước/sau, sửa vùng, khoá đồng bộ phong cách, upscale 8K/16K, mặt cắt nhà có nội thất, mặt tiền, Google 3D tiles, địa hình từ đồng mức VN2000, tạo đường đào đắp, thư viện SketchUp, số dư tài khoản, 500k/năm; thêm 10 ảnh 21:47: ảnh mặt bằng 2D → phối cảnh chim bay, ảnh mặt bằng → model SketchUp bằng AI, thư viện 200.000 model) | 💬 | 21:46 01/12. Đã phân tích, phản biện, đề xuất lộ trình v0.22–v0.26. Chờ xác nhận |
| 40 | Tài khoản: mật khẩu, quên mật khẩu như web bình thường | 💬 | 09:23 02/12. Đề xuất Netlify Identity (đăng ký, đăng nhập, quên/đổi mật khẩu, quản trị/khách), AI phải đăng nhập, bỏ SKYLINE_AI_PASS. Chờ xác nhận và chọn chế độ đăng ký. Ghi chú: bảng tính Google đọc được nhưng không ghi được (Permission denied) từ tối 01/12 |
| 41 | Sổ dự án: Google Drive hết dung lượng, chuyển sang GitHub; luôn cập nhật sổ dự án kèm mỗi lần đẩy code | ✅ | 10:51–11:16 02/12. docs/SO-DU-AN.md |
| 42 | Netlify còn khoảng 300/1000 tín dụng, chưa chuyển tài khoản | ✅ | 11:10 02/12. Từ nay gộp nhiều việc vào một PR, tài liệu đi kèm PR, không đẩy riêng |
| 43 | Tạm dừng AI vẽ phối cảnh (mỗi ảnh tính tiền vào thẻ chủ dự án) | ✅ | 11:15 02/12. Ẩn nút AI (AI_ON = false trong src/floorplan/main.js), giữ code. Bật lại khi có ví điểm cho khách. Không cần khoá Gemini |
| 44 | Tiếp tục: góc máy đứng trong phòng, góc chim bay, sáng/tối, 3D buổi tối | 🔄 | 11:16 02/12. Làm v0.23 (PR chờ xác nhận) |

## Ghi chú mục 1 (19:36)

- #12 đồng bộ dự toán: đã giải quyết qua mục 1 (Dự toán đọc đúng một công trình, tự tính lại khi công trình đổi).
- Mặt bằng cũ lưu riêng đã tự chuyển thành công trình.
- Công trình tạo ở Tiến độ 4D mở sang Mặt bằng thì có sẵn cột theo lưới và tường (lấy từ DXF nếu có, không thì tường bao).
- Cần xem lại ở mục 3: nhà phố 5 × 18 m, 3 tầng ra phần Bao che & hoàn thiện ~2,9 tỷ, có vẻ cao.

## Ghi chú mục 2 (01/12/2026)

- ChatGPT (PR #1) làm bước đầu: ô Chiều dài (mm) cho tường, nút chuyển nét DXF layer tường thành tường.
- Claude rà và sửa:
  - Bản vẽ DXF vẽ mỗi bức tường bằng 2 nét. Bản PR biến mỗi nét thành 1 tường dày 200 → tường nhân đôi, 3D sai, xây/trát trong dự toán gấp đôi. Nay ghép 2 nét thành 1 tường theo tim, dày bằng khoảng cách 2 nét; xử lý cả chỗ tường chữ T.
  - Chỗ tường bị ngắt ngắn (≤ 1,6 m) được nối lại và tự đặt ô cửa (cửa sổ nếu ở đó có nét layer cửa sổ).
  - Đầu tường được kéo vào tim tường vuông góc cho kín góc.
  - Chỉnh chiều dài chính xác tới mm (bản PR làm tròn 10 mm) và kéo theo tường nối ở đầu cuối.
  - Chuyển DXF thay mặt bằng tầng đang vẽ, có thông báo và Hoàn tác được.
- Làm thêm:
  - Tự nhận phòng khép kín, ghi diện tích ngay trên bản vẽ, thẻ "Phòng & diện tích" có cộng từng tầng và cả nhà. Diện tích theo tim tường.
  - Vẽ riêng từng tầng: tầng không vẽ riêng thì giống tầng ngay dưới. Sửa ở tầng đang "giống tầng dưới" thì tầng đó tự thành vẽ riêng; có nút "Bỏ vẽ riêng".
  - 3D dựng đúng từng tầng. Dự toán cộng xây/trát/cửa theo từng tầng; lát nền theo diện tích phòng thay cho khung bao.
- Còn giới hạn: diện tích theo tim tường (chưa trừ nửa bề dày tường để ra thông thủy); chuyển DXF chưa nhận cột và tên phòng từ bản vẽ; Tiến độ 4D vẫn dựng kết cấu theo tầng 1.

## Ghi chú mục 3 (01/12/2026)

- Vì sao dự toán nhà phố cao: tính kính mặt dựng bao quanh cả nhà (1,09 tỷ) dù đã có tường xây; cọc 400 × 400 dài 14 m, cột 550, dầm 300 × 600, sàn 200 và vách lõi bê tông như nhà cao tầng.
- Đã sửa: nhà phố tự dùng cọc 250 dài 12 m, 2 cọc/đài; cột 220; dầm 220 × 400; sàn 120; không vách lõi. Có tường (mặt bằng hoặc DXF) thì không tính kính bao quanh; nhà phố chưa có tường thì chỉ tính kính 60% mặt tiền. Người dùng vẫn sửa được mọi giả thiết.
- Đơn giá, giả thiết, dự phòng, thuế, hạng mục tự nhập, thông tin công trình lưu riêng trong từng công trình (`project.qto`). Có nút lưu đơn giá làm mặc định cho công trình mới.
- In / Lưu PDF: bản in A4 có thông tin công trình, bảng dự toán, dòng tiền, chỗ ký.
- Dòng tiền: chi phí từng nhóm chia cho các công việc cùng nhóm của Tiến độ 4D theo ngày công, cộng theo tháng. Excel có thêm trang Dòng tiền.

## Thứ tự làm đã chốt (19:20)

1. ✅ Gộp thành một Công trình dùng chung cho Tiến độ 4D, Dựng mặt bằng, Dự toán (v0.11): thanh công trình chung, tự lưu, sửa ở tab này thì tab kia tự cập nhật
2. ✅ Dựng mặt bằng: DXF thành tường sửa được, gõ kích thước, phòng và diện tích, vẽ riêng từng tầng (v0.12, đã lên web chính)
3. ✅ Dự toán: dòng tự nhập, bảng đơn giá riêng, thông tin công trình, in PDF, dòng tiền theo tiến độ (v0.13, đã lên web chính)
4. ✅ Thẻ Đối tượng 3D → "Nhà 3D và nội thất từ mặt bằng" (v0.17)
5. ✅ Quản trị (Admin)

## Việc đang chờ chủ dự án quyết

- Chọn việc tiếp theo: Floor Explorer giai đoạn 1 hay Nội thất 3D.
- Chọn các ngôn ngữ cho giao diện nhiều thứ tiếng (#29).
- Chốt phạm vi Floor Explorer giai đoạn 1 (#27).

- Gửi file DXF nhà ông Phong (và 2–3 file thật khác) để làm bộ kiểm thử.
- Chọn khách hàng chính: nhà phố hay cao tầng (đã có chế độ nhà phố tự nhận).
- Hướng Nội thất 3D (#19): làm mức 1 trước, hay ưu tiên ảnh phối cảnh AI.
- Repo GitHub đang Public: có chuyển Private không.
- Bật đăng nhập trang Quản trị (tạo GitHub OAuth App, dán vào Netlify) theo hướng dẫn ở /quan-tri/.
