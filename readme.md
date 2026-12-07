# PharmCheck VN – Trợ lý Tra cứu & Cảnh báo Tương tác Thuốc 💊

## 1. Giới thiệu về ứng dụng
**PharmCheck VN** là ứng dụng web tích hợp Trí tuệ nhân tạo (AI Agent) được xây dựng trên nền tảng **Google AI Studio** và triển khai qua **Vercel** trong khuôn khổ học phần *Nhập môn công nghệ số và Trí tuệ nhân tạo*. Ứng dụng hỗ trợ kiểm tra nhanh các tương tác thuốc tiềm ẩn và giải thích cơ chế dược lý cơ bản.
- **Demo trực tuyến:** https://<baihoc-lab>.vercel.app
- **Kho lưu trữ mã nguồn:** https://github.com/<hoang>/<khocuahoang>

## 2. Đối tượng sử dụng
- Sinh viên các ngành Dược học, Y khoa, Điều dưỡng dùng để ôn tập và tra cứu nhanh kiến thức tương tác thuốc.
- Giảng viên sử dụng làm học liệu minh họa ứng dụng AI tạo sinh trong lĩnh vực Sức khỏe.
- Người dùng phổ thông muốn tìm hiểu thông tin tham khảo trước khi trao đổi với bác sĩ/dược sĩ.

## 3. Chức năng ứng dụng
- **Phân tích tương tác thuốc thông minh:** Tiếp nhận danh sách từ 2 loại thuốc trở lên và đánh giá nguy cơ tương tác chéo.
- **Phân loại mức độ nghiêm trọng:** Gắn nhãn trực quan theo 3 cấp độ: **Nhẹ**, **Trung bình**, **Nghiêm trọng**.
- **Giải thích cơ chế ngắn gọn:** Trình bày cơ chế dược động học/dược lực học dễ hiểu và khuyến nghị hướng xử trí tham khảo.
- **Cảnh báo an toàn y khoa:** Luôn hiển thị thông báo miễn trừ trách nhiệm ở cuối mọi kết quả phản hồi.

## 4. Cách triển khai ứng dụng
### Cách 1: Triển khai trực tuyến trên Vercel (Khuyến nghị)
1. Fork hoặc Import kho lưu trữ `https://github.com/<hoang>/<khocuuhoang>` vào **Vercel**.
2. Trong mục **Environment Variables**, thêm các biến môi trường: `GEMINI_API_KEY` = `<API_Key_của_bạn>` và `GEMINI_MODEL` = `gemini-2.5-flash`.
3. Nhấn **Deploy** và chờ hệ thống khởi tạo đường dẫn `.vercel.app`.

### Cách 2: Chạy thử nghiệm trên máy tính cá nhân (Local)
```bash
git clone https://github.com/<hoang>/<khocuahoang>.git
cd <ten-kho-luu-tru>
npm install
# Tạo file .env.local với nội dung:
# GEMINI_API_KEY=your_api_key_here
# GEMINI_MODEL=gemini-2.5-flash
npm run dev
```

## 5. Cách sử dụng ứng dụng
1. Truy cập địa chỉ trang web đã triển khai trên trình duyệt.
2. Nhập tên các loại thuốc đang sử dụng vào ô nhập liệu (ví dụ: *Warfarin, Aspirin, Ibuprofen*).
3. Nhấn nút **Phân tích** và chờ AI Agent xử lý trong vài giây.
4. Đọc bảng đánh giá mức độ tương tác, giải thích cơ chế và lưu ý dòng cảnh báo y khoa ở cuối trang.

## 6. Cách cập nhật và nâng cấp ứng dụng
1. Mở dự án trong chế độ **Build** trên **Google AI Studio**.
2. Nhập yêu cầu chỉnh sửa giao diện/tính năng mới vào khung chat của AI Studio và kiểm thử trên **Preview**.
3. Mở **Settings > GitHub**, nhấn **Push changes to GitHub** để đồng bộ mã nguồn mới.
4. **Vercel** sẽ tự động phát hiện commit mới và triển khai lại (Auto-Deploy) sau 1–2 phút.

## 7. Thông tin liên hệ của nhà phát triển
- **Họ và tên:** Nguyễn Hoàng
- **MSSV:** 26240001 – Lớp: 262401 PHCN
- **Đơn vị:** Khoa khoa học sức khỏe, Trường Đại học Gia Định
- **Email:** hoangn26240001@student.giadinh.edu.vn
- **GitHub:** https://github.com/<hoang>

## 8. Thông tin về bản quyền
Copyright © 2026 Nguyễn Hoàng. Dự án được phát hành theo giấy phép **MIT License** phục vụ mục đích học tập và nghiên cứu. *Lưu ý: Mọi thông tin do AI cung cấp chỉ mang tính chất tham khảo giáo dục, không thay thế chẩn đoán hay chỉ định của nhân viên y tế.*
