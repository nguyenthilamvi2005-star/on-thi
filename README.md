# Ôn thi cuối kỳ

Web tĩnh ôn thi 3 môn (Xã hội học đã thi xong, đang ẩn bằng `AN` trong `app.js`). Mỗi người tự lập lộ trình (môn, ngày thi, giờ bận trong tuần, số giờ mỗi ngày) và lưu tiến độ riêng.

## 1. Bật web

Trong kho GitHub: **Settings → Pages → Source: Deploy from a branch → `gh-pages`, `/ (root)` → Save**. Web chạy từ nhánh `gh-pages`; mỗi lần sửa thì đẩy cả hai nhánh `main` và `gh-pages`. Chờ vài phút, link có dạng `https://nguyenthilamvi2005-star.github.io/on-thi/`.

Kho phải ở chế độ Public nếu dùng GitHub miễn phí.

## 2. Bật đăng nhập Google

1. Vào https://console.firebase.google.com, tạo dự án mới (gói Spark miễn phí).
2. **Authentication → Sign-in method → Google → Enable**.
3. **Authentication → Settings → Authorized domains → Add domain**: thêm `nguyenthilamvi2005-star.github.io`.
4. **Firestore Database → Create database**, chọn production mode. Mở tab **Rules**, dán toàn bộ nội dung `firestore.rules`, bấm **Publish**.
5. **Project settings → Your apps → biểu tượng web `</>`**, đăng ký ứng dụng, chép đoạn `firebaseConfig`.
6. Dán vào `config.js`, thay chữ `null`:

```js
window.FIREBASE_CONFIG = { apiKey: "...", authDomain: "...", projectId: "...", appId: "..." };
```

`firebaseConfig` không phải mật khẩu nên để công khai được. Quyền riêng tư do `firestore.rules` bảo vệ: mỗi người chỉ đọc và ghi được dữ liệu của mình.

Khi `config.js` còn là `null`, web vẫn dùng được nhưng tiến độ chỉ lưu trên từng máy.

## Các tệp

- `app.js`, `style.css`, `index.html`: giao diện
- `tranh.js`: tranh gấu, thỏ và biểu tượng, tự vẽ bằng SVG
- `lotrinh.js`: xếp từng việc vào giờ rảnh theo môn, ngày thi, giờ bận, số giờ tối đa mỗi ngày; dời việc bị lỡ
- `hinh.js`: hình minh họa trong bài giảng, tự vẽ bằng SVG
- `data/hoc_<môn>.json`, `audio/hoc/`: bài giảng ở trang Học, gồm lời giảng, mốc thời gian và giọng đọc
- `data/luyen.json`: câu trắc nghiệm nào thuộc đoạn giảng nào, các ô điền từ khóa và dàn ý của 9 câu tự luận
- `data/cs.json`: 9 câu tự luận Sinh lý thần kinh; `r` là bài mẫu (bản chốt cho bài thi 90 phút), `gt` là độ dài, các vế và hình cần vẽ, `dc` là dòng "Để được điểm cao", `b` là bản đầy đủ cũ, `gio` là cách chia thời gian trong phòng thi
- `nhac/gui.mjs`, `.github/workflows/nhac.yml`, `vendor/fcm.js`: thông báo đẩy khi web đã đóng, xem mục cuối
- `sw.js`, `manifest.webmanifest`, `icon-*.png`: thông báo nhắc học khi web đang mở và biểu tượng khi thêm web ra màn hình chính. `sw.js` không lưu đệm trang
- `data/the.json`: thẻ nhớ ba môn, ghi chú chỗ dễ nhầm và bẫy hay gặp. Thẻ chấm Chưa hoặc Tạm quay lại hôm sau, Thuộc thì sau 3 ngày rồi 7 ngày, luôn trước ngày thi
- `data/`, `img/`: nội dung ôn thi
- `vendor/firebase.js`: thư viện Firebase đóng gói sẵn

Khi sửa `app.js` hoặc `style.css`, tăng số `?v=` trong `index.html` để trình duyệt tải bản mới.

Giọng đọc trong `audio/` tạo bằng Piper, giọng `vi_VN-vais1000-medium`, dữ liệu VAIS-1000 (CC BY 4.0).

## Cách hẹn ôn lại trắc nghiệm

Câu sai quay lại sau 3 câu rồi hỏi lại hôm sau. Hôm sau đúng và chắc thì hẹn ba ngày sau, đúng lần nữa thì tính là vững. Câu đoán trúng cũng hẹn hôm sau. Ngày hẹn không vượt quá ngày trước buổi thi.

## Thông báo đẩy khi web đã đóng

GitHub Actions chạy `nhac/gui.mjs` theo lịch 15 phút một lần (thực tế thường cách nhau 40–45 phút, nên lời báo giờ học được gửi trong khoảng 30 phút trước đến 30 phút sau giờ bắt đầu), đọc lịch của những người đã bật nhắc rồi gửi qua Firebase Cloud Messaging, tối đa 3 lời mỗi người mỗi ngày.

1. Firebase, **Project settings → Service accounts → Generate new private key**, tải tệp JSON.
2. GitHub, **Settings → Secrets and variables → Actions → New repository secret**, tên `FIREBASE_SERVICE_ACCOUNT`, dán toàn bộ nội dung tệp. Xóa tệp đã tải.
3. Tab **Actions → Nhắc học → Run workflow** để thử. Nhật ký ghi "KHÓA DÙNG ĐƯỢC" là xong.
4. Đặt `window.NHAC_DAY = true` trong `config.js`.

Khóa này đọc được dữ liệu của mọi người học: không đưa vào mã nguồn, không gửi cho ai. Muốn ngừng, tắt workflow trong tab Actions hoặc xóa secret, rồi xóa khóa trong Google Cloud (Service accounts → Keys).
