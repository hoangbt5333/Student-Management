---
name: orchestrator
description: >-
  CHỈ DÙNG KHI người dùng yêu cầu rõ ràng ("dùng orchestrator", "chạy multi-agent", "dùng subagent")
  hoặc khi người dùng đã phê duyệt đề xuất chạy Multi-Agent cho các task lớn phức tạp.
  Tuyệt đối KHÔNG tự động kích hoạt cho các yêu cầu thông thường (dùng Chế độ trực tiếp mặc định).
---

# Antigravity Orchestrator Skill

Skill này hướng dẫn **Antigravity Main Agent (Coordinator / Nhạc trưởng)** điều phối một nhóm các tác nhân chuyên biệt (**Architect Subagent**, **Coder Subagents**, **Reviewer Subagents**) thông qua công cụ dòng lệnh `orchestrator/cli.mjs`.

> [!IMPORTANT]
> **Điều kiện áp dụng:**
> Skill này và vai trò "Coordinator / Pure Orchestrator" CHỈ được áp dụng khi người dùng yêu cầu rõ ràng hoặc đồng ý dùng quy trình Multi-Agent.
> Với các tác vụ thông thường, Main Agent hoạt động ở **Chế độ trực tiếp (Direct Mode)**, tự đọc code và tự sửa file mà không kích hoạt skill này.

---

## 1. Kiến trúc phân vai chuẩn (Separation of Concerns)

* **Coordinator (Main Agent / Pure Orchestrator)**:
  * **Không kiêm nhiệm vai trò chuyên môn**: KHÔNG tự đọc mã nguồn để viết code, KHÔNG tự phân tích kiến trúc để viết task.
  * **Ủy quyền (Delegate)**:
    * Khi cần lập kế hoạch: Ủy quyền cho **Architect Subagent**.
    * Khi cần viết code: Ủy quyền cho **Coder Subagent**.
    * Khi cần đánh giá: Ủy quyền cho **Reviewer Subagent**.
  * Quản trị State Machine (`state/<exec_id>.json`), quản lý Git worktrees, kích hoạt validation gate và tích hợp (`integrate`).
* **Architect (Subagent chuyên trách)**:
  * Được Coordinator kích hoạt bằng `invoke_subagent` (`TypeName: "self"`, `Role: "Architect"`, `Model`: đọc `models.architect.antigravity` trong `project.config.json`).
  * **Lưu ý nạp Agent Prompt (BẮT BUỘC):** Antigravity `invoke_subagent` KHÔNG tự nạp file `.agents/agents/*.md`. Coordinator phải đọc `.agents/agents/architect.md` và nhúng toàn bộ quy tắc vai trò vào `Prompt`.
  * Hoạt động trong context sạch (Read-only), khảo sát codebase (Angular Explicit Layering, consumers, dependencies).
  * Phân rã mục tiêu thành các Task độc lập trong đồ thị DAG (`tasks.json`).
  * Phân chia `owned_files` không chồng chéo để tối ưu cho việc thực thi song song.
  * Tự động kiểm chứng kế hoạch bằng `node orchestrator/cli.mjs check --tasks tasks.json`.
  * Trả về kết quả `tasks.json` cho Coordinator.
* **Coder (Subagent chuyên trách)**:
  * Được Coordinator kích hoạt bằng `invoke_subagent` (`TypeName: "self"`, `Role: "Coder <TASK-ID>"`, `Model`: đọc `models.coder.antigravity` trong `project.config.json`). Coordinator nhúng `.agents/agents/coder.md` + Task Brief vào `Prompt`.
  * Chỉ sửa code trong phạm vi thư mục worktree `../wt/<TASK-ID>` và danh sách `owned_files`.
  * Trước khi kết thúc, phải tạo file `.task-report.json` với `result: "READY_FOR_REVIEW"`.
  * Vì Antigravity không có sự kiện hook `SubagentStop`, ngay khi nhận kết quả từ Coder subagent, Coordinator BẮT BUỘC chạy `node orchestrator/cli.mjs report-check <TASK-ID> --exec <EXEC-ID>` để kiểm tra báo cáo bàn giao thay cho `SubagentStop`.
