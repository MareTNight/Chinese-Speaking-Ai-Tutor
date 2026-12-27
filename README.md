# AI Chinese Speaking Tutor (Gia Sư Luyện Nói Tiếng Trung AI)

Ứng dụng Desktop Windows luyện nói, luyện nghe thanh điệu, nhập vai hội thoại và tra từ/tập viết chữ Hán tiếng Trung — hỗ trợ song ngữ **Tiếng Việt / English**, giao diện **Light / Dark Mode**, chạy trực tiếp bằng **Google Gemini Multimodal Audio** (BYOK), **Microsoft Edge Neural TTS miễn phí**, **Fish Audio (Voice Kafka)**, kho từ điển **CC-CEDICT offline (>124.000 mục từ)** và **thứ tự nét viết offline (~9.574 chữ Hán)**.

---

## Tải về & Cài đặt (Windows — Chỉ cần 1 file `.exe`)

1. Mở trang phát hành mới nhất: **[GitHub Releases (Latest)](https://github.com/MareTNight/Chinese-Speaking-Ai-Tutor/releases/latest)**
2. Tải duy nhất tệp **`AI-Chinese-Speaking-Tutor-Setup-x.y.z.exe`**.
3. Nháy đúp để cài đặt 1 chạm (không cần quyền Admin, tự tạo biểu tượng Desktop & Start Menu).
4. Mở ứng dụng → bấm **API Key / Cài đặt** và nhập Gemini API Key miễn phí từ [Google AI Studio](https://aistudio.google.com/apikey).

### Cập nhật lên phiên bản mới (Giữ nguyên 100% dữ liệu cũ)
- **Tự động ngay trong ứng dụng**: Ứng dụng tự kiểm tra bản mới từ GitHub Releases (hoặc bấm **Kiểm tra cập nhật** trong *Cài đặt*) → bấm **Tải cập nhật ngay** → **Khởi động lại & Cập nhật**.
- **Hoặc tải file `.exe` mới chạy đè**: Chỉ cần chạy tệp `AI-Chinese-Speaking-Tutor-Setup-x.y.z.exe` mới nhất, bộ cài sẽ tự cập nhật đè lên phiên bản cũ mà **giữ nguyên toàn bộ API Key, lịch sử trò chuyện, bộ nhớ AI, sổ ôn tập SRS, từ vựng đã lưu và chuỗi ngày học (Streak)**.

---

## Tính năng nổi bật

- **Chấm phát âm & thanh điệu Multimodal Audio (2 bước Nghe mù + Hậu kiểm tất định)**:
  - Gửi trực tiếp sóng âm tới Gemini (`gemini-3.8-flash` mặc định), không qua STT trung gian.
  - Xét đúng quy tắc biến điệu (`你好`, `一`, `不`), soi lỗi thanh điệu, bật hơi (`p, t, k, c, ch, q`), uốn lưỡi (`zh, ch, sh, r`) vs đầu lưỡi (`z, c, s`), và nguyên âm `ü`.
  - Hiển thị `<ruby>` Pinyin, biểu đồ cao độ thanh điệu $F_0$ thời gian thực, hỗ trợ **nhấn giữ `Space`** và hủy ghi âm tức thì (`Esc`).
- **Tra từ kiểu Yomitan (`Shift+Click` / `Shift+Hover`) + Thứ tự nét viết 3-trong-1 (100% Offline)**:
  - Kho từ điển **CC-CEDICT (>124.000 mục từ)** chạy offline hoàn toàn với thuật toán Longest-Match.
  - Xem **cách viết từng chữ Hán (~9.574 chữ offline)**: **Hoạt ảnh nét viết** trên ô Mi-zi-ge (`米字格`), **Bảng thứ tự từng nét (1 → N)** có chấm xanh điểm đặt bút, và **Chế độ tự viết thử (Practice Quiz)** bằng chuột/bút cảm ứng ngay trong popup từ điển & Sổ từ vựng.
- **5 Chế độ luyện tập toàn diện**:
  1. **Shadowing (HSK 1–3 + Tự nhập + AI tạo bài luyện điểm yếu)**
  2. **Luyện nghe & Cặp thanh điệu** (chuẩn `guide.tengu.fi`: 21 cặp thanh điệu + bản đồ nhiệt 4×4 + Nghe mở rộng 3 bước Audio-First → Chữ Hán không Pinyin → Đầy đủ)
  3. **Roleplay Studio** (8 tình huống + AI tạo kịch bản từ văn bản/ảnh/ngẫu nhiên + 3 Nhiệm vụ Praktika + Thẻ ngữ cảnh & ngữ pháp Bunpo)
  4. **Trò chuyện AI bản xứ** (Kafka, Tiểu Mỹ, A Minh, Cô giáo Lâm — bộ nhớ dài hạn có Rollback/Redo/Xóa lượt, gửi ảnh ngữ cảnh, Karaoke Highlighting, giọng Microsoft Edge Neural miễn phí & Fish Audio Voice Kafka)
  5. **Sổ ôn tập Smart SRS & Kho từ vựng CC-CEDICT** + **Ngăn kéo Hỏi nhanh Ngữ pháp Bunpo** + **Bảng Tiến độ / Streak**
- **Song ngữ Tiếng Việt / English (`VI | EN`)** & **Light / Dark Mode** toàn ứng dụng.

---

## Dành cho lập trình viên (Phát triển & Phát hành bản cập nhật)

```bash
# 1. Cài dependencies và tạo dữ liệu offline (CC-CEDICT + 9.574 chữ Hán)
npm install
npm run setup:data

# 2. Chạy kiểm thử
npm run typecheck
npm test

# 3. Chạy bản web dev hoặc đóng gói bộ cài Setup .exe cục bộ
npm run dev
npm run dist:setup

# 4. Phát hành phiên bản mới song song lên GitHub (tự chạy test, tăng version, push tag -> GitHub Actions tự build & đăng file .exe + latest.yml)
npm run release          # tăng patch (vd 1.0.0 -> 1.0.1)
npm run release -- minor # tăng minor (vd 1.0.0 -> 1.1.0)
```

---

## Giấy phép dữ liệu
- **CC-CEDICT**: [Creative Commons Attribution-ShareAlike 4.0 (CC BY-SA 4.0)](https://cc-cedict.org/wiki/)
- **Make Me a Hanzi / HanziWriter Data**: Arphic Public License / LGPL
