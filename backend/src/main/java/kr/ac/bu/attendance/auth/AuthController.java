package kr.ac.bu.attendance.auth;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {
    private final AuthService authService;

    @PostMapping("/login")
    public LoginResponse login(@RequestBody LoginRequest request) {
        return authService.login(request);
    }

    /** studentType: UNDERGRAD(학부) | GRADUATE(대학원). users.student_type과 일치해야 로그인됩니다. */
    public record LoginRequest(String studentNo, String password, String studentType) {}
    public record LoginResponse(String accessToken, String tokenType, long expiresIn) {}
}
