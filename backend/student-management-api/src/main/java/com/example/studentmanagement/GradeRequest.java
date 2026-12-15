package com.example.studentmanagement;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record GradeRequest(
        @NotNull @Positive Long studentId,
        @NotBlank @Size(max = 20) @Pattern(regexp = "^MH\\d{3,}$") String subjectId,
        @NotNull @DecimalMin("0.0") @DecimalMax("10.0") BigDecimal score) {
}
