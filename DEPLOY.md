# Hướng dẫn chia sẻ Mây Lặng (GitHub, Web & Android APK)

## Các đường dẫn chính thức

* **GitHub Repository:** `https://github.com/mintri2002/may-lang`
* **Chơi online ngay (GitHub Pages):** `https://mintri2002.github.io/may-lang/`
* **Tải file APK Android & gói itch.io mới nhất:** `https://github.com/mintri2002/may-lang/releases/latest`

Mỗi khi bạn `git push` code mới lên nhánh `main`, GitHub Actions sẽ **tự động**:
1. Build & cập nhật web trên **GitHub Pages**.
2. Build file **`may-lang-android.apk`** (cài chơi offline trên Android) và **`may-lang-itch.zip`**, rồi đẩy lên mục **Releases → latest**.

---

## 1. Nối GitHub với Cloudflare Pages (tự động deploy, băng thông không giới hạn)

1. Đăng nhập [Cloudflare Dashboard](https://dash.cloudflare.com) → **Workers & Pages** → **Create** → tab **Pages** → chọn **Connect to Git**.
2. Kết nối tài khoản GitHub và chọn repo **`mintri2002/may-lang`**.
3. Điền cấu hình build:
   * **Framework preset:** `Vite`
   * **Build command:** `npm run build`
   * **Build output directory:** `dist`
4. Bấm **Save and Deploy** → sau 30 giây sẽ có link `https://may-lang.pages.dev` (tự động cập nhật mỗi lần push GitHub).

*(Hoặc không cần nối Git: vào **Direct Upload** và kéo thả thư mục `dist/`.)*

> **Cài PWA trên Android:** Mở link Cloudflare Pages hoặc GitHub Pages bằng Chrome trên điện thoại → menu `⋮` → **Thêm vào màn hình chính (Install app)** để chơi toàn màn hình như app thật.

---

## 2. Đăng lên itch.io (cộng đồng game indie & nhận góp ý)

Tải **`may-lang-itch.zip`** từ [Releases → latest](https://github.com/mintri2002/may-lang/releases/latest) *(hoặc chạy `npm run pack:itch` để tạo tại `release/may-lang-itch.zip`)*.

1. Vào `https://itch.io/game/new`.
2. **Title:** `Mây Lặng — Câu Cá Trên Mây`
3. **Kind of project:** chọn **`HTML`**.
4. **Uploads:** tải lên `may-lang-itch.zip` và tick **`This file will be played in the browser`**.
5. **Embed options:**
   * Chọn **`Embed in page`**.
   * **Viewport dimensions:** **`430 × 820`**.
   * Tick chọn: **`Mobile friendly`**, **`Automatically start on page load`**, **`Fullscreen button`**.
6. **Cover image:** tải lên `public/icon-512.png`.
7. Bấm **Save & view page** (đổi Draft → Public khi sẵn sàng).

---

## 3. Cài file APK chơi offline trên điện thoại Android

1. Tải **`may-lang-android.apk`** từ [Releases → latest](https://github.com/mintri2002/may-lang/releases/latest) *(hoặc gửi trực tiếp file `e:\Android Games\cloud-fishing\release\may-lang-android.apk`)*.
2. Mở file `.apk` trên điện thoại Android → cho phép **Cài đặt ứng dụng không rõ nguồn gốc** → cài đặt và chơi offline hoàn toàn!

---

## Gợi ý mô tả ngắn đăng itch.io / chia sẻ cộng đồng

> **Mây Lặng** là tựa game câu cá trên mây màn hình dọc, nhịp chậm và thư giãn — không đồng hồ đếm ngược, không Game Over gắt.
>
> **Cách chơi:** Chạm nút **Thả Câu** (hoặc `Space`), kéo trái/phải (`←/→` hoặc `A/D`) để dẫn đèn lồng qua **Vòng Sao** xuống sâu và lướt qua đàn sinh vật phát sáng khi kéo lên.
>
> **Tính năng hiện có:**
> - 4 vùng trời (Vịnh Hoàng Hôn, Rừng Mây Mưa, Đảo Anh Đào Bay, Biển Tinh Vân)
> - 32 sinh vật mây với kỷ lục kích thước (`cm` / `👑`), biến thể Ánh Sao (`✦`) và 6 loài Đặc biệt có điều kiện xuất hiện
> - 6 Cần Câu, 5 Thuyền Mây, 3 Bạn Đồng Hành & 6 Ngoại Hình nhân vật
> - 4 kiểu thời tiết (Quang Đãng, Mưa Bụi, Trăng Rằm, Bão Sao) kèm âm thanh ngũ cung dịu êm
