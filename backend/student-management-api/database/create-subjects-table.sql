CREATE TABLE IF NOT EXISTS subjects (
    subject_code VARCHAR(20) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    credits INTEGER NOT NULL CHECK (credits BETWEEN 1 AND 10),
    teacher_code VARCHAR(20)
        REFERENCES teachers (teacher_code)
        ON DELETE SET NULL
);

INSERT INTO subjects (subject_code, name, credits, teacher_code)
VALUES
    ('MH001', 'Lập trình Web', 3, 'GV001'),
    ('MH002', 'Cơ sở dữ liệu', 3, 'GV004'),
    ('MH003', 'Cấu trúc dữ liệu và giải thuật', 4, 'GV002'),
    ('MH004', 'Phân tích thiết kế hệ thống', 3, 'GV003'),
    ('MH005', 'Mạng máy tính', 3, 'GV006'),
    ('MH006', 'An toàn và bảo mật thông tin', 3, 'GV005'),
    ('MH007', 'Trí tuệ nhân tạo', 4, 'GV009'),
    ('MH008', 'Lập trình di động', 3, 'GV001'),
    ('MH009', 'Điện toán đám mây', 3, 'GV008'),
    ('MH010', 'Kỹ thuật lập trình', 4, 'GV003'),
    ('MH011', 'Kiến trúc máy tính', 3, 'GV006'),
    ('MH012', 'Xử lý tín hiệu số', 3, 'GV007')
ON CONFLICT (subject_code) DO NOTHING;
