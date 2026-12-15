package com.example.studentmanagement;

public record TeacherResponse(
        String id,
        String code,
        String name,
        String email,
        String department) {
}
