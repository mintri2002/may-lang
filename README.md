# Mây Lặng — Câu Cá Trên Mây

Prototype game Android màn hình dọc, nhịp chậm và thư giãn, viết bằng **Vite + TypeScript + HTML5 Canvas** (sẵn sàng đóng gói APK bằng **Capacitor**).

## Chạy thử trên máy tính

```bash
cd "e:\Android Games\cloud-fishing"
npm install
npm run dev
```

Mở URL hiển thị trong terminal (mặc định `http://localhost:5173`). Trên máy tính, game hiển thị trong khung dọc mô phỏng điện thoại. Bạn có thể kéo chuột hoặc dùng phím `← / →` (`A / D`) và `Space` để thả câu.

## Chơi thử trên điện thoại Android qua Wi-Fi

Khi `npm run dev` đang chạy, máy tính và điện thoại nối cùng Wi-Fi, mở địa chỉ **Network** mà Vite in ra (ví dụ `http://192.168.1.x:5173`) trên trình duyệt Chrome của Android.

## Đóng gói file APK bằng Capacitor

Yêu cầu đã cài Android Studio & JDK trên máy:

```bash
npm i @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npm run build
npx cap sync android
npx cap open android
```

Trong Android Studio, chọn **Build → Build Bundle(s) / APK(s) → Build APK(s)** để xuất file `.apk` cài trực tiếp lên điện thoại.
