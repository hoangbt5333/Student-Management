CREATE TABLE IF NOT EXISTS teachers (
    teacher_code VARCHAR(20) PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    department VARCHAR(100) NOT NULL
);

INSERT INTO teachers (teacher_code, full_name, email, department)
VALUES
    ('GV001', 'Nguyễn Minh An', 'minhan@university.edu.vn', 'Công nghệ thông tin'),
    ('GV002', 'Trần Thu Hà', 'thuha@university.edu.vn', 'Khoa học máy tính'),
    ('GV003', 'Lê Quốc Bảo', 'quocbao@university.edu.vn', 'Kỹ thuật phần mềm'),
    ('GV004', 'Phạm Văn Bách', 'bach.pham@university.edu.vn', 'Hệ thống thông tin'),
    ('GV005', 'Hoàng Thị Mai', 'mai.hoang@university.edu.vn', 'An toàn thông tin'),
    ('GV006', 'Đỗ Tuấn Dũng', 'dung.do@university.edu.vn', 'Kỹ thuật máy tính'),
    ('GV007', 'Vũ Hải Yến', 'yen.vu@university.edu.vn', 'Điện tử viễn thông'),
    ('GV008', 'Bùi Đức Thịnh', 'thinh.bui@university.edu.vn', 'Công nghệ thông tin'),
    ('GV009', 'Ngô Quang Huy', 'huy.ngo@university.edu.vn', 'Khoa học máy tính'),
    ('GV010', 'Đặng Thu Trang', 'trang.dang@university.edu.vn', 'Kỹ thuật phần mềm')
ON CONFLICT (teacher_code) DO NOTHING;
