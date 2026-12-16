CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(50) PRIMARY KEY,
    username VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(100) NOT NULL,
    display_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'teacher', 'student')),
    status VARCHAR(20) NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'locked', 'inactive')),
    student_code VARCHAR(20),
    teacher_code VARCHAR(20),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ,
    last_login_at TIMESTAMPTZ,
    CONSTRAINT fk_users_student
        FOREIGN KEY (student_code) REFERENCES students(student_code)
        ON DELETE SET NULL,
    CONSTRAINT fk_users_teacher
        FOREIGN KEY (teacher_code) REFERENCES teachers(teacher_code)
        ON DELETE SET NULL
);

INSERT INTO users (
    id, username, password_hash, display_name, email, role, status,
    student_code, teacher_code, created_at, updated_at
) VALUES
    ('USR001', 'admin', '$2a$10$MCoDLM0VH6pV2xQs4XKtZee7V0SEgdyT.2yP.bYLY35UJ3YndbThu', 'Quản trị viên', 'admin@school.edu.vn', 'admin', 'active', NULL, NULL, '2026-01-01T08:00:00.000Z', NULL),
    ('USR002', 'gv001', '$2a$10$ZpclDBKuBCMR7tY9lP680OSEXtcgvwWWselcjx.hmB.LE9A1tq4bu', 'Nguyễn Minh An', 'minhan@university.edu.vn', 'teacher', 'active', NULL, 'GV001', '2026-01-02T08:00:00.000Z', '2026-11-10T09:43:47.006Z'),
    ('USR003', 'gv002', '$2a$10$kgXRWqyaXJDt91JcIdtXUOWOKYdNMp9CbtChCh5VQVP6TEy/Jv4Di', 'Trần Thu Hà', 'thuha@university.edu.vn', 'teacher', 'active', NULL, 'GV002', '2026-01-02T08:30:00.000Z', '2026-11-10T09:43:47.006Z'),
    ('USR004', 'sv001', '$2a$10$30aZ7AoHmKlm/v6CqjtShOCoNxL1WTyjSYosiExkUYf36VvGYdn92', 'Nguyễn Văn An', 'an.nv001@university.edu.vn', 'student', 'active', 'SV001', NULL, '2026-01-03T08:00:00.000Z', '2026-11-10T09:43:47.006Z'),
    ('USR005', 'sv002', '$2a$10$Qs4a.ah5ONVuFyX9GwDeGOmhfzLU688w0ZPCzgXvPQxOD02wQeD7G', 'Trần Thị Bình', 'binh.tt002@university.edu.vn', 'student', 'active', 'SV002', NULL, '2026-01-03T08:30:00.000Z', '2026-11-10T09:43:47.006Z'),
    ('USR006', 'sv003', '$2a$10$TrPoOhaJ5MDZQaSwl1uM9OapfAbsP23i53IPwylAA1t8k4cF5.SB.', 'Lê Hoàng', 'hoang.lh003@university.edu.vn', 'student', 'active', 'SV003', NULL, '2026-01-03T09:00:00.000Z', '2026-11-10T09:43:47.006Z'),
    ('vEWFrL0WBQQ', 'sv005', '$2a$10$KD02s5uzH7.51HiWbb1zeeeENtltzbLxCZgoZ0Z7uYETyeor6E9qe', 'Lý Đình Hiếu', 'hieu.ld005@university.edu.vn', 'student', 'active', 'SV005', NULL, '2026-11-06T06:54:36.977Z', '2026-11-10T09:43:47.006Z'),
    ('WggdQFIwTo4', 'admin1', '$2a$10$fdWXaFrTBPhGrPu6V2ArC.7YhEQztWFau3tSL5N8Ug0Pt8ZVBPVxm', 'Phạm Mo', 'mmmmm@gmial.com', 'admin', 'active', NULL, NULL, '2026-11-10T09:43:00.439Z', '2026-11-10T09:43:47.006Z')
ON CONFLICT (id) DO NOTHING;
