package kr.ac.bu.attendance;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import java.time.Clock;
import java.util.Map;
import kr.ac.bu.attendance.auth.CurrentUser;
import kr.ac.bu.attendance.auth.JwtTokenService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@SpringBootTest
@Transactional
@EnabledIfEnvironmentVariable(named = "RUN_DB_READ_TESTS", matches = "true")
class AttendanceCalendarIntegrationTest {
    @Autowired JdbcTemplate db;
    @Autowired AttendanceCheckRepository checks;
    @Autowired StudentDataRepository students;
    CurrentUser current;
    long sessionId;
    AttendanceCheckRepository.SessionTimes times;

    @BeforeEach
    void prepareActualCalendar() {
        Map<String, Object> row = db.queryForMap("""
            SELECT u.user_id,s.session_id FROM users u
            JOIN enrollments e ON e.user_id=u.user_id
            JOIN class_sessions s ON s.offering_id=e.offering_id
            WHERE u.student_no='20232656' AND s.session_date='2026-12-14' AND s.week_no=14
            ORDER BY s.starts_at LIMIT 1
            """);
        long userId = ((Number) row.get("user_id")).longValue();
        sessionId = ((Number) row.get("session_id")).longValue();
        current = mock(CurrentUser.class);
        when(current.require()).thenReturn(new JwtTokenService.AuthUser(userId, "20232656"));
        times = checks.findSessionForStudent(userId, sessionId).orElseThrow();
    }

    AttendanceCheckService at(java.time.LocalDateTime now) {
        return new AttendanceCheckService(checks, current,
            Clock.fixed(now.atZone(AttendanceCheckService.SEOUL).toInstant(), AttendanceCheckService.SEOUL));
    }

    @Test
    void cannotCheckInBeforeStartOrAtEnd() {
        var before = assertThrows(ResponseStatusException.class,
            () -> at(times.startsAt().minusSeconds(1)).checkIn(sessionId));
        assertEquals(HttpStatus.CONFLICT, before.getStatusCode());
        var after = assertThrows(ResponseStatusException.class,
            () -> at(times.endsAt()).checkIn(sessionId));
        assertEquals(HttpStatus.CONFLICT, after.getStatusCode());
        assertFalse(checks.findSuccessfulChecks(checks.lockRecord(times.enrollmentId(),sessionId).attendanceId())
            .containsKey("CHECKIN_ATTEMPT"));
    }

    @Test
    void checkInPersistsAndTimetableShowsWeek14WithSameTimestamp() {
        var result = at(times.startsAt()).checkIn(sessionId);
        assertEquals("PRESENT", result.status());
        var detail = new TimetableService(students,current).getMyAttendance(null).stream()
            .filter(item -> item.sessionId().equals(String.valueOf(sessionId))).findFirst().orElseThrow();
        assertEquals(14, detail.weekNo());
        assertEquals("PRESENT", detail.status());
        assertEquals(result.checkedAt(), detail.checkedInAt());
        assertEquals(1, db.queryForObject(
            "SELECT COUNT(*) FROM attendance_events ev JOIN attendance_records a ON a.attendance_id=ev.attendance_id WHERE a.session_id=? AND a.enrollment_id=? AND ev.event_type='CHECKIN_ATTEMPT' AND ev.outcome='SUCCESS'",
            Integer.class,sessionId,times.enrollmentId()));
        assertEquals(HttpStatus.CONFLICT, assertThrows(ResponseStatusException.class,
            () -> at(times.startsAt().plusMinutes(1)).checkIn(sessionId)).getStatusCode());
    }

    @Test
    void elevenMinutesLatePersistsAsLateInDetail() {
        assertEquals("LATE", at(times.startsAt().plusMinutes(11)).checkIn(sessionId).status());
        var detail = new TimetableService(students,current).getMyAttendance(null).stream()
            .filter(item -> item.sessionId().equals(String.valueOf(sessionId))).findFirst().orElseThrow();
        assertEquals("LATE", detail.status());
        assertEquals(14, detail.weekNo());
    }
}
