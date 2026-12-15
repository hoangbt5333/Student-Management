package com.example.studentmanagement;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

@Entity
@Table(name = "subjects")
public class Subject {

    @Id
    @Column(name = "subject_code", nullable = false, length = 20)
    @NotBlank
    @Size(max = 20)
    @Pattern(regexp = "^MH\\d{3,}$")
    private String code;

    @Column(nullable = false, length = 100)
    @NotBlank
    @Size(max = 100)
    private String name;

    @Column(nullable = false)
    @NotNull
    @Min(1)
    @Max(10)
    private Integer credits;

    @Column(name = "teacher_code", length = 20)
    @Size(max = 20)
    private String teacherCode;

    protected Subject() {
    }

    public Subject(String code, String name, Integer credits, String teacherCode) {
        this.code = code;
        this.name = name;
        this.credits = credits;
        this.teacherCode = teacherCode;
    }

    public String getCode() {
        return code;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public Integer getCredits() {
        return credits;
    }

    public void setCredits(Integer credits) {
        this.credits = credits;
    }

    public String getTeacherCode() {
        return teacherCode;
    }

    public void setTeacherCode(String teacherCode) {
        this.teacherCode = teacherCode;
    }
}
