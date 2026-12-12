package kr.ac.bu.attendance.auth;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Clock;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/** 로그인 토큰(JWT, HS256)을 발급하고 검증합니다. */
@Slf4j
@Service
public class JwtTokenService {
    private static final String HEADER = base64Url("{\"alg\":\"HS256\",\"typ\":\"JWT\"}".getBytes(StandardCharsets.UTF_8));
    private static final int MIN_SECRET_BYTES = 32;

    private final byte[] secret;
    private final long expiresInSeconds;
    private final Clock clock;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Autowired
    public JwtTokenService(@Value("${app.jwt.secret:}") String secret,
                           @Value("${app.jwt.expires-in-seconds:2592000}") long expiresInSeconds) {
        this(secret, expiresInSeconds, Clock.systemUTC());
    }

    JwtTokenService(String secret, long expiresInSeconds, Clock clock) {
        this.secret = resolveSecret(secret);
        this.expiresInSeconds = expiresInSeconds;
        this.clock = clock;
    }

    public long expiresInSeconds() { return expiresInSeconds; }

    public String issue(long userId, String studentNo) {
        long now = clock.instant().getEpochSecond();
        Map<String, Object> claims = new LinkedHashMap<>();
        claims.put("sub", String.valueOf(userId));
        claims.put("studentNo", studentNo);
        claims.put("iat", now);
        claims.put("exp", now + expiresInSeconds);
        try {
            String payload = base64Url(objectMapper.writeValueAsBytes(claims));
            String unsigned = HEADER + "." + payload;
            return unsigned + "." + base64Url(sign(unsigned));
        } catch (Exception e) {
            throw new IllegalStateException("토큰을 만들지 못했습니다.", e);
        }
    }

    /** 서명·형식·만료를 확인하고 유효하면 사용자 정보를 돌려줍니다. */
    public Optional<AuthUser> verify(String token) {
        if (token == null) return Optional.empty();
        String[] parts = token.split("\\.");
        if (parts.length != 3 || !HEADER.equals(parts[0])) return Optional.empty();
        try {
            byte[] expected = sign(parts[0] + "." + parts[1]);
            if (!MessageDigest.isEqual(expected, Base64.getUrlDecoder().decode(parts[2]))) return Optional.empty();
            Map<String, Object> claims = objectMapper.readValue(Base64.getUrlDecoder().decode(parts[1]), new TypeReference<>() {});
            long exp = ((Number) claims.get("exp")).longValue();
            if (clock.instant().getEpochSecond() >= exp) return Optional.empty();
            return Optional.of(new AuthUser(Long.parseLong((String) claims.get("sub")), (String) claims.get("studentNo")));
        } catch (Exception e) {
            return Optional.empty();
        }
    }

    private byte[] sign(String data) throws GeneralSecurityException {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret, "HmacSHA256"));
        return mac.doFinal(data.getBytes(StandardCharsets.US_ASCII));
    }

    private static byte[] resolveSecret(String configured) {
        if (configured != null && !configured.isBlank()) {
            byte[] bytes = configured.trim().getBytes(StandardCharsets.UTF_8);
            if (bytes.length < MIN_SECRET_BYTES) {
                throw new IllegalStateException("JWT_SECRET은 " + MIN_SECRET_BYTES + "자 이상이어야 합니다.");
            }
            return bytes;
        }
        log.warn("JWT_SECRET이 비어 있어 임시 키를 만듭니다. 서버를 다시 켜면 다시 로그인해야 합니다.");
        byte[] random = new byte[MIN_SECRET_BYTES];
        new SecureRandom().nextBytes(random);
        return random;
    }

    private static String base64Url(byte[] bytes) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    public record AuthUser(long userId, String studentNo) {}
}
