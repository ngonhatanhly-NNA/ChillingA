# TASKS.md — Lộ trình xây dựng Web App ChillingA (6 Tasks)

> Ghi chú: Toàn bộ các task phải tuân thủ kiến trúc tách biệt và quy tắc kiểm tra (`npm run build` + `npm test`) trong `GEMINI.md`. Chờ người dùng duyệt kế hoạch trước khi bắt đầu code **Task 1**.

---

## Task 1: Khởi tạo nền tảng & Layout tổng (App Shell + Pomodoro)
- **Trạng thái:** `[x] Hoàn thành`
- **Mục tiêu:** Khởi tạo dự án React + Vite + TypeScript + Tailwind CSS + Vitest với giao diện dark/cozy và bộ khung chuyển đổi tách biệt giữa Study Hub và Arcade Lounge.
- **Công việc chi tiết:**
  - Tạo nhánh làm việc riêng (không push thẳng lên `main`).
  - Khởi tạo dự án Vite + React + TypeScript, cấu hình Tailwind CSS (palette dark/cozy dễ nhìn) và Vitest.
  - Tổ chức sẵn cấu trúc thư mục theo `GEMINI.md` (`src/app/`, `src/modules/study/`, `src/modules/games/`, `src/shared/`).
  - Xây dựng Layout tổng:
    - Sidebar chuyển nhanh giữa **Study Hub** và **Arcade Lounge** (2 khu vực giữ trạng thái tách biệt).
    - Tích hợp **đồng hồ Pomodoro** gọn gàng (Work / Short Break / Long Break, start/pause/reset) dùng chung trên shell.
  - Viết unit test đầu tiên cho logic bộ đếm Pomodoro.
- **Tiêu chí hoàn thành:**
  - `npm run build` và `npm test` chạy pass hoàn toàn (exit code `0`).

---

## Task 2: Xây dựng Study Hub — Quản lý Môn học, Chương, Dạng bài & Tiến độ
- **Trạng thái:** `[x] Hoàn thành`
- **Mục tiêu:** Hoàn thiện phân hệ quản lý học tập cốt lõi với CRUD đầy đủ và lưu trữ bền vững trên `localStorage`.
- **Công việc chi tiết:**
  - Thiết kế data model trong `src/modules/study/models/`: `Subject` (Môn học) -> `Chapter` (Chương) -> `Topic` / `ProblemType` (Dạng bài).
  - Xây dựng các thao tác CRUD cho Môn học, Chương và Dạng bài.
  - Hỗ trợ 3 trạng thái cho từng Dạng bài: `Chưa học`, `Đang ôn`, `Đã vững`.
  - Tính toán và hiển thị **thanh tiến độ %** theo từng Chương và tổng theo từng Môn học.
  - Lưu/đọc toàn bộ cây dữ liệu học tập vào `localStorage` (có dữ liệu mẫu khởi tạo tùy chọn hoặc trạng thái rỗng sạch sẽ).
  - Viết unit test (Vitest) cho logic tính tiến độ % và các thao tác CRUD/state.
- **Tiêu chí hoàn thành:**
  - Thêm/sửa/xóa và đổi trạng thái hoạt động mượt, giữ nguyên dữ liệu sau khi reload.
  - `npm run build` và `npm test` pass 100%.

---

## Task 3: Upload tài liệu theo Chương & Khung phân tích Dạng bài (AI Helper)
- **Trạng thái:** `[x] Hoàn thành`
- **Mục tiêu:** Cho phép đính kèm tài liệu học tập (`.txt`, `.md`, `.pdf`) vào từng chương bằng `IndexedDB` và hỗ trợ phân tích từng dạng bài.
- **Công việc chi tiết:**
  - Xây dựng tầng lưu trữ `IndexedDB` để lưu và truy xuất file tài liệu gắn theo `chapterId`.
  - Xây dựng parser/reader trong `src/modules/study/parser/`:
    - Đọc & render nội dung `.txt` và `.md`.
    - Khung đọc/xem trước `.pdf` (viewer/trích xuất text cơ bản hoặc iframe/object URL an toàn kèm fallback rõ ràng).
  - Xây dựng module `src/modules/study/ai/` và khung hiển thị phân tích từng dạng bài:
    - Sinh prompt chuẩn từ nội dung chương + dạng bài, kèm nút **Copy Prompt** nhanh.
    - Hỗ trợ provider interface (Mock AI phân tích sẵn + tùy chọn kết nối bridge gọi Antigravity CLI cục bộ).
  - Viết unit test (Vitest) cho parser tài liệu (`.txt`, `.md`, metadata `.pdf`) và logic tạo prompt / AI helper.
