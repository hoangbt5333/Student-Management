package com.example.studentmanagement;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;

@Service
public class SubjectService {

    private final SubjectRepository subjectRepository;
    private final TeacherRepository teacherRepository;

    public SubjectService(
            SubjectRepository subjectRepository,
            TeacherRepository teacherRepository) {
        this.subjectRepository = subjectRepository;
        this.teacherRepository = teacherRepository;
    }

    public List<SubjectResponse> findAll() {
        return subjectRepository.findAll().stream()
                .map(this::toResponse)
                .toList();
    }

    public Optional<SubjectResponse> findByCode(String code) {
        return subjectRepository.findById(code).map(this::toResponse);
    }

    public SubjectResponse create(SubjectRequest request) {
        if (subjectRepository.existsById(request.code())) {
            throw new SubjectConflictException("Mã môn học đã tồn tại.");
        }

        String teacherCode = normalizeTeacherId(request.teacherId());
        ensureTeacherExists(teacherCode);

        Subject subject = new Subject(
                request.code(),
                request.name(),
                request.credits(),
                teacherCode);
        return toResponse(subjectRepository.save(subject));
    }

    public Optional<SubjectResponse> update(String code, SubjectRequest request) {
        if (!code.equals(request.code())) {
            throw new SubjectConflictException("Không thể thay đổi mã môn học.");
        }

        String teacherCode = normalizeTeacherId(request.teacherId());
        ensureTeacherExists(teacherCode);

        return subjectRepository.findById(code).map(subject -> {
            subject.setName(request.name());
            subject.setCredits(request.credits());
            subject.setTeacherCode(teacherCode);
            return toResponse(subjectRepository.save(subject));
        });
    }

    public boolean delete(String code) {
        if (!subjectRepository.existsById(code)) {
            return false;
        }

        subjectRepository.deleteById(code);
        return true;
    }

    private String normalizeTeacherId(String teacherId) {
        return teacherId == null || teacherId.isBlank() ? null : teacherId;
    }

    private void ensureTeacherExists(String teacherCode) {
        if (teacherCode != null && !teacherRepository.existsById(teacherCode)) {
            throw new SubjectConflictException("Không tìm thấy mã giảng viên được phân công.");
        }
    }

    private SubjectResponse toResponse(Subject subject) {
        return new SubjectResponse(
                subject.getCode(),
                subject.getCode(),
                subject.getName(),
                subject.getCredits(),
                subject.getTeacherCode());
    }
}
