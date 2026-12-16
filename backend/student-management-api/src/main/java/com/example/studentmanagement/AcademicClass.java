package com.example.studentmanagement;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

@Entity
@Table(name = "classes")
public class AcademicClass {

    @Id
    @Column(name = "class_code", nullable = false, length = 20)
    @NotBlank
    @Size(max = 20)
    @Pattern(regexp = "^CLS\\d{3,}$")
    private String code;

    @Column(nullable = false, length = 100)
    @NotBlank
    @Size(max = 100)
    private String name;

    @Column(nullable = false, length = 100)
    @NotBlank
    @Size(max = 100)
    private String department;

    @Column(name = "academic_year", nullable = false, length = 9)
    @NotBlank
    @Pattern(regexp = "^\\d{4}-\\d{4}$")
    private String academicYear;

    protected AcademicClass() {
    }

    public AcademicClass(String code, String name, String department, String academicYear) {
        this.code = code;
        this.name = name;
        this.department = department;
        this.academicYear = academicYear;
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

    public String getDepartment() {
        return department;
    }

    public void setDepartment(String department) {
        this.department = department;
    }

    public String getAcademicYear() {
        return academicYear;
    }

    public void setAcademicYear(String academicYear) {
        this.academicYear = academicYear;
    }
    
}
