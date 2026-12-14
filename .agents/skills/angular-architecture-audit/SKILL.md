---
name: angular-architecture-audit
description: Audit kiến trúc dự án Angular dùng NgRx (Store hoặc SignalStore) - cấu trúc thư mục, dependency giữa feature, state ownership, component, data flow - rồi xuất báo cáo và kế hoạch refactor. Dùng khi người dùng yêu cầu audit, review kiến trúc, tìm coupling, tìm nợ kỹ thuật hoặc lập kế hoạch refactor Angular, kể cả khi không nói chữ "audit".
---

# Angular Architecture Audit

## Giới hạn
- Chỉ đọc mã nguồn. Không sửa, di chuyển, xóa file, không cài package.
- File duy nhất được tạo là `docs/audit/angular-audit-<YYYY-MM-DD>.md`.
- Kế hoạch refactor chỉ là đề xuất, không tự thực hiện.
- Mỗi phát hiện phải có bằng chứng `đường/dẫn:dòng`. Chưa chắc thì ghi vào "Cần xác nhận".

## Quy trình (làm theo thứ tự)

### 1. Inventory
Đọc `package.json`, `angular.json` (hoặc `project.json`), `tsconfig*.json` để biết phiên bản Angular, NgRx và path alias. Liệt kê feature, component, service, store, route. Nếu người dùng chỉ định phạm vi thì chỉ audit phạm vi đó. Dự án lớn: làm từng feature và ghi rõ phần chưa đọc.

### 2. Dependency Mapping
Lập bảng import giữa các feature (từ -> đến, symbol, mục đích). Tìm cả vòng phụ thuộc.

### 3. State Mapping
Lập bảng: state | loại (source/derived) | owner | nơi ghi | nơi đọc | scope (root/route/component).
- Store cổ điển: xem actions, reducers, selectors, effects, `provideState`.
- SignalStore: xem `withState`, `withEntities`, `withComputed`, `withMethods`, `patchState`, `providedIn` và `providers`.

### 4. Problem Identification

**Thư mục**
- Feature ôm quá nhiều trách nhiệm, file sai vị trí, thư mục không rõ trách nhiệm.
- Business logic trong `shared`; service chỉ một feature dùng nhưng đặt ở `core`.
- Không bắt mọi feature có cấu trúc giống nhau.

**Dependency**
Với mỗi dependency chéo, hỏi: feature có cần toàn bộ store không, hay chỉ một phần dữ liệu (ví dụ Student chỉ cần danh sách lớp cho form)? Có thể dùng public query API nhỏ hơn không? Có đang phụ thuộc vào implementation bên trong không? Phân loại: hợp lệ / không cần thiết, kèm lý do.

**State**
- Hai feature cùng sửa một danh sách.
- Đọc trực tiếp state/Signal/selector nội bộ của feature khác.
- Derived state bị lưu thành source state.
- State đặt ở root chỉ để chia sẻ cho tiện.

**Component**
- Gọi API trực tiếp, xử lý nghiệp vụ, quản lý nhiều state không liên quan.
- Truy cập state nội bộ của feature khác, input/output không rõ.
- Vừa hiển thị dữ liệu vừa điều phối cả trang.

**Data flow**
- API gọi ở đâu, loading quản lý ở đâu, lỗi xử lý ở tầng nào.
- Sau khi xóa/sửa thành công, danh sách và cache liên quan cập nhật thế nào.
- Nơi nào còn giữ bản sao dữ liệu cũ.
- NgRx: lỗi trong effect/`rxMethod` có làm chết stream không; chọn `switchMap`/`concatMap`/`exhaustMap` có đúng không; subscribe thủ công có được hủy không.

### 5. Prioritization
- Rủi ro: Cao (sai dữ liệu, lỗi người dùng thấy), Trung bình (khó thay đổi, dễ sinh lỗi), Thấp (nhất quán, dễ đọc).
- Chi phí: S (1-2 file), M (một feature), L (nhiều feature).
- Thứ tự: rủi ro cao trước; cùng rủi ro thì chi phí thấp trước.

### 6. Refactoring Plan
Mỗi bước phải nhỏ, độc lập, kiểm tra được. Ghi: vấn đề giải quyết, file bị ảnh hưởng, thay đổi, cách kiểm tra (build, test, thao tác tay), bước phụ thuộc. Nếu thiếu test cho vùng sắp sửa, đề xuất viết test trước.

## Mẫu báo cáo
1. Tóm tắt: phạm vi, 3 vấn đề quan trọng nhất, phần chưa kiểm tra
2. Inventory
3. Bản đồ dependency
4. Bảng state
5. Phát hiện: `ID | Nhóm | Vấn đề | Bằng chứng | Ảnh hưởng | Rủi ro | Chi phí`
6. Kế hoạch refactor
7. Cần xác nhận

Không tạo phát hiện cho đủ mục. Nhóm nào không có vấn đề thì ghi "Không phát hiện".