- **Tiêu chí hoàn thành:**
  - Upload, lưu, mở lại được tài liệu sau khi reload; copy prompt / chạy phân tích dạng bài hoạt động ổn định.
  - `npm run build` và `npm test` pass 100%.

---

## Task 4: Dựng Arcade Lounge & Game 1 — Nông trại thư giãn (Cozy Farm)
- **Trạng thái:** `[x] Hoàn thành`
- **Mục tiêu:** Xây dựng sảnh Arcade Lounge và hoàn thiện mini-game đầu tiên bằng HTML5 Canvas tách biệt engine khỏi React UI.
- **Công việc chi tiết:**
  - Tạo giao diện **Arcade Lounge** cho phép chọn giữa 3 game (`Cozy Farm`, `Pocket Map`, `Tiệm Buffet Viên`).
  - Xây dựng game engine `src/modules/games/farm/` (pure TS logic + Canvas renderer):
    - Lưới ô đất nông trại, chọn hạt giống, trồng cây, tưới nước, tiến trình lớn theo thời gian/tick, thu hoạch và đếm xu/kho đồ.
    - Lưu và khôi phục trạng thái nông trại vào `localStorage`.
  - Viết unit test (Vitest) cho logic ô đất (trồng, tưới, phát triển, thu hoạch, serialization).
- **Tiêu chí hoàn thành:**
  - Chơi mượt trên Canvas, trạng thái nông trại được lưu sau khi thoát/reload.
  - `npm run build` và `npm test` pass 100%.

---

## Task 5: Game 2 — Pocket Map (Khám phá 2D kiểu Pokémon)
- **Trạng thái:** `[x] Hoàn thành`
- **Mục tiêu:** Xây dựng mini-game khám phá bản đồ ô lưới 2D trên HTML5 Canvas với cơ chế gặp thú trong bụi cỏ và lưu bộ sưu tập.
- **Công việc chi tiết:**
  - Xây dựng engine `src/modules/games/pocket_map/`:
    - Bản đồ ô lưới 2D (đường đi, tường/cây chắn va chạm, bụi cỏ cao).
    - Điều khiển nhân vật mượt bằng phím `WASD` hoặc phím mũi tên (kèm nút điều hướng hỗ trợ nếu cần).
    - Khi bước vào bụi cỏ có xác suất gặp sinh vật (encounter), giao diện bắt/thu thập nhẹ nhàng (pure chill).
    - Lưu bộ sưu tập sinh vật (Dex/Collection) và vị trí nhân vật vào `localStorage`.
  - Viết unit test (Vitest) cho di chuyển lưới, kiểm tra va chạm tile, logic encounter và lưu bộ sưu tập.
- **Tiêu chí hoàn thành:**
  - Di chuyển, chặn va chạm chuẩn xác, gặp thú & lưu bộ sưu tập hoạt động ổn định.
  - `npm run build` và `npm test` pass 100%.

---

## Task 6: Game 3 — Tiệm Buffet Viên (Skewer & Buffet Shop) & Kiểm thử tổng thể
- **Trạng thái:** `[x] Hoàn thành`
- **Mục tiêu:** Xây dựng mini-game giả lập bán viên chiên đêm kiểu Việt Nam (Canvas 2D) tách biệt engine khỏi React UI và rà soát toàn bộ build, test, tài liệu dự án.
- **Công việc chi tiết:**
  - Xây dựng engine `src/modules/games/buffet_shop/`:
    - Hệ thống Ngày (`Day 1, Day 2, ...`) kèm cốt truyện mở rộng từ xe đẩy đầu hẻm -> quán mái che -> tiệm đông khách và mục tiêu doanh thu mỗi ngày.
    - Khay chọn 8 loại topping, nồi chiên theo thời gian chín (*Chưa chín -> Chín vàng -> Cháy*), quầy nước chấm & rau ăn kèm.
    - Khách hàng chibi xếp hàng với bong bóng order (combo & Buffet tự chọn), thanh kiên nhẫn, tính độ chính xác, tip & đánh giá sao.
    - Cửa hàng nâng cấp cuối ngày (mở khóa topping mới, mua thêm nồi chiên, nâng tốc độ chiên, trang trí quán) lưu `localStorage`.
  - Viết unit test (Vitest) trong `buffetEngine.test.ts` cho tạo đơn, chiên chín/cháy, đánh giá độ chính xác, tiền & tip, nâng cấp và lưu `localStorage`.
  - Kiểm thử tổng thể toàn bộ ứng dụng, cập nhật `README.md` với hướng dẫn cài đặt, chạy dev, build và test.
- **Tiêu chí hoàn thành:**
  - Toàn bộ unit test của cả Study Hub và 3 game engine đều pass 100% qua `npm test`.
  - `npm run build` thành công không lỗi, sẵn sàng để người dùng review trước khi merge/push.
