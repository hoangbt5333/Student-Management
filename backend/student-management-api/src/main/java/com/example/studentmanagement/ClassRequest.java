package com.example.studentmanagement;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ClassRequest(
        @NotBlank @Size(max = 20) @Pattern(regexp = "^CLS\\d{3,}$") String code,
        @NotBlank @Size(max = 100) String name,
        @NotBlank @Size(max = 100) String department,
        @NotBlank @Pattern(regexp = "^\\d{4}-\\d{4}$") String academicYear) {
}
