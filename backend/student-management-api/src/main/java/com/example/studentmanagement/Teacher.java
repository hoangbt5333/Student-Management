package com.example.studentmanagement;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

@Entity
@Table(name = "teachers")
public class Teacher {

    @Id
    @Column(name = "teacher_code", nullable = false, length = 20)
    @NotBlank
    @Size(max = 20)
    @Pattern(regexp = "^GV\\d{3,}$")
    private String code;

    @Column(name = "full_name", nullable = false, length = 100)
    @NotBlank
    @Size(max = 100)
    private String name;

    @Column(nullable = false, unique = true, length = 255)
    @NotBlank
    @Email
    @Size(max = 255)
    private String email;

    @Column(nullable = false, length = 100)
    @NotBlank
    @Size(max = 100)
    private String department;

    protected Teacher() {
    }

    public Teacher(String code, String name, String email, String department) {
        this.code = code;
        this.name = name;
        this.email = email;
        this.department = department;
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

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getDepartment() {
        return department;
    }

    public void setDepartment(String department) {
        this.department = department;
    }
}
