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

| 26 | Giai đoạn 2 mặt bằng: nhập chiều dài tường chính xác, nền hình học cho DXF/phòng/tầng | 🔄 | Đang triển khai trên nhánh `giai-doan-2-mat-bang`; nhập chiều dài và chuyển nét layer tường DXF thành tường editable bước đầu |

## Ghi chú mục 1 (19:36)

- #12 đồng bộ dự toán: đã giải quyết qua mục 1 (Dự toán đọc đúng một công trình, tự tính lại khi công trình đổi).
- Mặt bằng cũ lưu riêng đã tự chuyển thành công trình.
- Công trình tạo ở Tiến độ 4D mở sang Mặt bằng thì có sẵn cột theo lưới và tường (lấy từ DXF nếu có, không thì tường bao).
- Cần xem lại ở mục 3: nhà phố 5 × 18 m, 3 tầng ra phần Bao che & hoàn thiện ~2,9 tỷ, có vẻ cao.

## Thứ tự làm đã chốt (19:20)

1. ✅ Gộp thành một Công trình dùng chung cho Tiến độ 4D, Dựng mặt bằng, Dự toán (v0.11): thanh công trình chung, tự lưu, sửa ở tab này thì tab kia tự cập nhật
2. 🔄 Dựng mặt bằng: DXF thành tường sửa được, gõ kích thước, phòng và diện tích, vẽ riêng từng tầng
3. ⏳ Dự toán: dòng tự nhập, bảng đơn giá riêng, thông tin công trình, in PDF, dòng tiền theo tiến độ
4. ⏳ Thẻ Đối tượng 3D → Nội thất 3D (hoặc gộp tạm)
5. ✅ Quản trị (Admin)

## Việc đang chờ chủ dự án quyết

- Gửi file DXF nhà ông Phong (và 2–3 file thật khác) để làm bộ kiểm thử.
- Chọn khách hàng chính: nhà phố hay cao tầng (đã có chế độ nhà phố tự nhận).
- Hướng Nội thất 3D (#19): làm mức 1 trước, hay ưu tiên ảnh phối cảnh AI.
- Repo GitHub đang Public: có chuyển Private không.
- Bật đăng nhập trang Quản trị (tạo GitHub OAuth App, dán vào Netlify) theo hướng dẫn ở /quan-tri/.
