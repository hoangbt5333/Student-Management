package com.example.studentmanagement;

import org.springframework.data.jpa.repository.JpaRepository;

public interface GradeRepository extends JpaRepository<Grade, Long> {

    boolean existsByStudentIdAndSubjectId(Long studentId, String subjectId);

    boolean existsByStudentIdAndSubjectIdAndIdNot(Long studentId, String subjectId, Long id);
}
