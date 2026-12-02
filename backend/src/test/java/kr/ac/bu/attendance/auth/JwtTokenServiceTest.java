package kr.ac.bu.attendance.auth;

import static org.junit.jupiter.api.Assertions.*;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;

class JwtTokenServiceTest {
    private static final String SECRET = "test-secret-test-secret-test-secret";
    private static final Instant NOW = Instant.parse("2026-12-02T00:00:00Z");

    private JwtTokenService at(Instant instant) {
        return new JwtTokenService(SECRET, 3600, Clock.fixed(instant, ZoneOffset.UTC));
    }

    @Test
    void issuedTokenVerifiesToSameUser() {
        String token = at(NOW).issue(42L, "20222267");
        var user = at(NOW.plusSeconds(10)).verify(token).orElseThrow();
        assertEquals(42L, user.userId());
        assertEquals("20222267", user.studentNo());
    }

    @Test
    void rejectsExpiredTamperedAndForeignTokens() {
        String token = at(NOW).issue(42L, "20222267");
        assertTrue(at(NOW.plusSeconds(3600)).verify(token).isEmpty());

        String[] parts = token.split("\\.");
        String forgedPayload = java.util.Base64.getUrlEncoder().withoutPadding()
            .encodeToString("{\"sub\":\"1\",\"studentNo\":\"x\",\"exp\":9999999999}".getBytes());
        assertTrue(at(NOW).verify(parts[0] + "." + forgedPayload + "." + parts[2]).isEmpty());

        var other = new JwtTokenService("another-secret-another-secret-123", 3600, Clock.fixed(NOW, ZoneOffset.UTC));
        assertTrue(other.verify(token).isEmpty());
        assertTrue(at(NOW).verify("not-a-token").isEmpty());
    }

    @Test
    void rejectsShortSecret() {
        assertThrows(IllegalStateException.class, () -> new JwtTokenService("short", 3600));
    }
}
