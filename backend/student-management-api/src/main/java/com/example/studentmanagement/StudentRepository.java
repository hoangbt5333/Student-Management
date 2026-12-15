package com.example.studentmanagement;

import org.springframework.data.jpa.repository.JpaRepository;

public interface StudentRepository extends JpaRepository<Student, Long> {

    boolean existsByClassId(String classId);

    boolean existsByStudentCode(String studentCode);

    boolean existsByEmail(String email);

    boolean existsByStudentCodeAndIdNot(String studentCode, Long id);

    boolean existsByEmailAndIdNot(String email, Long id);
}