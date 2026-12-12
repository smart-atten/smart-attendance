package kr.ac.bu.attendance.auth;

import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class AuthService {
    private static final Set<String> STUDENT_TYPES = Set.of("UNDERGRAD", "GRADUATE");
    // 없는 학번이어도 비밀번호 비교 시간을 비슷하게 맞춰 학번 존재 여부가 드러나지 않게 합니다.
    private static final String DUMMY_HASH = "$2a$10$HQSrVhwas33gUzT/1jzHW.y6LG2GbKH0.ZqDdZG4v3H0Poa/VVAEe";

    private final UserCredentialsRepository userCredentialsRepository;
    private final PasswordService passwordService;
    private final JwtTokenService jwtTokenService;

    public AuthController.LoginResponse login(AuthController.LoginRequest request) {
        String studentNo = request == null ? null : trim(request.studentNo());
        String password = request == null ? null : request.password();
        String studentType = request == null ? null : trim(request.studentType());
        if (studentNo == null || password == null || password.isEmpty() || studentType == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "학생 구분, ID, Password를 모두 입력해 주세요.");
        }
        if (!STUDENT_TYPES.contains(studentType)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "학생 구분 값이 올바르지 않습니다.");
        }

        var user = userCredentialsRepository.findByStudentNo(studentNo);
        boolean passwordOk = passwordService.matchesPassword(password, user.map(u -> u.passwordHash()).orElse(DUMMY_HASH));
        if (user.isEmpty() || !passwordOk || !studentType.equals(user.get().studentType())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "학생 구분, ID 또는 Password가 올바르지 않습니다.");
        }

        var found = user.get();
        return new AuthController.LoginResponse(
            jwtTokenService.issue(found.userId(), found.studentNo()), "Bearer", jwtTokenService.expiresInSeconds());
    }

    private static String trim(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
