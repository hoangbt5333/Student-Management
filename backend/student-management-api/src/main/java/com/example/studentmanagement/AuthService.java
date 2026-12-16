package com.example.studentmanagement;

import java.time.OffsetDateTime;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final AppUserRepository appUserRepository;
    private final PasswordEncoder passwordEncoder;

    public AuthService(
            AppUserRepository appUserRepository,
            PasswordEncoder passwordEncoder) {
        this.appUserRepository = appUserRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public AuthUserResponse login(LoginRequest request) {
        AppUser user = appUserRepository
                .findByUsernameIgnoreCase(request.username().trim())
                .orElseThrow(() -> new AuthException(
                        "Tên đăng nhập hoặc mật khẩu không chính xác."));

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new AuthException("Tên đăng nhập hoặc mật khẩu không chính xác.");
        }

        if ("locked".equalsIgnoreCase(user.getStatus())) {
            throw new AuthException(
                    "Tài khoản đã bị khóa. Vui lòng liên hệ Quản trị viên để được hỗ trợ.");
        }

        if ("inactive".equalsIgnoreCase(user.getStatus())) {
            throw new AuthException("Tài khoản đã bị vô hiệu hóa.");
        }

        user.setLastLoginAt(OffsetDateTime.now());
        appUserRepository.save(user);

        return new AuthUserResponse(
                user.getId(),
                user.getUsername(),
                user.getDisplayName(),
                user.getEmail(),
                user.getRole(),
                user.getStatus(),
                user.getStudentCode(),
                user.getTeacherCode());
    }
}
