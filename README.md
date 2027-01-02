# AI Chinese Speaking Tutor (Gia Sư Luyện Nói Tiếng Trung AI)

Ứng dụng đa nền tảng (**Windows Desktop `.exe`** & **Android `.apk`**) luyện nói, luyện nghe thanh điệu, nhập vai hội thoại và tra từ/tập viết chữ Hán tiếng Trung — hỗ trợ song ngữ **Tiếng Việt / English**, giao diện **Light / Dark Mode**, chạy trực tiếp bằng **Google Gemini Multimodal Audio (`gemini-4-hydrogen` mặc định)** (BYOK), **Microsoft Edge Neural TTS miễn phí**, **Fish Audio (Voice Kafka)**, kho từ điển **CC-CEDICT offline (>124.000 mục từ)** và **thứ tự nét viết offline (~9.574 chữ Hán)**.

---

## Tải về & Cài đặt (Chọn phiên bản Windows hoặc Android)

Mở trang phát hành mới nhất: **[GitHub Releases (Latest)](https://github.com/MareTNight/Chinese-Speaking-Ai-Tutor/releases/latest)**

### 1. Phiên bản Windows (`.exe`)
1. Tải tệp **`AI-Chinese-Speaking-Tutor-Setup-x.y.z.exe`**.
2. Nháy đúp để cài đặt 1 chạm (không cần quyền Admin, tự tạo biểu tượng Desktop & Start Menu).
3. Mở ứng dụng → bấm **API Key / Cài đặt** và nhập Gemini API Key miễn phí từ [Google AI Studio](https://aistudio.google.com/apikey).
4. **Cập nhật tự động**: App tự kiểm tra bản mới từ GitHub Releases (hoặc tải file `.exe` mới chạy đè) — **giữ nguyên 100% API Key, lịch sử chat, bộ nhớ AI, sổ ôn tập SRS và Streak**.

### 2. Phiên bản Android (`.apk`) — Đầy đủ 100% tính năng như máy tính
1. Trên điện thoại Android (Android 8.0+), tải tệp **`AI-Chinese-Speaking-Tutor-Android-x.y.z.apk`** từ [GitHub Releases](https://github.com/MareTNight/Chinese-Speaking-Ai-Tutor/releases/latest).
2. Chạm mở file `.apk` → cho phép cài đặt từ nguồn này nếu Android hỏi → **Cài đặt**.
3. Mở app **AI Chinese Tutor** → nhập Gemini API Key trong **Cài đặt** → cấp quyền Micro khi bấm ghi âm lần đầu.
4. **Tối ưu riêng cho điện thoại**:
   - Thanh điều hướng 5 tab cố định phía dưới cực gọn, dễ bấm bằng 1 tay, không tràn viền, hỗ trợ nút Back phần cứng Android và vùng an toàn (Edge-to-Edge).
   - **Tra từ Yomitan CC-CEDICT (>124.000 từ offline) & Tập viết nét bằng ngón tay (~9.574 chữ Hán offline)**: **Nhấn giữ bất kỳ chữ Hán nào** hoặc bật biểu tượng **Kính lúp (Tra từ)** ở góc trên để chạm mở bảng từ điển dạng Bottom Sheet.
   - **Giọng đọc bản xứ Native Android**: Tích hợp sẵn **Microsoft Edge Neural TTS miễn phí** + **Fish Audio (Voice Kafka)** không lỗi CORS + tự dự phòng giọng **Android zh-CN offline** khi mất mạng.
   - **Kiểm tra cập nhật ngay trong app**: Tự báo khi có bản `.apk` mới trên GitHub Releases và cập nhật đè giữ nguyên toàn bộ dữ liệu học.

---

## Tính năng nổi bật (Đồng bộ 100% giữa Windows & Android)

- **Chấm phát âm & thanh điệu Multimodal Audio (Song song Nghe mù + Hậu kiểm tất định)**:
  - Mặc định dùng **`gemini-4-hydrogen`** (hỗ trợ Free Tier, giảm ảo giác >5x so với `gemini-3.8-flash`, tối ưu `ThinkingLevel.LOW` + thu âm Opus 64 kbps mono 48 kHz giảm độ trễ ~2x).
  - Xét chuẩn quy tắc biến điệu (`你好`, `一` kể cả số thứ tự `第一天`/`星期一`, `不` kể cả `好不好`/`是不是`, âm nhi hóa Bắc Kinh `儿` như `一点儿`, thanh nhẹ từ ghép `名字`/`喜欢`).
  - Soi chi tiết lỗi thanh điệu, bật hơi (`p, t, k, c, ch, q`), uốn lưỡi (`zh, ch, sh, r`) vs đầu lưỡi (`z, c, s`), và nguyên âm `ü` kèm mẹo khẩu hình tự động.
  - Hiển thị `<ruby>` Pinyin, nhãn **Biến điệu chuẩn**, biểu đồ cao độ thanh điệu $F_0$ thời gian thực, hỗ trợ **nhấn giữ `Space`** (Windows) và hủy ghi âm tức thì.
- **Tra từ kiểu Yomitan + Thứ tự nét viết 3-trong-1 (100% Offline trên cả Windows & Android)**:
  - Kho từ điển **CC-CEDICT (>124.000 mục từ)** với thuật toán Longest-Match (`Shift+Click/Hover` trên máy tính, **Nhấn giữ** hoặc **Chạm tra từ** trên Android).
  - Xem **cách viết từng chữ Hán (~9.574 chữ offline)**: **Hoạt ảnh nét viết** trên ô Mi-zi-ge (`米字格`), **Bảng thứ tự từng nét (1 → N)**, và **Tự viết thử (Practice Quiz)** cực mượt bằng chuột hoặc ngón tay cảm ứng.
- **5 Chế độ luyện tập toàn diện**:
  1. **Shadowing (HSK 1–3 + Tự nhập + AI tạo bài luyện điểm yếu)**
  2. **Luyện nghe & Cặp thanh điệu** (chuẩn `guide.tengu.fi`: 21 cặp thanh điệu + bản đồ nhiệt 4×4 + Nghe mở rộng 3 bước)
  3. **Roleplay Studio** (8 tình huống + AI tạo kịch bản từ văn bản/ảnh/ngẫu nhiên + 3 Nhiệm vụ Praktika + Thẻ ngữ cảnh & ngữ pháp Bunpo)
  4. **Trò chuyện AI bản xứ** (Kafka, Tiểu Mỹ, A Minh, Cô giáo Lâm — bộ nhớ dài hạn có Rollback/Redo/Xóa lượt, gửi ảnh ngữ cảnh, Karaoke Highlighting)
  5. **Sổ ôn tập Smart SRS & Kho từ vựng CC-CEDICT** + **Ngăn kéo Hỏi nhanh Ngữ pháp Bunpo** + **Bảng Tiến độ / Streak**
- **Song ngữ Tiếng Việt / English (`VI | EN`)** & **Light / Dark Mode** toàn ứng dụng.

---

## Dành cho lập trình viên (Phát triển & Phát hành Windows + Android)

```bash
# 1. Cài dependencies và tạo dữ liệu offline (CC-CEDICT + 9.574 chữ Hán)
npm install
npm run setup:data

# 2. Chạy kiểm thử
npm run typecheck
npm test

# 3. Build Desktop Windows (.exe) hoặc đồng bộ dự án Android (Capacitor)
npm run dist:setup       # Tạo bộ cài Windows Setup .exe cục bộ
npm run build:android    # Build web + nhúng từ điển/nét viết offline + sync vào thư mục android/

# 4. Phát hành phiên bản mới song song lên GitHub (GitHub Actions tự build cả .exe Windows & .apk Android)
npm run release          # tăng patch (vd 1.1.0 -> 1.1.1)
npm run release -- minor # tăng minor (vd 1.0.1 -> 1.1.0)
```

*(Tùy chọn cho bản ký Android vĩnh viễn trên CI: có thể thêm các GitHub Secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` trong Settings → Secrets → Actions; nếu không đặt, workflow tự tạo và cache release keystore nhất quán giữa các bản phát hành.)*

---

## Giấy phép dữ liệu
- **CC-CEDICT**: [Creative Commons Attribution-ShareAlike 4.0 (CC BY-SA 4.0)](https://cc-cedict.org/wiki/)
- **Make Me a Hanzi / HanziWriter Data**: Arphic Public License / LGPL
