// Cấu hình Firebase của web (không phải mật khẩu; quyền xem dữ liệu do firestore.rules quyết định).
// Đổi thành null nếu muốn tắt đăng nhập.
window.FIREBASE_CONFIG = {
  apiKey: 'AIzaSyAYUMhf7Fl2TKLy8TF1jfUuMh1TyfG2sOw',
  authDomain: 'on-thi-b2930.firebaseapp.com',
  projectId: 'on-thi-b2930',
  storageBucket: 'on-thi-b2930.firebasestorage.app',
  messagingSenderId: '705426041006',
  appId: '1:705426041006:web:2e7d138244659de442253f'
};
// Thông báo đẩy khi web đã đóng (nhac/gui.mjs). Chỉ đặt true khi kho đã có khóa FIREBASE_SERVICE_ACCOUNT trong GitHub Secrets.
window.NHAC_DAY = false;
