package com.example.studentmanagement;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;

@Service
public class TeacherService {

    private final TeacherRepository teacherRepository;

    public TeacherService(TeacherRepository teacherRepository) {
        this.teacherRepository = teacherRepository;
    }

    public List<TeacherResponse> findAll() {
        return teacherRepository.findAll().stream()
                .map(this::toResponse)
                .toList();
    }

    public Optional<TeacherResponse> findByCode(String code) {
        return teacherRepository.findById(code).map(this::toResponse);
    }

    public TeacherResponse create(TeacherRequest request) {
        if (teacherRepository.existsById(request.code())) {
            throw new TeacherConflictException("Mã giáo viên đã tồn tại.");
        }
        ensureEmailAvailable(request.email(), null);

        Teacher teacher = new Teacher(
                request.code(),
                request.name(),
                request.email(),
                request.department());
        return toResponse(teacherRepository.save(teacher));
    }

    public Optional<TeacherResponse> update(String code, TeacherRequest request) {
        if (!code.equals(request.code())) {
            throw new TeacherConflictException("Không thể thay đổi mã giáo viên.");
        }

        return teacherRepository.findById(code).map(teacher -> {
            ensureEmailAvailable(request.email(), code);
            teacher.setName(request.name());
            teacher.setEmail(request.email());
            teacher.setDepartment(request.department());
            return toResponse(teacherRepository.save(teacher));
        });
    }

    public boolean delete(String code) {
        if (!teacherRepository.existsById(code)) {
            return false;
        }

        teacherRepository.deleteById(code);
        return true;
    }

    private void ensureEmailAvailable(String email, String currentCode) {
        boolean exists = currentCode == null
                ? teacherRepository.existsByEmail(email)
                : teacherRepository.existsByEmailAndCodeNot(email, currentCode);

        if (exists) {
            throw new TeacherConflictException("Email đã được sử dụng.");
        }
    }

    private TeacherResponse toResponse(Teacher teacher) {
        return new TeacherResponse(
                teacher.getCode(),
                teacher.getCode(),
                teacher.getName(),
                teacher.getEmail(),
                teacher.getDepartment());
    }
}
