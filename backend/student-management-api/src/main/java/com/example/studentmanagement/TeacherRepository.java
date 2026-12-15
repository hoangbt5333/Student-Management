package com.example.studentmanagement;

import org.springframework.data.jpa.repository.JpaRepository;

public interface TeacherRepository extends JpaRepository<Teacher, String> {

    boolean existsByEmail(String email);

    boolean existsByEmailAndCodeNot(String email, String code);
}
