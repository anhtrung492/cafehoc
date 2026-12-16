# 🦉 EduGame – Website Game Giáo Dục Trẻ Em 3–5 Tuổi (100% Offline)

Ứng dụng web giáo dục tương tác dành riêng cho trẻ **3–5 tuổi**, ưu tiên cảm ứng trên **iPad** (và hiển thị mượt trên điện thoại, máy tính), hoạt động độc lập hoàn toàn **không cần máy chủ backend hay cơ sở dữ liệu bên ngoài**.

## 🌟 10 Chủ Đề Học Tập (43 Trò Chơi Tương Tác)

1. 🎨 **Màu Sắc (4 trò):** Học màu cầu vồng, Chạm đúng màu sắc, Tô màu tranh SVG, Pha màu phép thuật.
2. 🔺 **Hình Dạng (4 trò):** Hình gì đây?, Nối hình với bóng, Xếp hình Tangram, Tìm đồ vật theo hình.
3. 🔢 **Đếm Số (5 trò):** Đếm cá trong ao, Cho thỏ ăn cà rốt, Nối số với nhóm, Đoàn tàu số 1–10, Tìm số còn thiếu.
4. 🔤 **Chữ Cái (4 trò):** Thẻ 29 chữ cái tiếng Việt, Bong bóng chữ cái, Tập tô chữ Canvas 2D, Chữ hoa – chữ thường.
5. 🦁 **Động Vật (4 trò):** Khám phá động vật, Động vật sống ở đâu?, Đưa thú về chuồng, Thú cưng ăn gì ta?.
6. 🧠 **Tư Duy Logic (5 trò):** To – nhỏ & dài – ngắn, Nhiều hơn – ít hơn, Tìm quy luật vui, Tìm vật khác nhóm, Xếp đúng thứ tự.
7. 🃏 **Trí Nhớ (3 trò):** Lật thẻ tìm cặp, Bạn thú trốn ở đâu?, Nhớ chuỗi màu Simon.
8. 👀 **Quan Sát (4 trò):** Tìm điểm khác biệt, Tìm vật thể ẩn, Đoán hình qua bóng đen, Ghép tranh Puzzle 2×2 / 3×3.
9. ✋ **Vận Động Tinh (4 trò):** Bóp bong bóng 2D 60fps, Bắt bướm lướt tay, Vẽ tranh tự do & Lưu vào Phòng Tranh, Vẽ hình nét chấm.
10. 🎵 **Âm Nhạc & Thế Giới Xung Quanh (6 trò):** Đàn Xylophone cầu vồng 8 phím (Web Audio), Dàn nhạc thú cưng, Thời tiết & 4 mùa, Vòng đời của cây, Khám phá Hệ Mặt Trời, Phân loại rác xanh.

## 🎁 Hệ Thống Phần Thưởng & Gamification

- 📋 **Nhiệm vụ hằng ngày & Cột mốc phiêu lưu**
- 💎 **Bản đồ Kho báu 9 rương & Chìa khóa**
- 🐾 **Thú cưng ảo** (4 loài, cho ăn – chơi đùa – tắm mát – lên cấp & đeo phụ kiện)
- 👑 **Điểm danh 7 ngày & 10 Danh hiệu**
- 📘 **Album 24 Sticker kéo thả** (3 khung cảnh)
- 🖼️ **Phòng Tranh của Bé** (lưu tranh vẽ Canvas 2D trực tiếp vào IndexedDB)
- 👨‍👩‍👧 **Khu vực Phụ huynh** (Khóa phép tính, đa hồ sơ bé 3–5 tuổi, lịch sử chơi IndexedDB, nhắc nghỉ mắt, tải file sao lưu JSON)

## 🛠️ Kiến Trúc Công Nghệ Thuần Frontend

- **HTML5 & CSS3:** Phong cách hoạt hình 2D/3D pastel sáng, ẩn toàn bộ thanh cuộn, tối ưu cảm ứng iPad/Phone/PC.
- **JavaScript ES Modules (`<script type="module">`):** Tách rõ `js/storage/`, `js/audio/`, `js/ui/`, `js/games/`.
- **Canvas 2D & SVG:** Bóp bong bóng, bắt bướm, tô chữ theo nét, vẽ tự do, nối chấm, tô màu SVG, puzzle, tangram.
- **IndexedDB (`EduGameDB`) + LocalStorage (`edugame.prefs.v1`):** Lưu hồ sơ, tranh vẽ PNG, lịch sử chơi và cài đặt cục bộ 100%.
- **Web Audio API + 933 file giọng đọc MP3 cục bộ:** Tổng hợp hiệu ứng, nhạc nền hộp nhạc, đàn Xylophone, bộ trống và giọng tiếng Việt không cần Internet.
- **Service Worker (`sw.js`) + PWA Manifest:** Hỗ trợ thêm ra Màn hình chính iPad và chơi hoàn toàn offline.
- **JSON (`data/*.json`):** Tách rời toàn bộ danh mục trò chơi, nội dung học, phần thưởng và manifest âm thanh.

## 🚀 Cách Mở & Cài Lên iPad

Vì ứng dụng dùng **JavaScript ES Modules** và **Service Worker**, hãy mở qua máy chủ tĩnh HTTP/HTTPS (không mở trực tiếp bằng `file://`):

- **Cách 1 (GitHub Pages – khuyên dùng cho iPad):** Đẩy nội dung thư mục `upload-github/` lên GitHub Repository → bật **Settings → Pages**. Trên Safari iPad mở link → bấm nút **Chia sẻ → Thêm vào Màn hình chính** để chơi full-screen và 100% offline.
- **Cách 2 (Chạy nhanh trên máy tính / mạng Wi-Fi nhà):** Mở thư mục trong terminal và chạy `python -m http.server 8000` (hoặc VS Code Live Server), rồi truy cập `http://localhost:8000` trên máy tính hoặc `http://<IP-máy-tính>:8000` trên iPad.
