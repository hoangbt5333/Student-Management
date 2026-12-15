package com.example.studentmanagement;

import java.math.BigDecimal;

public record GradeResponse(
        String id,
        String studentId,
        String subjectId,
        BigDecimal score) {
}
