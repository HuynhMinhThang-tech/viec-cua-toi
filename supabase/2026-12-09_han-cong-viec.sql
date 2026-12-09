-- ============================================================
-- CẬP NHẬT DB — Hạn công việc (ngày giờ kết thúc) + bỏ cơ chế "công việc tồn đọng"
-- Dán toàn bộ nội dung này vào Supabase → SQL Editor → Run.
--
-- QUAN TRỌNG — thứ tự: chạy file này TRƯỚC, rồi mới deploy bản code mới.
-- An toàn khi chạy lại nhiều lần.
-- ============================================================

-- ------------------------------------------------------------
-- 1) THÊM CỘT HẠN CÔNG VIỆC vào bảng tasks
--    due_date : ngày hết hạn (bắt buộc có giá trị — nếu người dùng để trống lúc tạo/sửa
--               việc thì App tự điền "ngày tạo việc" trước khi lưu; cột có default
--               current_date chỉ để phòng hờ khi có dòng được thêm bằng đường khác).
--    due_time : giờ hết hạn trong ngày đó (tuỳ chọn — để trống nghĩa là hạn cả ngày,
--               không chốt giờ cụ thể).
-- ------------------------------------------------------------
alter table tasks add column if not exists due_date date;
alter table tasks add column if not exists due_time time;

-- Việc đã có từ trước (chưa có due_date): lấy luôn ngày tạo làm hạn, đúng quy tắc
-- "để trống = hết hạn trong ngày tạo" mà app áp dụng cho việc mới.
update tasks set due_date = created_at where due_date is null;

alter table tasks alter column due_date set default current_date;
alter table tasks alter column due_date set not null;

create index if not exists idx_tasks_due_date on tasks (due_date);

-- ------------------------------------------------------------
-- GHI CHÚ
-- • Không có cột/bảng nào bị xoá — mục "Công việc tồn đọng" trên Tổng quan chỉ được
--   gỡ khỏi giao diện (App.jsx), không liên quan tới cấu trúc DB nên không cần dọn gì
--   thêm ở đây.
-- • Mục "Lịch" mới trên Tổng quan đọc trực tiếp từ tasks.due_date/due_time (việc) và
--   calendar_events (lịch tự tạo, bảng đã có sẵn) — không cần bảng mới.
-- ------------------------------------------------------------

notify pgrst, 'reload schema';
