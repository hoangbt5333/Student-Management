# Quy chuẩn Dự án & Luật Chung — {{PROJECT_NAME}}

> Nguồn sự thật duy nhất: `docs/AGENT_RULES.md`. Cấu hình dự án (bao gồm `project.base_branch = "{{BASE_BRANCH}}"`) được đọc từ `project.config.json`.
> Không sửa trực tiếp các tệp được sinh tự động (`CLAUDE.md`, `GEMINI.md`, `.claude/agents/*`, `.agents/agents/*`, 7 skill chung trong `.claude/skills/*` và `.agents/skills/*`); hãy sửa nguồn gốc rồi chạy `pnpm run sync:agents`.

---

## 1. Tổng quan dự án & Lệnh chuẩn (`pnpm`)

- `pnpm start` — chạy Angular dev server tại `http://localhost:4200` cùng `json-server` tại cổng `3001`.
- `pnpm run build` — build production (bao gồm cả cấu hình server/SSR).
- `pnpm run watch` — rebuild liên tục ở chế độ development.
- `pnpm run test:ci` — lệnh chạy test chuẩn (non-watch), xuất kết quả ra console và ghi báo cáo JSON vào `artifacts/test-results.json`.
  - Chạy một tệp spec cụ thể: `pnpm run test:ci -- --include='<path-to-spec>'`
- `pnpm run lint` — kiểm tra chất lượng mã nguồn bằng ESLint & Angular-ESLint.
- `pnpm run check:arch` — kiểm tra ranh giới kiến trúc Explicit Layering.
- `pnpm run validate` — kiểm định tự động nhanh (`sync:check` + `check:arch` + `lint` + `tsc --noEmit` + `test:ci`).
  - Chạy kèm spec: `pnpm run validate -- --spec='<path-to-spec>'`
- `pnpm run verify` — kiểm định đầy đủ (`check:arch` + `lint` + `build` + `test:ci`).
- `pnpm run serve:ssr:user-management` — phục vụ bản build SSR (mặc định cổng `4000`, tùy chỉnh qua biến `PORT`).
- `pnpm run sync:agents` / `pnpm run sync:check` — đồng bộ hoặc kiểm tra lệch cấu hình giữa Claude Code và Antigravity.
- `pnpm run check:commit` — kiểm tra commit message theo chuẩn Conventional Commits.

Ứng dụng sử dụng Angular 22 standalone với Server-Side Rendering (SSR), NgRx SignalStore (`@ngrx/signals`), Vitest và mock REST API trên `http://localhost:3001`.

---

## 2. Kiến trúc dự án (Explicit Layering 4 tầng)

Dự án áp dụng mô hình phân tầng đơn hướng nghiêm ngặt (được kiểm soát tự động bằng `pnpm run check:arch`):

```text
Page / Component ──> Facade ──> Store (SignalStore) ──> Service (HttpClient) ──> REST API
```

### Cấu trúc thư mục chuẩn (`src/app/features/<feature>/`)
- `pages/`: (Tùy chọn/Khuyến nghị cho feature có routing) Routed / Container components gắn với `<feature>.routes.ts` (điều phối layout, nhận URL params, inject Facade).
- `components/`: UI components / Dumb widgets nội bộ (Standalone Components, Signal-based reactivity, control flow `@if`, `@for`; nhận data qua `input()`, phát event qua `output()`).
- `facades/`: `<feature>.facade.ts` (điều phối nghiệp vụ, cung cấp Signals và action cho components/pages).
- `models/`: `<feature>.model.ts` (TypeScript interfaces/types dữ liệu thuần túy).
- `services/`: `<feature>.service.ts` (thực hiện HTTP REST API calls qua Angular `HttpClient`).
- `store/`: `<feature>.store.ts` (quản lý feature state và side-effects bằng `@ngrx/signals`).
- `<feature>.routes.ts`: Cấu hình routing của feature (ưu tiên trỏ tới `pages/`).
- Shared code: Nằm trong `src/app/shared/` (`utils/`, `components/`, `directives/`, `styles/`).

### Ranh giới kiến trúc bắt buộc (Strict Boundary Rules)
1. **Page / Component**: CHỈ ĐƯỢC inject và gọi **Facade**. TUYỆT ĐỐI KHÔNG import hoặc gọi trực tiếp `services/`, `store/` hoặc `HttpClient`. `components/` không được import `pages/`.
2. **Facade**: Điều phối giữa Store và Service. Không inject `HttpClient` trực tiếp. Không import Component hay Page.
3. **Store**: Dùng `signalStore`. Không phụ thuộc vào Component, Page hay Facade.
4. **Service**: Chỉ giao tiếp REST API. Không phụ thuộc vào Component, Page, Facade hay Store.

*(Chi tiết kiến trúc xem tại `{{SKILLS_DIR}}/project-architecture/SKILL.md`.)*

---

## 3. Quy trình làm việc (Workflow Modes)

