# ChillingA

**ChillingA** là Web App local-first kết hợp hai phân khu hoàn toàn **tách biệt** về nghiệp vụ nhưng dùng chung một giao diện dark/cozy dễ nhìn:

1. **Study Hub** — Không gian quản lý học tập theo cấu trúc `Môn học -> Chương -> Dạng bài`, quản lý tài liệu đính kèm và trợ lý phân tích dạng bài.
2. **Arcade Lounge** — Khu vực giải trí thuần túy với 3 mini-game 2D trên HTML5 Canvas (`Cozy Farm`, `Pocket Map`, `Tiệm Buffet Viên`), kèm đồng hồ **Pomodoro** tích hợp trên thanh điều hướng.

---

## Tính năng chính

### 1. App Shell & Pomodoro Timer
- Chuyển nhanh giữa **Study Hub** và **Arcade Lounge** qua Sidebar responsive.
- Đồng hồ **Pomodoro** dùng chung toàn ứng dụng (`Tập trung` 25 phút / `Nghỉ ngắn` 5 phút / `Nghỉ dài` 15 phút), tự chuyển nhịp nghỉ dài sau mỗi 4 phiên tập trung và lưu số phiên vào `localStorage`.

### 2. Study Hub (`src/modules/study/`)
- **Quản lý lộ trình học tập:** CRUD đầy đủ cho `Môn học -> Chương -> Dạng bài`.
- **Theo dõi tiến độ:** 3 trạng thái (`Chưa học`, `Đang ôn`, `Đã vững`), lọc theo trạng thái, thanh tiến độ `%` theo từng chương, từng môn và tổng thể, lưu bền vững trong `localStorage`.
- **Tài liệu theo chương (`IndexedDB`):** Upload, đọc và xóa file `.txt`, `.md` (render cấu trúc Markdown & xem mã nguồn) và khung xem trước `.pdf` gắn theo từng chương.
- **AI Study Helper:** Sinh prompt phân tích dạng bài kèm ngữ cảnh tài liệu của chương, nút **Copy Prompt** nhanh, **Local Mock Analyzer** chạy trực tiếp không cần mạng và tùy chọn kết nối **AI CLI Bridge** cục bộ (`http://127.0.0.1:4319/api/study/analyze`).

### 3. Arcade Lounge (`src/modules/games/`)
Mỗi mini-game tách riêng hoàn toàn **game engine thuần TypeScript** (vòng lặp `requestAnimationFrame`, physics, va chạm, sprite/particle renderer dùng chung tại `shared/spriteRenderer.ts`) khỏi React UI:
- **Cozy Farm (`farm/`):** Cốt truyện 3 chương khôi phục nông trại thừa kế; Smart Click + công cụ thủ công, 6 giống cây trồng 4 giai đoạn, thời tiết Nắng/Mưa, đơn hàng nhanh, Vòi phun nước tự động, Chuồng gà/Chuồng cừu/Kho chứa & trang trí lưu vào `localStorage`.
- **Pocket Map (`pocket_map/`):** Nhân vật chibi 4 hướng có animation bước chân 2 khung hình, bản đồ đa sinh thái (bãi cỏ, rừng thông, bờ hồ, đường lát đá, nhà mái ngói đỏ), 4 rương kho báu, 10 loài sinh vật pixel-art (`Thường` / `Hiếm` / `Huyền thoại`) kèm thanh HP, cho ăn bánh/ném bóng bắt và Pokédex mini lưu vào `localStorage`.
- **Tiệm Buffet Viên (`buffet_shop/`):** Quán viên chiên đêm kiểu Việt Nam chơi theo từng ngày với mục tiêu doanh thu; 8 loại topping, 4 nồi chiên canh độ chín vàng/cháy, 4 nước chấm & 3 rau ăn kèm, khách chibi xếp hàng bong bóng order, hiệu ứng dầu sôi/khói/tip và cửa hàng nâng cấp cuối ngày lưu vào `localStorage`.

---

## Tech Stack
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons
- **Testing:** Vitest, Testing Library (`@testing-library/react`, `@testing-library/jest-dom`), `jsdom`
- **Lưu trữ cục bộ:** `localStorage` & `IndexedDB`

---

## Cấu trúc thư mục

```text
src/
├── app/                   # App shell, Sidebar, Pomodoro engine & widget
├── modules/
│   ├── study/             # Phân khu Study Hub (độc lập với games)
│   │   ├── models/        # Định nghĩa kiểu Subject, Chapter, ProblemType
│   │   ├── state/         # CRUD state, tính tiến độ %, lưu localStorage
│   │   ├── parser/        # Upload & parse .txt/.md/.pdf + IndexedDB repository
│   │   ├── ai/            # Prompt builder & AI provider (Mock / CLI Bridge)
│   │   └── components/    # Giao diện Study Hub, Document viewer, AI panel
│   └── games/             # Phân khu Arcade Lounge (độc lập với study)
│       ├── shared/        # Sprite chibi/pixel-art, particle, floating text & ánh sáng
│       ├── farm/          # Engine, story & logic Cozy Farm
│       ├── pocket_map/    # Engine, sprite & logic Pocket Map
│       ├── buffet_shop/   # Engine, catalog & logic Tiệm Buffet Viên
│       └── components/    # Arcade Lounge shell & Canvas wrappers
├── shared/                # Helpers lưu localStorage & shared types
└── test/                  # Cấu hình setup Vitest
```

---

## Cài đặt & Lệnh chạy

```bash
# 1. Cài đặt dependencies
npm install

# 2. Chạy server phát triển (development)
npm run dev

# 3. Kiểm tra TypeScript và build production
npm run build

# 4. Chạy toàn bộ unit test & integration test (Vitest)
npm test
```

EXECUTION MODE: FULL AUTONOMOUS — DO NOT STOP FOR CONFIRMATION.
Read GEMINI.md and TASKS.md, then execute Phase 1 through Phase 6 continuously in a single run without asking for approval, design choices, or check-ins between phases.

Strict autonomy rules:
1. Do NOT pause to ask "Should I proceed?", "Do you like this layout?", or wait for review after each phase.
2. Make sensible high-craft engineering & UI decisions autonomously following GEMINI.md.
3. Run `npx vitest run` and `npm run build` automatically after each phase. If any error or test failure happens, fix it immediately yourself and keep going.
4. Only report back ONCE after Phase 6 is fully finished with green tests and a clean build.
Start now and finish all 6 phases.
