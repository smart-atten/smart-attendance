package kr.ac.bu.attendance;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;
import kr.ac.bu.attendance.auth.CurrentUser;
import kr.ac.bu.attendance.auth.JwtTokenService;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

class TimetableServiceTest {
    @Test
    void timetableAndAttendanceUseAuthenticatedStudentId() {
        StudentDataRepository repository = mock(StudentDataRepository.class);
        CurrentUser current = mock(CurrentUser.class);
        when(current.require()).thenReturn(new JwtTokenService.AuthUser(7L, "student"));
        when(repository.findTimetable(7L, 2026, "2")).thenReturn(List.of(Map.ofEntries(
            Map.entry("offering_id", 3L), Map.entry("course_code", "01022"), Map.entry("course_name", "수업"), Map.entry("academic_year", 2026),
            Map.entry("term_code", "2"), Map.entry("section_code", "01"), Map.entry("delivery_type", "OFFLINE"), Map.entry("slot_id", 4L),
            Map.entry("weekday", 1), Map.entry("start_time", LocalTime.of(9, 0)), Map.entry("end_time", LocalTime.of(10, 0)))));
        when(repository.findAttendance(7L, 3L)).thenReturn(List.of(Map.of(
            "session_id", 5L, "offering_id", 3L, "course_name", "수업", "session_date", java.time.LocalDate.of(2026, 9, 7),
            "week_no", 1, "starts_at", LocalDateTime.of(2026, 9, 7, 9, 0), "ends_at", LocalDateTime.of(2026, 9, 7, 10, 0),
            "checkin_open_at", LocalDateTime.of(2026, 9, 7, 8, 50), "checkin_close_at", LocalDateTime.of(2026, 9, 7, 10, 0),
            "checked_in_at", LocalDateTime.of(2026, 9, 7, 9, 5))));
        TimetableService service = new TimetableService(repository, current);
        assertEquals("01022", service.getMyTimetable(2026, "2").get(0).courseCode());
        assertEquals("PRESENT", service.getMyAttendance(3L).get(0).status());
        verify(repository).findTimetable(7L, 2026, "2");
        verify(repository).findAttendance(7L, 3L);
    }

    @Test
    void missingTokenDoesNotQueryStudentData() {
        StudentDataRepository repository = mock(StudentDataRepository.class);
        CurrentUser current = mock(CurrentUser.class);
        when(current.require()).thenThrow(new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        TimetableService service = new TimetableService(repository, current);
        assertThrows(ResponseStatusException.class, () -> service.getMyTimetable(2026, "2"));
        assertThrows(ResponseStatusException.class, () -> service.getMyAttendance(null));
        verifyNoInteractions(repository);
    }
}
