package kr.ac.bu.attendance.auth;

import jakarta.servlet.http.HttpServletRequest;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import org.springframework.web.server.ResponseStatusException;

/** 현재 요청의 Authorization: Bearer 토큰에서 로그인한 사용자를 찾습니다. */
@Component
@RequiredArgsConstructor
public class CurrentUser {
    private static final String BEARER = "Bearer ";
    private final JwtTokenService tokens;

    /** 토큰이 없으면 빈 값, 토큰이 있는데 잘못됐거나 만료됐으면 401. */
    public Optional<JwtTokenService.AuthUser> find() {
        String header = currentRequest().map(r -> r.getHeader(HttpHeaders.AUTHORIZATION)).orElse(null);
        if (header == null || header.isBlank()) return Optional.empty();
        if (!header.regionMatches(true, 0, BEARER, 0, BEARER.length())) throw unauthorized();
        return Optional.of(tokens.verify(header.substring(BEARER.length()).trim()).orElseThrow(CurrentUser::unauthorized));
    }

    public JwtTokenService.AuthUser require() {
        return find().orElseThrow(CurrentUser::unauthorized);
    }

    private static Optional<HttpServletRequest> currentRequest() {
        return RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attrs
            ? Optional.of(attrs.getRequest()) : Optional.empty();
    }

    private static ResponseStatusException unauthorized() {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "로그인이 필요합니다.");
    }
}
