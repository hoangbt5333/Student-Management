package com.example.studentmanagement;

public class StudentConflictException extends RuntimeException {

    public StudentConflictException(String message) {
        super(message);
    }
}