### Chế độ 1: Trực tiếp / Single-Agent (MẶC ĐỊNH)
- **Áp dụng:** Bug fix, refactor, thêm tính năng vừa/nhỏ, viết test, chuẩn hóa UI hoặc mọi yêu cầu không chỉ định Multi-Agent.
- **Nguyên tắc:**
  1. Đọc hiểu mã nguồn trước khi sửa, áp dụng skill phù hợp trong `{{SKILLS_DIR}}/`.
  2. Tuân thủ nghiêm ngặt kiến trúc Explicit Layering 4 tầng ở Mục 2.
  3. Chạy kiểm định tự động (`pnpm run validate -- --spec='<path-to-spec>'` hoặc `pnpm run verify`).
  4. **Commit cục bộ chuẩn hóa:** Sau khi kiểm định đạt, stage các tệp liên quan, kiểm tra thông điệp bằng `node scripts/check-commit-msg.mjs --msg "<message>"` (hoặc hook `commit-msg`) và tạo commit cục bộ theo Conventional Commits. TUYỆT ĐỐI KHÔNG tự ý `git push`.
  5. Giữ working tree sạch và báo cáo kết quả kèm bằng chứng test + commit hash.

### Chế độ 2: Multi-Agent Workflow Chuẩn (Quy trình 8 bước)
- **Kích hoạt khi:** Người dùng yêu cầu rõ ràng (*"dùng orchestrator"*, *"chạy multi-agent"*, *"quy trình 8 bước"*, *"dùng architect/coder/reviewer"*) hoặc người dùng đồng ý đề xuất Multi-Agent cho task lớn.
- **Nhánh cơ sở (`base_branch`):** Đọc động từ `project.config.json` (`project.base_branch`, hiện tại là `{{BASE_BRANCH}}`). Không tự ghi cứng nhánh khác.
- **Model theo vai trò:** Đọc từ `project.config.json` (`models.<role>`) cho `architect`, `coder`, `reviewer`, `release`, `documentation`.
- **8 bước chuẩn:**
  1. **Tiếp nhận & Ủy quyền tức thì (Coordinator):** Không tự đọc sâu codebase hay tự sửa code; ủy quyền ngay cho `architect`.
  2. **Kiến trúc, DAG & Task Brief (`architect`):** Khảo sát read-only, lập Acceptance Criteria (`[ ] AC-1...`), phân rã `tasks.json` với `owned_files` không chồng chéo và chạy `node orchestrator/cli.mjs check --tasks tasks.json`.
  3. **Phê duyệt & Khởi tạo Execution:** Trình kế hoạch cho người dùng duyệt; khi được duyệt chạy `node orchestrator/cli.mjs init --exec <id> --tasks tasks.json` (tạo `state/<id>.json` và nhánh `integration/<id>` từ `project.base_branch` trong `project.config.json`).
  4. **Khởi chạy Coder & Worktree cô lập:** Gọi `node orchestrator/cli.mjs next --exec <id>`, tạo worktree `node orchestrator/cli.mjs worktree <task_id> --exec <id>` (`../wt/<task_id>`), kích hoạt song song các Coder độc lập (tối đa `limits.max_parallel` trong `project.config.json`). Coder chỉ sửa `owned_files`.
  5. **Coder Completion Gate & Handoff:** Coder commit trên nhánh task, chạy `node orchestrator/validate.mjs <task_id> ../wt/<task_id> --exec <id> --base integration/<id>`, và ghi `.task-report.json` (`result: "READY_FOR_REVIEW"`).
  6. **Thẩm định Độc lập (`reviewer`):** Coordinator chạy `node orchestrator/cli.mjs report-check <task_id> --exec <id>`, gọi `reviewer` audit diff theo AC, rồi ghi `node orchestrator/cli.mjs review-record <task_id> --exec <id> --verdict APPROVED|CHANGES_REQUESTED`.
  7. **Tích hợp Tự động (Integration Gate):** Coordinator chạy `node orchestrator/cli.mjs integrate <task_id> --exec <id> --clean-worktree`.
  8. **Báo cáo Tổng kết & Phát hành:** Chạy `node orchestrator/cli.mjs report --exec <id> --format markdown`. Chỉ merge `integration/<id>` vào `project.base_branch` (`{{BASE_BRANCH}}`) hoặc `git push` khi người dùng phê duyệt trực tiếp.

---

## 4. Quy ước Commit & Bảo mật

- **Conventional Commits:** `<type>(<scope>): <description>` với `type` thuộc `feat | fix | refactor | style | test | chore | docs | ci | build | perf`, tiêu đề ≤ 100 ký tự. Kiểm chứng tự động bằng `scripts/check-commit-msg.mjs` (`pnpm run check:commit`).
- **Bảo mật (Fail-Closed):** Không đọc hoặc ghi `.env*` và `**/*.pem` (`security.deny_read` trong `project.config.json`), không sửa thủ công `.git/`, `.claude/`, `.agents/`, `orchestrator/`, `state/`, `logs/`, `project.config.json` khi đang chạy task worktree. Không chạy `git push`, `git reset --hard`, `git clean -f`, hoặc xóa nhánh khi chưa có phê duyệt trực tiếp của con người.
