package com.example.studentmanagement;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record SubjectRequest(
        @NotBlank @Size(max = 20) @Pattern(regexp = "^MH\\d{3,}$") String code,
        @NotBlank @Size(max = 100) String name,
        @NotNull @Min(1) @Max(10) Integer credits,
        @Pattern(regexp = "^(GV\\d{3,})?$") @Size(max = 20) String teacherId) {
}