* **Reviewer (Subagent chuyên trách)**:
  * Được Coordinator kích hoạt bằng `invoke_subagent` (`TypeName: "self"`, `Role: "Reviewer <TASK-ID>"`, `Model`: đọc `models.reviewer.antigravity` trong `project.config.json`). Coordinator nhúng `.agents/agents/reviewer.md` vào `Prompt`.
  * Đánh giá độc lập `git diff` so với tiêu chí nghiệm thu (AC).
  * Trả về kết luận `APPROVED` hoặc `CHANGES_REQUESTED`.

---

## 2. Nguyên tắc Song song hóa (Parallel Dispatching) - BẮT BUỘC

> [!IMPORTANT]
> **Tuyệt đối KHÔNG chạy tuần tự từng task nếu có nhiều task độc lập sẵn sàng!**
> Hệ thống hỗ trợ chạy song song tối đa theo `limits.max_parallel` (mặc định 3 task cùng lúc).

Khi lệnh `node orchestrator/cli.mjs next --exec <id>` trả về mảng `ready`:
```json
{
  "ready": ["TASK-001", "TASK-002"],
  "deadlock": false
}
```

Nếu mảng `ready` có từ 2 Task trở lên:
1. **Khởi tạo Worktree hàng loạt**:
   Chạy lệnh tạo worktree cho **TẤT CẢ** các task trong `ready`:
   ```powershell
   node orchestrator/cli.mjs worktree TASK-001 --exec <id>
   node orchestrator/cli.mjs brief TASK-001 --exec <id>
   node orchestrator/cli.mjs worktree TASK-002 --exec <id>
   node orchestrator/cli.mjs brief TASK-002 --exec <id>
   ```
2. **Kích hoạt Subagents ĐỒNG THỜI (Batch Tool Calling)**:
   Gọi công cụ `invoke_subagent` cho `TASK-001` VÀ gọi tiếp `invoke_subagent` cho `TASK-002` trong cùng một lượt xử lý.
   * **KHÔNG ĐƯỢC CHỜ** Task 1 hoàn thành mới khởi tạo Task 2!
   * Sau khi đã phát lệnh `invoke_subagent` cho tất cả task trong `ready`, Coordinator dừng gọi tool và kết thúc lượt để chờ tin nhắn hoàn thành từ các Subagents (Reactive Wakeup).

---

## 3. Quy trình điều phối chi tiết từng bước

### Bước 0: Ủy quyền cho Architect Subagent (Architect Phase)
Khi đã xác định thực thi theo Chế độ Multi-Agent Orchestrator và chưa có `tasks.json`:
1. Coordinator **TUYỆT ĐỐI KHÔNG TỰ MÌNH KHẢO SÁT TOÀN BỘ CODE** (tránh làm phình context window của phiên chính).
2. Coordinator đọc `project.config.json` (`models.architect.antigravity`) và `.agents/agents/architect.md`, rồi gọi `invoke_subagent`:
   * **TypeName**: `"self"`
   * **Role**: `"Architect"`
   * **Model**: giá trị từ `project.config.json` (`models.architect.antigravity`) — không để mặc định `inherit`
   * **Prompt**: Nhúng đầy đủ quy tắc từ `.agents/agents/architect.md` cùng yêu cầu của người dùng, yêu cầu:
     1. Khảo sát codebase (read-only), xác định ranh giới kiến trúc và consumers.
     2. Thiết kế đồ thị DAG và phân chia `owned_files` cô lập để tối đa hóa khả năng chạy song song.
     3. Tạo/cập nhật file `tasks.json` theo đúng schema.
     4. Chạy `node orchestrator/cli.mjs check --tasks tasks.json` kiểm tra đạt 0 lỗi, 0 xung đột.
     5. Báo cáo lại cấu trúc task hoàn chỉnh cho Coordinator.
