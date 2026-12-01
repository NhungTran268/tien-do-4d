# Bản dịch để dành (chưa bật)

Hàn (ko), Nhật (ja), Trung giản thể (zh-CN), Pháp (fr) đã dịch đủ 863 câu nhưng **chưa đưa lên web** (chốt 01/12/2026: chỉ giữ Tiếng Việt và English).

Muốn bật lại một thứ tiếng, ví dụ tiếng Hàn:
1. Chép `ko.txt` lên thư mục `tools/i18n/`.
2. Thêm `['ko', '한국어']` vào `LANGS` trong `src/i18n.js`.
3. Sửa dòng 279 trong file dịch cho đúng số thứ tiếng.
4. Chạy `python3 tools/i18n/build.py && npm test`.
