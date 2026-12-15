CREATE TABLE IF NOT EXISTS classes (
    class_code VARCHAR(20) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    department VARCHAR(100) NOT NULL,
    academic_year VARCHAR(9) NOT NULL
);

INSERT INTO classes (class_code, name, department, academic_year)
VALUES
    ('CLS001', 'CNTT-K68-01', 'Công nghệ thông tin', '2025-2026'),
    ('CLS002', 'CNTT-K68-02', 'Công nghệ thông tin', '2025-2026'),
    ('CLS003', 'KHMT-K68-01', 'Khoa học máy tính', '2025-2026'),
    ('CLS004', 'KHMT-K68-02', 'Khoa học máy tính', '2025-2026'),
    ('CLS005', 'KTPM-K68-01', 'Kỹ thuật phần mềm', '2025-2026'),
    ('CLS006', 'KTPM-K68-02', 'Kỹ thuật phần mềm', '2025-2026'),
    ('CLS007', 'KTMT-K68-01', 'Kỹ thuật máy tính', '2025-2026'),
    ('CLS008', 'HTTT-K68-01', 'Hệ thống thông tin', '2025-2026'),
    ('CLS009', 'ATTT-K68-01', 'An toàn thông tin', '2025-2026'),
    ('CLS010', 'DTVT-K68-01', 'Điện tử viễn thông', '2025-2026')
ON CONFLICT (class_code) DO NOTHING;
