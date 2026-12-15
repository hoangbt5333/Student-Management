package com.example.studentmanagement;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;

@Service
public class StudentService {

    private final StudentRepository studentRepository;

    public StudentService(StudentRepository studentRepository) {
        this.studentRepository = studentRepository;
    }

    public List<Student> findAll() {
        return studentRepository.findAll();
    }

    public Optional<Student> findById(Long id) {
        return studentRepository.findById(id);
    }

    public Student create(Student student) {
        ensureStudentCodeAvailable(student.getStudentCode(), null);
        ensureEmailAvailable(student.getEmail(), null);
        return studentRepository.save(student);
    }

    public Optional<Student> update(Long id, Student updatedStudent) {
        return studentRepository.findById(id).map(student -> {
            ensureStudentCodeAvailable(updatedStudent.getStudentCode(), id);
            ensureEmailAvailable(updatedStudent.getEmail(), id);
            student.setStudentCode(updatedStudent.getStudentCode());
            student.setFullName(updatedStudent.getFullName());
            student.setEmail(updatedStudent.getEmail());
            student.setPhone(updatedStudent.getPhone());
            student.setDateOfBirth(updatedStudent.getDateOfBirth());
            student.setClassId(updatedStudent.getClassId());
            student.setFaculty(updatedStudent.getFaculty());
            return studentRepository.save(student);
        });
    }

    public boolean delete(Long id) {
        if (!studentRepository.existsById(id)) {
            return false;
        }

        studentRepository.deleteById(id);
        return true;
    }

    private void ensureStudentCodeAvailable(String studentCode, Long currentId) {
        boolean exists = currentId == null
                ? studentRepository.existsByStudentCode(studentCode)
                : studentRepository.existsByStudentCodeAndIdNot(studentCode, currentId);

        if (exists) {
            throw new StudentConflictException("Mã sinh viên đã tồn tại.");
        }
    }

    private void ensureEmailAvailable(String email, Long currentId) {
        if (email == null || email.isBlank()) {
            return;
        }

        boolean exists = currentId == null
                ? studentRepository.existsByEmail(email)
                : studentRepository.existsByEmailAndIdNot(email, currentId);

        if (exists) {
            throw new StudentConflictException("Email đã được sử dụng.");
        }
    }
}