3. Khi Architect Subagent hoàn thành và trả về kế hoạch, Coordinator trình tóm tắt kế hoạch cho người dùng và xin xác nhận để bắt đầu Bước 1.

### Bước 1: Khởi tạo phiên thực thi
Khởi tạo phiên điều phối (ví dụ `EXEC-001`):
```powershell
node orchestrator/cli.mjs init --exec EXEC-001 --tasks tasks.json
```

### Bước 2: Lấy toàn bộ Task sẵn sàng & Khởi chạy song song
1. Lấy danh sách task sẵn sàng:
   ```powershell
   node orchestrator/cli.mjs next --exec EXEC-001
   ```
2. Với **mỗi task** trong mảng `ready`:
   * Tạo worktree: `node orchestrator/cli.mjs worktree <TASK-ID> --exec EXEC-001`
   * Lấy task brief: `node orchestrator/cli.mjs brief <TASK-ID> --exec EXEC-001`
   * Đọc `.agents/agents/coder.md` và `models.coder.antigravity` trong `project.config.json`, gọi `invoke_subagent`:
     * **TypeName**: `"self"`
     * **Role**: `"Coder <TASK-ID>"`
     * **Model**: giá trị từ `project.config.json` (`models.coder.antigravity`)
     * **Prompt**: Nhúng đầy đủ Task Brief và nội dung `.agents/agents/coder.md`, chỉ định rõ đường dẫn worktree `../wt/<TASK-ID>`, danh sách `owned_files`, và yêu cầu tạo `.task-report.json`.
3. Dừng lượt gọi tool và chờ các Coder Subagents làm việc song song trong nền.

### Bước 3: Xử lý bất đồng bộ khi từng Task hoàn thành
Khi nhận được tin nhắn báo hoàn thành từ bất kỳ Coder Subagent nào:
1. **Chạy Coder Gate cho Task đó**:
   ```powershell
   node orchestrator/validate.mjs <TASK-ID> ../wt/<TASK-ID> --exec EXEC-001 --base integration/EXEC-001
   node orchestrator/cli.mjs report-check <TASK-ID> --exec EXEC-001
   ```
   * Nếu FAIL: Gửi `send_message` cho Subagent đó yêu cầu sửa lại.
2. **Reviewer Gate cho Task đó**:
   Đọc `.agents/agents/reviewer.md` và `models.reviewer.antigravity` trong `project.config.json`, gọi `invoke_subagent` (`TypeName: "self"`, `Role: "Reviewer <TASK-ID>"`, `Model: models.reviewer.antigravity`, `Prompt` nhúng nội dung `.agents/agents/reviewer.md`). Khi Reviewer kết luận `APPROVED`:
   ```powershell
   node orchestrator/cli.mjs review-record <TASK-ID> --exec EXEC-001 --verdict APPROVED
   ```
3. **Tích hợp Task đó vào nhánh integration**:
   ```powershell
   node orchestrator/cli.mjs integrate <TASK-ID> --exec EXEC-001 --clean-worktree
   ```
4. **Lấp đầy slot trống ngay lập tức**:
   Sau khi tích hợp xong 1 task, gọi lại:
   ```powershell
   node orchestrator/cli.mjs next --exec EXEC-001
   ```
   Nếu có Task mới đủ điều kiện (do dependency đã hoàn thành hoặc còn slot trống): Lập tức tạo worktree và gọi Coder Subagent cho task mới đó!

### Bước 4: Hoàn tất & Xuất báo cáo tổng kết
Khi tất cả Task đã `completed`:
```powershell
node orchestrator/cli.mjs report --exec EXEC-001 --format markdown
```

---

## 4. Xử lý sự cố & Phục hồi (Recovery)
Nếu quá trình điều phối bị ngắt quãng:
```powershell
node orchestrator/cli.mjs recover --exec EXEC-001
```
Hệ thống sẽ đối chiếu 5 nguồn sự thật để phục hồi trạng thái chính xác cho từng task độc lập.
