# AI vẽ phối cảnh nội thất (từ v0.20)

Nút **AI vẽ phối cảnh** ở khung 3D của trang Dựng mặt bằng & 3D. Web chụp góc nhìn 3D đang xem, gửi kèm phong cách và ảnh mẫu (tuỳ chọn) tới hàm Netlify `/api/phoi-canh`. Hàm gọi Google Gemini (Interactions API) để vẽ lại thành ảnh phối cảnh.

## Cài đặt một lần (chủ dự án làm)

1. **Tạo khoá Gemini API**: vào https://aistudio.google.com, đăng nhập Google, chọn **Get API key → Create API key**. Chép khoá (dạng `AIza...`). **Không gửi khoá qua chat hay email.**
2. **Bật thanh toán** cho dự án Google Cloud của khoá đó (Google AI Studio → Billing). Gói miễn phí không có mô hình tạo ảnh.
3. **Dán vào Netlify**: https://app.netlify.com/projects/skyline4d → **Project configuration → Environment variables → Add a variable**, thêm:
   - `GEMINI_API_KEY` = khoá vừa tạo (đánh dấu **Contains secret values**)
   - `SKYLINE_AI_PASS` = mã truy cập tự đặt, ví dụ một câu dài dễ nhớ (cũng đánh dấu bí mật)
   - `AI_DAILY_LIMIT` = `30` (tuỳ chọn, số ảnh tối đa mỗi ngày; mặc định 30)
   - `GEMINI_MODEL` = `gemini-3.1-flash-image` (tuỳ chọn; đổi sang `gemini-3-pro-image` nếu muốn ảnh đẹp hơn, đắt hơn)
4. **Deploys → Trigger deploy → Deploy project** để hàm nhận biến mới.
5. Mở web, bấm **AI vẽ phối cảnh**, nhập mã truy cập ở bước 3.

## Chi phí và giới hạn

- Khoảng 0,04–0,10 USD mỗi ảnh tuỳ mô hình (xem bảng giá Gemini API). Mỗi lần bấm vẽ 1 hoặc 2 phương án.
- Hàm đếm số ảnh mỗi ngày (giờ Việt Nam) trong Netlify Blobs (`skyline-ai`). Hết giới hạn thì báo lỗi, mai dùng tiếp. Ảnh lỗi không tính.
- Sai mã truy cập thì không gọi Gemini, không tốn tiền.

## Mã nguồn

- `src/ai/gemini.js`: lời nhắc (giữ góc nhìn, bố cục; phong cách; ảnh mẫu), thân yêu cầu, đọc ảnh trả về (cả kiểu Interactions và generateContent), kiểm tra ảnh, so mã.
- `netlify/functions/phoi-canh.mjs`: kiểm tra mã, giới hạn ngày, gọi Gemini song song, trả kết quả kiểu truyền dần (dấu cách giữ kết nối, dòng cuối là JSON) để không bị cắt khi chờ lâu.
- `src/floorplan/aiRender.js`: hộp thoại (chụp `V.frame()`, thu ảnh về JPEG 1280 px, ảnh mẫu 1024 px, nhớ mã trong `localStorage` khoá `skyline.ai.pass` nếu người dùng chọn).
- Kiểm thử: `tests/ai.test.js` (Gemini giả, không tốn tiền).

Ảnh AI tạo chưa được lưu vào công trình (ảnh nặng, bộ nhớ trình duyệt có hạn). Người dùng bấm **Tải ảnh** để giữ.
