package kr.ac.bu.attendance;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import java.time.Clock;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import kr.ac.bu.attendance.auth.CurrentUser;
import kr.ac.bu.attendance.auth.JwtTokenService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

class AttendanceCheckServiceTest {
    private static final LocalDateTime START = LocalDateTime.of(2026, 12, 9, 10, 0);
    private static final long USER = 3L, SESSION = 50L, RECORD = 70L;

    private AttendanceCheckRepository repository;
    private CurrentUser currentUser;
    private Map<String, LocalDateTime> done;

    @BeforeEach
    void setUp() {
        repository = mock(AttendanceCheckRepository.class);
        currentUser = mock(CurrentUser.class);
        when(currentUser.require()).thenReturn(new JwtTokenService.AuthUser(USER, "20222267"));
        when(repository.findSessionForStudent(USER, SESSION)).thenReturn(Optional.of(new AttendanceCheckRepository.SessionTimes(
            9L, START, START.plusMinutes(100), START.minusMinutes(10), START.plusMinutes(100))));
        when(repository.lockRecord(9L, SESSION)).thenReturn(new AttendanceCheckRepository.Record(RECORD, "PENDING"));
        done = new HashMap<>();
        when(repository.findSuccessfulChecks(RECORD)).thenReturn(done);
    }

    private AttendanceCheckService at(LocalDateTime now) {
        return new AttendanceCheckService(repository, currentUser,
            Clock.fixed(now.atZone(AttendanceCheckService.SEOUL).toInstant(), AttendanceCheckService.SEOUL));
    }

    private void assertConflict(Runnable action, String message) {
        var error = assertThrows(ResponseStatusException.class, action::run);
        assertEquals(HttpStatus.CONFLICT, error.getStatusCode());
        assertEquals(message, error.getReason());
    }

    @Test
    void checkInOnTimeIsPresentAndAfterTenMinutesIsLate() {
        assertEquals("PRESENT", at(START.plusMinutes(5)).checkIn(SESSION).status());
        verify(repository).updateStatus(RECORD, "PRESENT");
        verify(repository).insertEvent(eq(RECORD), eq(USER), eq("CHECKIN_ATTEMPT"), eq(true), eq("PENDING"), eq("PRESENT"), isNull(), any());

        assertEquals("LATE", at(START.plusMinutes(11)).checkIn(SESSION).status());
    }

    @Test
    void checkInOutsideWindowIsRejectedAndLoggedAsFailed() {
        assertConflict(() -> at(START.minusMinutes(11)).checkIn(SESSION), "출석 가능 시간이 아닙니다.");
        verify(repository).insertEvent(eq(RECORD), eq(USER), eq("CHECKIN_ATTEMPT"), eq(false), any(), any(), any(), any());
        verify(repository, never()).updateStatus(anyLong(), any());
    }

    @Test
    void checkInTwiceIsRejected() {
        done.put("CHECKIN_ATTEMPT", START);
        assertConflict(() -> at(START.plusMinutes(5)).checkIn(SESSION), "이미 출석 처리된 강의입니다.");
    }

    @Test
    void notEnrolledSessionIsNotFound() {
        var error = assertThrows(ResponseStatusException.class, () -> at(START).checkIn(999L));
        assertEquals(HttpStatus.NOT_FOUND, error.getStatusCode());
    }

    @Test
    void midAndExitNeedCheckInAndClassTime() {
        assertConflict(() -> at(START.plusMinutes(30)).recordCheck(SESSION, "MID"), "출석체크를 먼저 해 주세요.");
        done.put("CHECKIN_ATTEMPT", START);
        assertEquals("MID", at(START.plusMinutes(30)).recordCheck(SESSION, "mid").type());
        assertConflict(() -> at(START.plusMinutes(101)).recordCheck(SESSION, "MID"), "수업 시간에만 중간체크할 수 있습니다.");
        assertEquals("EXIT", at(START.plusMinutes(105)).recordCheck(SESSION, "EXIT").type());
        assertConflict(() -> at(START.plusMinutes(111)).recordCheck(SESSION, "EXIT"), "퇴실체크는 수업 시작부터 종료 10분 후까지 할 수 있습니다.");
        verify(repository, never()).updateStatus(anyLong(), any());
    }

    @Test
    void duplicateCheckIsRejected() {
        done.put("CHECKIN_ATTEMPT", START);
        done.put("MID_CHECK", START.plusMinutes(20));
        assertConflict(() -> at(START.plusMinutes(30)).recordCheck(SESSION, "MID"), "이미 중간체크했습니다.");
    }

    @Test
    void authRequestOnlyForLateOrAbsentAndKeepsStatus() {
        done.put("CHECKIN_ATTEMPT", START.plusMinutes(5));
        assertConflict(() -> at(START.plusMinutes(30)).recordCheck(SESSION, "AUTH"), "지각·결석한 강의만 인증출석을 요청할 수 있습니다.");

        done.put("CHECKIN_ATTEMPT", START.plusMinutes(20));
        assertEquals("AUTH", at(START.plusMinutes(30)).recordCheck(SESSION, "AUTH").type());
        verify(repository).insertEvent(eq(RECORD), eq(USER), eq("AUTH_REQUEST"), eq(true), eq("PENDING"), eq("PENDING"), isNull(), any());
        verify(repository, never()).updateStatus(anyLong(), any());
    }

    @Test
    void absentWithoutCheckInCanRequestAuth() {
        assertEquals("AUTH", at(START.plusMinutes(120)).recordCheck(SESSION, "AUTH").type());
    }

    @Test
    void unknownTypeIsBadRequest() {
        var error = assertThrows(ResponseStatusException.class, () -> at(START).recordCheck(SESSION, "LUNCH"));
        assertEquals(HttpStatus.BAD_REQUEST, error.getStatusCode());
    }
}
