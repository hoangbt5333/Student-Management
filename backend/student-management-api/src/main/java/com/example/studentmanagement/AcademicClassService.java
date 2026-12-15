package com.example.studentmanagement;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;

@Service
public class AcademicClassService {

    private final AcademicClassRepository classRepository;
    private final StudentRepository studentRepository;

    public AcademicClassService(
            AcademicClassRepository classRepository,
            StudentRepository studentRepository) {
        this.classRepository = classRepository;
        this.studentRepository = studentRepository;
    }

    public List<ClassResponse> findAll() {
        return classRepository.findAll().stream()
                .map(this::toResponse)
                .toList();
    }

    public Optional<ClassResponse> findById(String code) {
        return classRepository.findById(code).map(this::toResponse);
    }

    public ClassResponse create(ClassRequest request) {
        if (classRepository.existsById(request.code())) {
            throw new ClassConflictException("Mã lớp đã tồn tại.");
        }

        AcademicClass academicClass = new AcademicClass(
                request.code(),
                request.name(),
                request.department(),
                request.academicYear());
        return toResponse(classRepository.save(academicClass));
    }

    public Optional<ClassResponse> update(String code, ClassRequest request) {
        if (!code.equals(request.code())) {
            throw new ClassConflictException("Không thể thay đổi mã lớp.");
        }

        return classRepository.findById(code).map(academicClass -> {
            academicClass.setName(request.name());
            academicClass.setDepartment(request.department());
            academicClass.setAcademicYear(request.academicYear());
            return toResponse(classRepository.save(academicClass));
        });
    }

    public boolean delete(String code) {
        if (!classRepository.existsById(code)) {
            return false;
        }

        if (studentRepository.existsByClassId(code)) {
            throw new ClassConflictException("Không thể xóa lớp đang có sinh viên.");
        }

        classRepository.deleteById(code);
        return true;
    }

    private ClassResponse toResponse(AcademicClass academicClass) {
        return new ClassResponse(
                academicClass.getCode(),
                academicClass.getCode(),
                academicClass.getName(),
                academicClass.getDepartment(),
                academicClass.getAcademicYear());
    }
}
