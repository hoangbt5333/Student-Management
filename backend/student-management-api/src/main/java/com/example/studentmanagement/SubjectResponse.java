package com.example.studentmanagement;

public record SubjectResponse(
        String id,
        String code,
        String name,
        Integer credits,
        String teacherId) {
}
