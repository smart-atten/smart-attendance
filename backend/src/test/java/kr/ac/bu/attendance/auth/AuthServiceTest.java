package kr.ac.bu.attendance.auth;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

class AuthServiceTest {
    private final PasswordService passwords = new PasswordService(new BCryptPasswordEncoder(4));
    private final JwtTokenService tokens = new JwtTokenService("test-secret-test-secret-test-secret", 2592000);
    private UserCredentialsRepository repository;
    private AuthService service;

    @BeforeEach
    void setUp() {
        repository = mock(UserCredentialsRepository.class);
        service = new AuthService(repository, passwords, tokens);
        when(repository.findByStudentNo("20222267")).thenReturn(Optional.of(
            new UserCredentialsRepository.UserCredentials(3L, "20222267", passwords.hashPassword("pw-1234"), "STUDENT", "UNDERGRAD")));
        when(repository.findByStudentNo("99999999")).thenReturn(Optional.empty());
    }

    @Test
    void issuesTokenForCorrectCredentials() {
        var response = service.login(new AuthController.LoginRequest(" 20222267 ", "pw-1234", "UNDERGRAD"));
        assertEquals("Bearer", response.tokenType());
        assertEquals(2592000, response.expiresIn());
        assertEquals(3L, tokens.verify(response.accessToken()).orElseThrow().userId());
    }

    @Test
    void rejectsWrongPasswordUnknownUserAndWrongStudentType() {
        assertStatus(HttpStatus.UNAUTHORIZED, new AuthController.LoginRequest("20222267", "wrong", "UNDERGRAD"));
        assertStatus(HttpStatus.UNAUTHORIZED, new AuthController.LoginRequest("99999999", "pw-1234", "UNDERGRAD"));
        assertStatus(HttpStatus.UNAUTHORIZED, new AuthController.LoginRequest("20222267", "pw-1234", "GRADUATE"));
    }

    @Test
    void rejectsUnusablePlaceholderPassword() {
        when(repository.findByStudentNo("20232656")).thenReturn(Optional.of(
            new UserCredentialsRepository.UserCredentials(1L, "20232656", "UNUSABLE", "STUDENT", "UNDERGRAD")));
        assertStatus(HttpStatus.UNAUTHORIZED, new AuthController.LoginRequest("20232656", "UNUSABLE", "UNDERGRAD"));
    }

    @Test
    void rejectsMissingOrInvalidFields() {
        assertStatus(HttpStatus.BAD_REQUEST, new AuthController.LoginRequest("20222267", "", "UNDERGRAD"));
        assertStatus(HttpStatus.BAD_REQUEST, new AuthController.LoginRequest("20222267", "pw-1234", null));
        assertStatus(HttpStatus.BAD_REQUEST, new AuthController.LoginRequest("20222267", "pw-1234", "PHD"));
    }

    private void assertStatus(HttpStatus status, AuthController.LoginRequest request) {
        var error = assertThrows(ResponseStatusException.class, () -> service.login(request));
        assertEquals(status, error.getStatusCode());
    }
}
