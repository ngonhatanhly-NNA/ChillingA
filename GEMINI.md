# GEMINI.md — Kiến trúc & Quy tắc làm việc cho dự án ChillingA

## 1. Tổng quan dự án
- **ChillingA** là một Web App gồm **2 phân khu hoàn toàn TÁCH BIỆT** về nghiệp vụ và module nhưng dùng chung một giao diện hiện đại (dark/cozy, dịu mắt):
  1. **Study Hub**: Quản lý học tập theo cấu trúc `Môn học -> Chương -> Dạng bài`, quản lý tài liệu đính kèm và phân tích dạng bài.
  2. **Arcade Lounge**: Không gian giải trí thuần túy với các mini-game 2D trên HTML5 Canvas (`Cozy Farm`, `Pocket Map`, `Tiệm Buffet Viên`).

## 2. Tech Stack & Lưu trữ
- **Frontend:** React + Vite + TypeScript + Tailwind CSS (giao diện dark/cozy dễ nhìn).
- **Testing:** Vitest (unit test bắt buộc cho mọi logic lõi).
- **Lưu trữ cục bộ (Local-first):**
  - `localStorage`: Lưu dữ liệu học tập (môn học, chương, dạng bài, tiến độ), cấu hình Pomodoro và save state của từng mini-game.
  - `IndexedDB`: Lưu trữ file tài liệu người dùng upload (`.md`, `.txt`, `.pdf`) gắn theo từng chương.

## 3. Kiến trúc thư mục bắt buộc
Tách biệt hoàn toàn logic học tập, game engine 2D và lớp hiển thị React:

```text
src/
├── app/                   # Layout tổng, Sidebar chuyển khu vực, Pomodoro timer, theme
├── modules/
│   ├── study/             # Phân khu Study Hub (độc lập với games)
│   │   ├── models/        # Kiểu dữ liệu Môn học, Chương, Dạng bài, Tài liệu
│   │   ├── state/         # Logic CRUD, tính tiến độ %, lưu localStorage
│   │   ├── parser/        # Upload & parse tài liệu (.md, .txt, khung đọc .pdf) + IndexedDB
│   │   ├── ai/            # AI Helper sinh tóm tắt/giải thích dạng bài (copy prompt, mock provider, hoặc bridge Antigravity CLI cục bộ)
│   │   └── components/    # UI của Study Hub
│   └── games/             # Phân khu Arcade Lounge (độc lập với study)
│       ├── farm/          # Engine & Canvas renderer cho Cozy Farm
│       ├── pocket_map/    # Engine & Canvas renderer cho Pocket Map (kiểu Pokémon)
│       ├── buffet_shop/   # Engine & Canvas renderer cho Tiệm Buffet Viên
│       └── components/    # Arcade Lounge shell & Canvas wrapper
└── shared/                # Components dùng chung, storage helpers, types chung
```

### Nguyên tắc tách biệt Game Engine & React UI
- Các mini-game trong `src/modules/games/` (`farm`, `pocket_map`, `buffet_shop`) phải tách riêng **game engine thuần TypeScript** (game loop `requestAnimationFrame`, state, physics, collision, input handling) khỏi React UI.
- React component chỉ chịu trách nhiệm mount `<canvas>`, gắn/gỡ lifecycle của engine, và hiển thị HUD/nút điều khiển bên ngoài.

## 4. Quy tắc chất lượng & quy trình làm việc bắt buộc

1. **Unit test bắt buộc cho logic lõi**
   - Mọi logic lõi — bao gồm: tính tiến độ học & CRUD state, parser tài liệu, logic va chạm / physics / vòng lặp trạng thái của game — **bắt buộc phải có unit test bằng Vitest**.

2. **Bắt buộc chạy `npm run build` và `npm test` sau mỗi task**
   - Sau khi hoàn thành bất kỳ tính năng hoặc task nào, **phải** chạy đầy đủ `npm run build` và `npm test` (cùng lint/typecheck nếu có cấu hình).
   - Chỉ coi là hoàn thành khi tất cả các lệnh kiểm tra đều thoát với mã `0` (pass 100%), không bỏ qua hoặc giảm nhẹ assertion.

3. **Dừng lại nếu sửa lỗi quá 3 lần vẫn fail (`BLOCKED.md`)**
   - Nếu gặp lỗi (build, test, lint hoặc runtime) và đã thử sửa **quá 3 lần** nhưng vẫn thất bại:
     - **DỪNG LẠI NGAY**, không tiếp tục sửa thử lặp đi lặp lại.
     - Tạo hoặc cập nhật file `BLOCKED.md` tại thư mục gốc với đầy đủ thông tin:
       - Task / tính năng đang thực hiện.
       - Thông báo lỗi cụ thể (log/output).
       - Tóm tắt 3+ hướng đã thử và kết quả từng lần.
       - Nhận định nguyên nhân gốc rễ và đề xuất hướng giải quyết cần người dùng quyết định.
     - Thông báo ngay cho người dùng để chờ hướng dẫn.

4. **Quy tắc Git & kiểm duyệt lộ trình**
   - **CẤM** tự ý chạy `git push origin main` hoặc push thẳng lên nhánh `main` khi chưa có yêu cầu/xác nhận rõ ràng từ người dùng. Làm việc trên nhánh riêng (ví dụ `feat/task-1-setup`) hoặc giữ ở local chờ duyệt.
   - Thực hiện tuần tự từng task theo `TASKS.md`, cập nhật trạng thái sau khi pass kiểm tra, và dừng lại khi được yêu cầu duyệt.
