package com.example.studentmanagement;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;

@Service
public class GradeService {

    private final GradeRepository gradeRepository;
    private final StudentRepository studentRepository;
    private final SubjectRepository subjectRepository;

    public GradeService(
            GradeRepository gradeRepository,
            StudentRepository studentRepository,
            SubjectRepository subjectRepository) {
        this.gradeRepository = gradeRepository;
        this.studentRepository = studentRepository;
        this.subjectRepository = subjectRepository;
    }

    public List<GradeResponse> findAll() {
        return gradeRepository.findAll().stream()
                .map(this::toResponse)
                .toList();
    }

    public GradeResponse create(GradeRequest request) {
        ensureReferencesExist(request);
        ensureGradePairAvailable(request, null);

        Grade grade = new Grade(
                request.studentId(),
                request.subjectId(),
                request.score());
        return toResponse(gradeRepository.save(grade));
    }

    public Optional<GradeResponse> update(Long id, GradeRequest request) {
        ensureReferencesExist(request);

        return gradeRepository.findById(id).map(grade -> {
            ensureGradePairAvailable(request, id);
            grade.setStudentId(request.studentId());
            grade.setSubjectId(request.subjectId());
            grade.setScore(request.score());
            return toResponse(gradeRepository.save(grade));
        });
    }

    private void ensureReferencesExist(GradeRequest request) {
        if (!studentRepository.existsById(request.studentId())) {
            throw new GradeConflictException("Không tìm thấy sinh viên.");
        }
        if (!subjectRepository.existsById(request.subjectId())) {
            throw new GradeConflictException("Không tìm thấy môn học.");
        }
    }

    private void ensureGradePairAvailable(GradeRequest request, Long currentId) {
        boolean exists = currentId == null
                ? gradeRepository.existsByStudentIdAndSubjectId(
                        request.studentId(), request.subjectId())
                : gradeRepository.existsByStudentIdAndSubjectIdAndIdNot(
                        request.studentId(), request.subjectId(), currentId);

        if (exists) {
            throw new GradeConflictException(
                    "Sinh viên đã có điểm cho môn học này. Hãy sửa điểm hiện tại.");
        }
    }

    private GradeResponse toResponse(Grade grade) {
        return new GradeResponse(
                String.valueOf(grade.getId()),
                String.valueOf(grade.getStudentId()),
                grade.getSubjectId(),
                grade.getScore());
    }
}
