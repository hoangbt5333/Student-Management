package com.example.studentmanagement;

public record AuthUserResponse(
        String id,
        String username,
        String displayName,
        String email,
        String role,
        String status,
        String studentId,
        String teacherId) {
}
